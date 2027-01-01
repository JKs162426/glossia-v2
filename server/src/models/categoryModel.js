import pool from "../config/db.js";

// category_words keeps each card as `translation` (the term, in the language
// learned) and `word` (its reference): English, or Spanish in the English
// decks. Every deck has the same cards in every language, so a card's
// Spanish meaning is the Spanish deck's term with the same English reference.
//
// SPANISH_MEANING joins it as `es` onto a card row `w`; the leading `?` turns
// it on (true) or off (false). The card's meaning is then
// COALESCE(es.translation, w.word).
export const SPANISH_MEANING = `LEFT JOIN category_words es
  ON ? AND es.language = 'es' AND es.category_id = w.category_id AND es.word = w.word`;

// Whether meanings come from the Spanish deck: learning from Spanish, any
// language but English (the English decks' reference is already Spanish).
// `base` is the base language in effect (baseLanguageFor).
export const meaningsFromSpanish = (language, base) => base === "es" && language !== "en";

// SQL for a deck's name in the base language in effect; the `?` is whether
// it's Spanish. A deck without a Spanish name shows the English one.
export const DECK_NAME = "IF(?, COALESCE(c.name_es, c.name), c.name)";

// word_count lets the UI hide/disable decks that don't exist in a language.
export const getAllCategories = async (language, base) => {
  const [rows] = await pool.query(
    `SELECT c.id, ${DECK_NAME} AS name, c.icon, COUNT(w.id) AS word_count
     FROM categories c
     LEFT JOIN category_words w ON w.category_id = c.id AND w.language = ?
     GROUP BY c.id
     ORDER BY c.id`,
    [base === "es", language],
  );
  return rows.map((row) => ({ ...row, word_count: Number(row.word_count) }));
};

export const getCategoryById = async (id, base) => {
  const [rows] = await pool.query(
    `SELECT c.id, ${DECK_NAME} AS name, c.icon FROM categories c WHERE c.id = ?`,
    [base === "es", id],
  );
  return rows[0];
};

// The deck's cards ({ id, term, meaning }) with the learner's review date
// for each (null: never reviewed on a flashcard). `base` is the base
// language in effect: the meanings are in it.
export const getWordsByCategory = async (categoryId, language, userId, base) => {
  const [rows] = await pool.query(
    `SELECT w.id, w.translation AS term, COALESCE(es.translation, w.word) AS meaning,
            DATE_FORMAT(p.next_review_date, '%Y-%m-%d') AS next_review_date
     FROM category_words w
     ${SPANISH_MEANING}
     LEFT JOIN flashcard_progress p
       ON p.user_id = ? AND p.language = w.language AND p.word = w.translation
     WHERE w.category_id = ? AND w.language = ?
     ORDER BY w.id`,
    [meaningsFromSpanish(language, base), userId, categoryId, language],
  );
  return rows;
};

// The deck's cards as the client shows them: `translation` is the word in
// the language being learned (see getCategoryDeck).
export const getCategoryTerms = async (categoryId, language) => {
  const [rows] = await pool.query(
    "SELECT translation FROM category_words WHERE category_id = ? AND language = ?",
    [categoryId, language],
  );
  return new Set(rows.map((row) => row.translation));
};
