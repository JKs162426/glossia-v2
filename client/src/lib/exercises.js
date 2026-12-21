// The server builds the exercises and grades the answers
// (server/src/services/exerciseService.js). This copy of its typing check
// gives the learner instant feedback; keep both in sync.

const ARTICLES = {
  es: ["el", "la", "los", "las", "un", "una"],
  fr: ["le", "la", "les", "l'", "un", "une"],
  de: ["der", "die", "das", "ein", "eine"],
  it: ["il", "lo", "la", "l'", "i", "gli", "le", "un", "una"],
  pt: ["o", "a", "os", "as", "um", "uma"],
  en: ["the", "a", "an", "to"],
};

const stripAccents = (text) => text.normalize("NFD").replace(/[̀-ͯ]/g, "");

const clean = (text) =>
  text
    .toLowerCase()
    .replace(/[¿?¡!.,…;:"«»]/g, "")
    .replace(/’/g, "'")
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
// ¿ or ?), a missing article and missing accents, which many keyboards make
// hard to type. Only the letters have to be right; the lesson then shows how
// the word is written.
export function checkTyped(input, expected, language) {
  const plain = (text) => stripAccents(withoutArticle(clean(text), language));
  return { correct: plain(input) === plain(expected) };
}
