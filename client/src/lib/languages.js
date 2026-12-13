// Must stay in sync with server/src/config/languages.js
// `mark` is the language's native initials, shown by <LanguageMark>.
export const LANGUAGES = [
  { code: "en", label: "English", mark: "En", speech: "en-US" },
  { code: "es", label: "Spanish", mark: "Es", speech: "es-ES" },
  { code: "fr", label: "French", mark: "Fr", speech: "fr-FR" },
  { code: "de", label: "German", mark: "De", speech: "de-DE" },
  { code: "it", label: "Italian", mark: "It", speech: "it-IT" },
  { code: "pt", label: "Portuguese", mark: "Pt", speech: "pt-BR" },
  { code: "ru", label: "Russian", mark: "Ру", speech: "ru-RU" },
  { code: "zh", label: "Chinese", mark: "中", speech: "zh-CN" },
  { code: "ja", label: "Japanese", mark: "あ", speech: "ja-JP" },
];

export const DEFAULT_LANGUAGE = "es";

export const getLanguage = (code) =>
  LANGUAGES.find((l) => l.code === code) || LANGUAGES[1];

// Languages a learner can learn from ("I speak"), each named in itself.
export const BASE_LANGUAGES = [
  { code: "en", label: "English" },
  { code: "es", label: "Español" },
];

// The language meanings are in: the learner's choice, unless that's the
// language they're learning, then the other one. Same rule as the server.
export const baseLanguageFor = (target, preferred = "en") =>
  preferred === target
    ? BASE_LANGUAGES.find((l) => l.code !== target).code
    : preferred;
