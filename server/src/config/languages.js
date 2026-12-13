// Must stay in sync with client/src/lib/languages.js
export const LANGUAGE_CODES = ["en", "es", "fr", "de", "it", "pt", "ru", "zh", "ja"];

// Languages a learner can learn from (users.base_language).
export const BASE_LANGUAGES = ["en", "es"];

// The language lesson and flashcard meanings are in: the learner's choice,
// unless that's the language they're learning, then the other one. Without a
// choice it's English, or Spanish for learners of English.
export const baseLanguageFor = (target, preferred = "en") =>
  preferred === target ? BASE_LANGUAGES.find((code) => code !== target) : preferred;
