import pool from "../config/db.js";
import { DECK_NAME } from "./categoryModel.js";
import { COUNT_DUE_SQL } from "./reviewModel.js";
import { computeStreak } from "../services/activityService.js";

// One query (and one pool connection) for the dashboard counters. `today` is
// the user's local date (req.today), for the cards due for review.
export const getCounts = async (userId, language, today) => {
  const [[counts]] = await pool.query(
    `SELECT
       (SELECT COUNT(*) FROM favorite_words WHERE user_id = ?) AS favorites,
       (SELECT COUNT(*) FROM flashcard_progress
         WHERE user_id = ? AND language = ? AND correct_count > 0) AS wordsLearned,
       (SELECT COALESCE(SUM(total), 0) FROM flashcard_sessions WHERE user_id = ?) AS flashcardsReviewed,
       (SELECT COALESCE(SUM(xp), 0) FROM activity_days WHERE user_id = ?) AS totalXp,
       (${COUNT_DUE_SQL}) AS reviewsDue`,
    [userId, userId, language, userId, userId, userId, language, today],
  );

  return {
    favorites: Number(counts.favorites),
    wordsLearned: Number(counts.wordsLearned),
    flashcardsReviewed: Number(counts.flashcardsReviewed),
    totalXp: Number(counts.totalXp),
    reviewsDue: Number(counts.reviewsDue),
  };
};

// Days with activity in the year up to `today`, the user's local date
// (req.today), newest first. Days are stored in that same calendar (addXp).
export const getActivityDays = async (userId, today, db = pool) => {
  const [rows] = await db.query(
    `SELECT day, xp FROM activity_days
     WHERE user_id = ? AND day > ? - INTERVAL 1 YEAR
     ORDER BY day DESC`,
    [userId, today],
  );
  return { rows, today };
};

// The streak in days, counting today. `db`: a transaction's connection, to
// count the activity it just added.
export const getStreak = async (userId, today, db = pool) =>
  computeStreak((await getActivityDays(userId, today, db)).rows, today);

export const getRecentFavorites = async (userId, limit = 4) => {
  const [rows] = await pool.query(
    "SELECT id, word, translation, language FROM favorite_words WHERE user_id = ? ORDER BY created_at DESC, id DESC LIMIT ?",
    [userId, limit],
  );
  return rows;
};

// `base` is the base language in effect: deck names are in it. `deck` tells
// the review and favorites decks apart, which the client names itself.
export const getRecentSessions = async (userId, base, limit = 4) => {
  const [rows] = await pool.query(
    `SELECT s.id, s.language, s.correct, s.total, s.created_at, s.deck,
            CASE s.deck WHEN 'review' THEN 'Review' WHEN 'favorites' THEN 'Favorites'
              ELSE ${DECK_NAME} END AS category,
            CASE s.deck WHEN 'review' THEN 'repeat' WHEN 'favorites' THEN 'star'
              ELSE c.icon END AS icon
     FROM flashcard_sessions s
     LEFT JOIN categories c ON c.id = s.category_id
     WHERE s.user_id = ?
     ORDER BY s.created_at DESC, s.id DESC
     LIMIT ?`,
    [base === "es", userId, limit],
  );
  return rows;
};
