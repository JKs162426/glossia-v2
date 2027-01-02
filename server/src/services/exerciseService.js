// Builds a lesson's exercises and grades the answers. The server does both,
// so a score can't be made up in the browser: the client gets the exercises
// (answers included, for instant feedback), sends back what the learner
// actually picked or typed, and the score is computed here.

import { synonymsOf } from "../data/synonyms.js";

// Languages whose script is easy to type on any keyboard.
const TYPEABLE = new Set(["en", "es", "fr", "de", "it", "pt"]);

const ARTICLES = {
  es: ["el", "la", "los", "las", "un", "una"],
  fr: ["le", "la", "les", "l'", "un", "une"],
  de: ["der", "die", "das", "ein", "eine"],
  it: ["il", "lo", "la", "l'", "i", "gli", "le", "un", "una"],
  pt: ["o", "a", "os", "as", "um", "uma"],
  en: ["the", "a", "an", "to"],
};

const shuffle = (list) => {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
};

const stripAccents = (text) => text.normalize("NFD").replace(/[̀-ͯ]/g, "");

const clean = (text) =>
  text
    .toLowerCase()
    .replace(/[¿?¡!.,…;:"«»]/g, "")
    .replace(/[’‘´`]/g, "'")
    .replace(/\s+/g, " ")
    .trim();

const withoutArticle = (text, language) => {
  for (const article of ARTICLES[language] || []) {
    if (article.endsWith("'") && text.startsWith(article)) {
      return text.slice(article.length);
    }
    if (text.startsWith(`${article} `)) return text.slice(article.length + 1);
  }
  return text;
};

// Lenient typing check: ignores case, punctuation (so "como estas" needs no
// ¿ or ?, and "im fine" no apostrophe), a missing article and missing accents,
// which many keyboards make hard to type. Only the letters have to be right; the lesson then shows how
// the word is written.
// The client has the same function (client/src/lib/exercises.js) for its
// instant feedback; keep both in sync.
// `synonyms` are other right answers ("carro" for "el coche").
export function checkTyped(input, expected, language, synonyms = []) {
  const letters = (text) => stripAccents(text).replaceAll("'", "");
  const plain = (text) => letters(withoutArticle(clean(text), language));
  const matches = (answer) =>
    plain(input) === plain(answer) ||
    // "leau" for "l'eau": without its apostrophe the article can't be told apart.
    letters(clean(input)) === letters(clean(answer));
  return { correct: [expected, ...synonyms].some(matches) };
}

const pickOptions = (card, field, pool) => {
  const seen = new Set([card[field]]);
  const wrong = [];
  for (const other of shuffle(pool)) {
    if (!seen.has(other[field])) {
      seen.add(other[field]);
      wrong.push(other[field]);
    }
    if (wrong.length === 3) break;
  }
  return shuffle([card[field], ...wrong]);
};

const choice = (card, pool) => ({
  type: "choice",
  card,
  options: pickOptions(card, "meaning", pool),
  answer: card.meaning,
});

const reverse = (card, pool) => ({
  type: "reverse",
  card,
  options: pickOptions(card, "term", pool),
  answer: card.term,
});

const listen = (card, pool) => ({
  type: "listen",
  card,
  options: pickOptions(card, "term", pool),
  answer: card.term,
});

const typing = (card, language) => ({
  type: "type",
  card,
  answer: card.term,
  synonyms: synonymsOf(card.term, language),
});

const match = (cards) => ({ type: "match", pairs: cards });

// Hear the word and write it. It's a typing exercise without synonyms: what
// was said is the only right answer.
const dictation = (card) => ({
  type: "type",
  dictation: true,
  card,
  answer: card.term,
  synonyms: [],
});

const DICTATIONS = 2;

// How many of the unit's words a checkpoint asks, picked at random.
const CHECKPOINT_WORDS = 12;

// Each card written once, `DICTATIONS` of them from hearing it.
const writing = (cards, language, canSpeak) =>
  shuffle(cards).map((card, i) =>
    canSpeak && i < DICTATIONS ? dictation(card) : typing(card, language),
  );

// The exercise list for a lesson (6 words) or a checkpoint (its unit's words).
// In languages that are easy to type (TYPEABLE), a lesson has 16 exercises
// and every word is written once; a checkpoint has 13 and asks 12 words of the
// unit on their own, 6 of them in writing. In the others a lesson has 12 and a
// checkpoint 11, with listening instead of writing.
// `canSpeak` is whether the learner's browser has text to speech: without it
// there is no dictation, and Russian, Chinese and Japanese get reverse
// questions instead of listening ones. Every exercise gets its position as id.
export function buildExercises({ type, cards, distractors, language, canSpeak }) {
  const pool = [...cards, ...distractors];
  const typeable = TYPEABLE.has(language);
  const recall = (card) => (canSpeak ? listen(card, pool) : reverse(card, pool));

  let list;
  if (type === "checkpoint") {
    const picked = shuffle(cards);
    const reversed = typeable ? 3 : 4;
    const rest = picked.slice(3 + reversed, CHECKPOINT_WORDS);
    list = [
      ...picked.slice(0, 3).map((c) => choice(c, pool)),
      match(shuffle(cards).slice(0, 5)),
      ...picked.slice(3, 3 + reversed).map((c) => reverse(c, pool)),
      ...(typeable ? shuffle(writing(rest, language, canSpeak)) : rest.slice(0, 3).map(recall)),
    ];
  } else {
    // Recognition first (see the word, pick its meaning), then recall.
    const intro = cards.map((c) => choice(c, pool));
    list = [
      ...intro.slice(0, 3),
      match(shuffle(cards).slice(0, 5)),
      ...intro.slice(3),
      ...shuffle([
        ...shuffle(cards).slice(0, 3).map((c) => reverse(c, pool)),
        ...(typeable ? writing(cards, language, canSpeak) : shuffle(cards).slice(0, 2).map(recall)),
      ]),
    ];
  }

  return list.map((exercise, i) => ({ ...exercise, id: i }));
}

// The words an attempt asks: all of a lesson's, and some of a checkpoint's.
export const wordsAsked = (exercises) => [
  ...new Set(exercises.flatMap((e) => (e.pairs ?? [e.card]).map((card) => card.term))),
];

// A match is right when every pair ends up matched with no wrong try. Its
// answer is the list of tries, each [term clicked on the left, term of the
// meaning clicked on the right].
const matchIsRight = (pairs, tries) => {
  if (!Array.isArray(tries)) return false;
  const terms = new Set(pairs.map((p) => p.term));
  const matched = new Set();
  for (const attempt of tries) {
    if (!Array.isArray(attempt) || attempt.length !== 2) return false;
    const [left, right] = attempt;
    if (left !== right || !terms.has(left)) return false;
    matched.add(left);
  }
  return matched.size === terms.size;
};

// Whether the learner's first answer to each exercise was right. `answers`
// has one entry per exercise, in order: the option picked, the text typed,
// or the match tries.
export function gradeAnswers(exercises, answers, language) {
  return exercises.map((exercise, i) => {
    const answer = answers[i];
    if (exercise.type === "match") return matchIsRight(exercise.pairs, answer);
    if (typeof answer !== "string") return false;
    if (exercise.type === "type") {
      return checkTyped(answer, exercise.answer, language, exercise.synonyms).correct;
    }
    return answer === exercise.answer;
  });
}
