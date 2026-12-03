import { GoogleGenAI } from "@google/genai";
import config from "../config/env.js";
import { baseLanguageFor } from "../config/languages.js";
import { getNodeCards } from "./curriculumService.js";

const NAMES = {
  en: "English",
  es: "Spanish",
  fr: "French",
  de: "German",
  it: "Italian",
  pt: "Portuguese (Brazil)",
  ru: "Russian",
  zh: "Mandarin Chinese",
  ja: "Japanese",
};

// How a beginner reads the script, added after each example sentence.
const READING = { zh: "pinyin", ja: "romaji" };

// A checkpoint covers a whole unit; a few of its words are enough context.
const MAX_CONTEXT_WORDS = 12;
const MAX_REPLY_LENGTH = 2000;
const MAX_WORD_LENGTH = 255;

export const isIrisEnabled = () => Boolean(config.gemini.apiKey);

// The lesson Iris talks about: its title and words, as the learner saw them.
export const lessonContext = (node, language) =>
  node
    ? {
        id: node.id,
        title: node.title,
        words: getNodeCards(node, language).slice(0, MAX_CONTEXT_WORDS),
      }
    : null;

export function buildSystemPrompt(language, lesson) {
  const target = NAMES[language];
  const base = NAMES[baseLanguageFor(language)];
  const reading = READING[language];
  const lines = [
    `You are Iris, the friendly language tutor of Glossia, a language-learning app.`,
    `The learner is a beginner (CEFR A1-A2) learning ${target}.`,
    `Explain in ${base}, unless the learner writes to you in another language: then explain in that one.`,
    `Keep every answer short and clear: at most 80 words.`,
    `Always include at least one example sentence in ${target}, with its translation${
      reading ? ` and its ${reading}` : ""
    }.`,
    `When the learner asks you to correct a phrase, give the corrected phrase first, then explain each mistake in one short sentence.`,
    `Use simple words, the vocabulary of a beginner.`,
    `Only help with learning languages. If asked about anything else, say kindly that you can only help with ${target} and suggest a question about it.`,
    `Write plain text: no Markdown, no HTML, no emoji.`,
    `Reply with JSON: "reply" is your answer, and "word" is the main ${target} word or short phrase of your answer, that the learner could save to study later, with "term" in ${target} and "meaning" in ${base}. Use null for "word" when there isn't one.`,
  ];
  if (lesson) {
    const words = lesson.words
      .map((card) => `${card.term}${card.hint ? ` (${card.hint})` : ""} = ${card.meaning}`)
      .join("; ");
    lines.push(
      `The learner's last lesson was "${lesson.title}", with these words: ${words}. Use them in your examples when it helps.`,
    );
  }
  return lines.join("\n");
}

// The JSON shape Gemini must answer with.
export const REPLY_SCHEMA = {
  type: "object",
  properties: {
    reply: { type: "string" },
    word: {
      anyOf: [
        {
          type: "object",
          properties: {
            term: { type: "string" },
            meaning: { type: "string" },
          },
          required: ["term", "meaning"],
        },
        { type: "null" },
      ],
    },
  },
  required: ["reply", "word"],
};

const clean = (value, max) =>
  typeof value === "string" && value.trim() ? value.trim().slice(0, max) : null;

// Gemini's answer, checked: the reply as text and the word only when it's
// complete. A reply that isn't the JSON asked for is shown as it came.
export function parseReply(raw) {
  let data;
  try {
    data = JSON.parse(raw);
  } catch {
    data = { reply: raw };
  }
  const reply = clean(data?.reply, MAX_REPLY_LENGTH);
  if (!reply) return null;
  const term = clean(data.word?.term, MAX_WORD_LENGTH);
  const meaning = clean(data.word?.meaning, MAX_WORD_LENGTH);
  return { text: reply, word: term && meaning ? { term, meaning } : null };
}

// Thrown when Iris can't answer; `status` and `message` go to the learner.
export class IrisError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
    this.expose = true;
  }
}

let client;
const getClient = () => {
  client ??= new GoogleGenAI({ apiKey: config.gemini.apiKey });
  return client;
};

// Asks Gemini. `history` is the conversation so far, oldest first, as
// [{ role: "user" | "model", text }]; `text` is the learner's new message.
export async function askIris({ language, lesson, history, text }) {
  if (!isIrisEnabled()) throw new IrisError(503, "Iris isn't available yet.");

  let response;
  try {
    response = await getClient().models.generateContent({
      model: config.gemini.model,
      contents: [...history, { role: "user", text }].map((message) => ({
        role: message.role,
        parts: [{ text: message.text }],
      })),
      config: {
        systemInstruction: buildSystemPrompt(language, lesson),
        responseMimeType: "application/json",
        responseJsonSchema: REPLY_SCHEMA,
        // A tutor's short answer needs little reasoning; it keeps replies fast.
        thinkingConfig: { thinkingLevel: "LOW" },
        maxOutputTokens: 1024,
        httpOptions: { timeout: 20_000 },
      },
    });
  } catch (err) {
    // 429: the project's Gemini quota is used up for now.
    if (err.status === 429) {
      throw new IrisError(503, "Iris is getting a lot of questions right now. Try again in a minute.");
    }
    console.error("Gemini request failed:", err.status ?? "", err.message);
    throw new IrisError(502, "Iris couldn't answer. Try again.");
  }

  const reply = parseReply(response.text ?? "");
  if (!reply) {
    // Blocked by a safety filter, or cut off before any text.
    throw new IrisError(502, "Iris couldn't answer that. Try asking another way.");
  }
  return reply;
}
