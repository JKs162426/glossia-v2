import pool from "../config/db.js";
import {
  A1_NODE_IDS,
  BADGES,
  GRADUATE_MIN_SCORE,
  earnedBadgeIds,
  getBadge,
  longestStreak,
} from "../services/badgeService.js";

// The badges the learner has earned: [{ badge, earned_at }].
const getEarned = async (userId, db = pool) => {
  const [rows] = await db.query("SELECT badge, earned_at FROM user_badges WHERE user_id = ?", [
    userId,
  ]);
  return rows;
};

// Every badge, earned or not, in the order they're defined. `earnedAt` is
// null for the ones not earned yet.
export const getBadges = async (userId) => {
  const earned = new Map((await getEarned(userId)).map((row) => [row.badge, row.earned_at]));
  return BADGES.map((badge) => ({ ...badge, earnedAt: earned.get(badge.id) ?? null }));
};

// What the badge rules look at (badgeService.js), read from the learner's
// progress in every language. `db`: the transaction that just saved a lesson
// or flashcard session, so its progress counts.
export const getBadgeFacts = async (userId, db = pool) => {
  const [[counts]] = await db.query(
    `SELECT
       (SELECT COUNT(*) FROM flashcard_progress
         WHERE user_id = ? AND correct_count > 0) AS wordsLearned,
       (SELECT COUNT(*) FROM (
          SELECT language FROM lesson_progress WHERE user_id = ?
          UNION
          SELECT language FROM flashcard_sessions WHERE user_id = ?
        ) studied) AS languages,
       (SELECT COUNT(*) FROM (
          SELECT language FROM lesson_progress
          WHERE user_id = ? AND best_score >= ? AND lesson_id IN (?)
          GROUP BY language
          HAVING COUNT(*) = ?
        ) graduated) AS a1Languages`,
    [userId, userId, userId, userId, GRADUATE_MIN_SCORE, A1_NODE_IDS, A1_NODE_IDS.length],
  );
  const [days] = await db.query("SELECT day FROM activity_days WHERE user_id = ?", [userId]);

  return {
    wordsLearned: Number(counts.wordsLearned),
    languages: Number(counts.languages),
    a1Graduate: Number(counts.a1Languages) > 0,
    longestStreak: longestStreak(days.map((row) => row.day)),
  };
};

// Checks every badge the learner doesn't have yet and awards the ones they've
// now earned. Runs in the transaction that saves a lesson or a flashcard
// session (`conn`), after its progress and XP. `lesson`: { seconds, score,
// hour } when a lesson was just finished, else null.
// Returns the badges awarded now, for the results screen to announce.
export const awardNewBadges = async (conn, userId, { lesson = null } = {}) => {
  const had = new Set((await getEarned(userId, conn)).map((row) => row.badge));
  if (had.size === BADGES.length) return [];

  const facts = { ...(await getBadgeFacts(userId, conn)), lesson };
  const awarded = [];
  for (const id of earnedBadgeIds(facts)) {
    if (had.has(id)) continue;
    // The primary key keeps one row per badge: of two requests at once, only
    // the one that inserts it announces it.
    const [result] = await conn.query(
      "INSERT IGNORE INTO user_badges (user_id, badge) VALUES (?, ?)",
      [userId, id],
    );
    if (result.affectedRows === 1) {
      const { name, description, icon } = getBadge(id);
      awarded.push({ id, name, description, icon });
    }
  }
  return awarded;
};
