import pool from "../config/db.js";
import { SPANISH_MEANING, meaningsFromSpanish } from "./categoryModel.js";
import { NEW_CARD, scheduleReview } from "../services/spacedRepetition.js";

// A progress row (alias `p`) is a card the learner can review when it's still
// on a flashcard: a deck card or one of their favorites. flashcard_progress is
// keyed by the term only, and a deleted favorite leaves its row behind.
export const IS_REVIEWABLE = `(
  EXISTS (SELECT 1 FROM category_words w WHERE w.language = p.language AND w.translation = p.word)
  OR EXISTS (SELECT 1 FROM favorite_words f
             WHERE f.user_id = p.user_id AND f.language = p.language AND f.word = p.word)
)`;

// The SQL that counts the learner's cards due on `today` (their local date).
// Takes [userId, language, today]. Shared with the dashboard counters.
export const COUNT_DUE_SQL = `SELECT COUNT(*) FROM flashcard_progress p
  WHERE p.user_id = ? AND p.language = ? AND p.next_review_date <= ? AND ${IS_REVIEWABLE}`;

export const countDue = async (userId, language, today) => {
  const [[row]] = await pool.query(`SELECT (${COUNT_DUE_SQL}) AS total`, [userId, language, today]);
  return Number(row.total);
};

// The cards due on `today`, most overdue first, then the hardest (lowest
// easiness). A deck card wins over a favorite with the same term; the term is
// the card's own spelling, which the session then sends back. A deck card's
// meaning is in `base`, the base language in effect; a favorite keeps the
// meaning it was saved with.
export const getDueCards = async (userId, language, today, limit, base) => {
  const [rows] = await pool.query(
    `SELECT p.id,
            COALESCE(w.translation, f.word) AS term,
            COALESCE(es.translation, w.word, f.translation) AS meaning,
            DATE_FORMAT(p.next_review_date, '%Y-%m-%d') AS nextReviewDate
     FROM flashcard_progress p
     LEFT JOIN category_words w ON w.language = p.language AND w.translation = p.word
     ${SPANISH_MEANING}
     LEFT JOIN favorite_words f
       ON f.user_id = p.user_id AND f.language = p.language AND f.word = p.word
     WHERE p.user_id = ? AND p.language = ? AND p.next_review_date <= ?
       AND (w.id IS NOT NULL OR f.id IS NOT NULL)
     ORDER BY p.next_review_date, p.easiness, p.id
     LIMIT ?`,
    [meaningsFromSpanish(language, base), userId, language, today, limit],
  );
  return rows;
};

// Every term the learner can review in a language: all deck cards plus their
// favorites. The "due for review" deck accepts these.
export const getReviewableTerms = async (userId, language) => {
  const [rows] = await pool.query(
    `SELECT translation AS term FROM category_words WHERE language = ?
     UNION ALL
     SELECT word FROM favorite_words WHERE user_id = ? AND language = ?`,
    [language, userId, language],
  );
  return new Set(rows.map((row) => row.term));
};

// Matches how the database compares terms (utf8mb4_0900_ai_ci): case and
// accents don't count, so "perro" and "Perro" are one progress row.
const fold = (term) => term.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

// Saves a session's reviews ({ word, quality }) and reschedules each card
// with SM-2. Runs inside the session's transaction (`db`): the rows are
// locked, so two sessions at once can't both start from the same schedule.
export const recordReviews = async (userId, language, reviews, today, db) => {
  const [rows] = await db.query(
    `SELECT word, easiness, interval_days, repetitions,
            DATE_FORMAT(next_review_date, '%Y-%m-%d') AS next_review_date
     FROM flashcard_progress
     WHERE user_id = ? AND language = ? AND word IN (?)
     FOR UPDATE`,
    [userId, language, reviews.map((r) => r.word)],
  );
  const current = new Map(
    rows.map((row) => [
      fold(row.word),
      {
        easiness: Number(row.easiness),
        intervalDays: row.interval_days,
        repetitions: row.repetitions,
        nextReviewDate: row.next_review_date,
      },
    ]),
  );

  const values = reviews.map(({ word, quality }) => {
    const next = scheduleReview(current.get(fold(word)) ?? NEW_CARD, quality, today);
    const known = quality >= 3;
    return [
      userId,
      word,
      language,
      known ? 1 : 0,
      known ? 0 : 1,
      next.easiness,
      next.intervalDays,
      next.repetitions,
      next.nextReviewDate,
    ];
  });
  await db.query(
    `INSERT INTO flashcard_progress
       (user_id, word, language, correct_count, incorrect_count,
        easiness, interval_days, repetitions, next_review_date)
     VALUES ?
     ON DUPLICATE KEY UPDATE
       correct_count = correct_count + VALUES(correct_count),
       incorrect_count = incorrect_count + VALUES(incorrect_count),
       easiness = VALUES(easiness),
       interval_days = VALUES(interval_days),
       repetitions = VALUES(repetitions),
       next_review_date = VALUES(next_review_date),
       last_reviewed = CURRENT_TIMESTAMP`,
    [values],
  );
};
