import { describe, it, expect } from "vitest";
import { buildSystemPrompt, lessonContext, parseReply } from "../../src/services/irisService.js";
import { getNode } from "../../src/services/curriculumService.js";

describe("Iris's instructions", () => {
  it("name the language, the language of the explanations and the JSON answer", () => {
    const prompt = buildSystemPrompt("it");
    expect(prompt).toContain("learning Italian");
    expect(prompt).toContain("Explain in English");
    expect(prompt).toContain("example sentence in Italian, with its translation.");
    expect(prompt).toContain('Reply with JSON: "reply"');
    expect(prompt).not.toContain("last lesson");
  });

  it("ask for pinyin in Chinese and romaji in Japanese", () => {
    expect(buildSystemPrompt("zh")).toContain("with its translation and its pinyin");
    expect(buildSystemPrompt("ja")).toContain("with its translation and its romaji");
  });

  it("list the words of the last lesson, with how they're read", () => {
    const prompt = buildSystemPrompt("ja", lessonContext(getNode("a1-u1-l1"), "ja"));
    expect(prompt).toContain('last lesson was "Hello!"');
    expect(prompt).toContain("こんにちは (konnichiwa) = hello");
  });

  it("keep a checkpoint's word list short", () => {
    const checkpoint = lessonContext(getNode("a1-u1-test"), "es");
    expect(checkpoint.words).toHaveLength(12);
  });
});

describe("Iris's answers", () => {
  it("are the reply and the word to save", () => {
    expect(
      parseReply(JSON.stringify({ reply: " Hola means hello. ", word: { term: "hola", meaning: "hello" } })),
    ).toEqual({ text: "Hola means hello.", word: { term: "hola", meaning: "hello" } });
  });

  it("have no word when it's missing or incomplete", () => {
    expect(parseReply(JSON.stringify({ reply: "Hi", word: null })).word).toBeNull();
    expect(parseReply(JSON.stringify({ reply: "Hi", word: { term: "hola" } })).word).toBeNull();
    expect(parseReply(JSON.stringify({ reply: "Hi", word: { term: " ", meaning: "x" } })).word).toBeNull();
  });

  it("show text that isn't JSON as it came", () => {
    expect(parseReply("Hola means hello.")).toEqual({ text: "Hola means hello.", word: null });
  });

  it("are nothing when there's no reply", () => {
    expect(parseReply("")).toBeNull();
    expect(parseReply(JSON.stringify({ reply: "" }))).toBeNull();
    expect(parseReply("null")).toBeNull();
  });

  it("are cut to a reasonable length", () => {
    const long = parseReply(JSON.stringify({ reply: "a".repeat(5000), word: { term: "b".repeat(300), meaning: "c" } }));
    expect(long.text).toHaveLength(2000);
    expect(long.word.term).toHaveLength(255);
  });
});
