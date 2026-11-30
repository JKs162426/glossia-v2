import pool from "../config/db.js";

// word_count lets the UI hide/disable decks that don't exist in a language.
export const getAllCategories = async (language) => {
  const [rows] = await pool.query(
    `SELECT c.id, c.name, c.icon, COUNT(w.id) AS word_count
     FROM categories c
     LEFT JOIN category_words w ON w.category_id = c.id AND w.language = ?
     GROUP BY c.id
     ORDER BY c.id`,
    [language],
  );
  return rows.map((row) => ({ ...row, word_count: Number(row.word_count) }));
};

export const getCategoryById = async (id) => {
  const [rows] = await pool.query(
    "SELECT id, name, icon FROM categories WHERE id = ?",
    [id],
  );
  return rows[0];
};

// The deck's words with the learner's review date for each (null: never
// reviewed on a flashcard).
export const getWordsByCategory = async (categoryId, language, userId) => {
  const [rows] = await pool.query(
    `SELECT w.id, w.word, w.translation, w.language,
            DATE_FORMAT(p.next_review_date, '%Y-%m-%d') AS next_review_date
     FROM category_words w
     LEFT JOIN flashcard_progress p
       ON p.user_id = ? AND p.language = w.language AND p.word = w.translation
     WHERE w.category_id = ? AND w.language = ?
     ORDER BY w.id`,
    [userId, categoryId, language],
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
