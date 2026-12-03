import pool from "../config/db.js";

// Messages kept per learner and language: what Iris remembers of the
// conversation. Always even, so the kept history starts with a question.
export const IRIS_HISTORY = 10;

const toMessage = (row) => ({
  id: row.id,
  role: row.role,
  text: row.text,
  word: row.word ?? null,
  createdAt: row.created_at,
});

// Oldest first, as they're shown and sent to Gemini.
export const getMessages = async (userId, language, db = pool) => {
  const [rows] = await db.query(
    `SELECT id, role, text, word, created_at FROM iris_messages
     WHERE user_id = ? AND language = ?
     ORDER BY id DESC LIMIT ?`,
    [userId, language, IRIS_HISTORY],
  );
  return rows.reverse().map(toMessage);
};

// Saves a question and Iris's answer together, then deletes what's older
// than the last IRIS_HISTORY messages. Returns the saved answer.
export const saveExchange = async (conn, { userId, language, question, answer }) => {
  await conn.query(
    "INSERT INTO iris_messages (user_id, language, role, text) VALUES (?, ?, 'user', ?)",
    [userId, language, question],
  );
  const [result] = await conn.query(
    "INSERT INTO iris_messages (user_id, language, role, text, word) VALUES (?, ?, 'model', ?, ?)",
    [userId, language, answer.text, answer.word ? JSON.stringify(answer.word) : null],
  );
  const [[oldest]] = await conn.query(
    `SELECT id FROM iris_messages WHERE user_id = ? AND language = ?
     ORDER BY id DESC LIMIT 1 OFFSET ?`,
    [userId, language, IRIS_HISTORY - 1],
  );
  if (oldest) {
    await conn.query(
      "DELETE FROM iris_messages WHERE user_id = ? AND language = ? AND id < ?",
      [userId, language, oldest.id],
    );
  }
  const [[row]] = await conn.query(
    "SELECT id, role, text, word, created_at FROM iris_messages WHERE id = ?",
    [result.insertId],
  );
  return toMessage(row);
};

export const clearMessages = async (userId, language) => {
  await pool.query("DELETE FROM iris_messages WHERE user_id = ? AND language = ?", [
    userId,
    language,
  ]);
};

export const getUsage = async (userId, day, db = pool) => {
  const [[row]] = await db.query(
    "SELECT messages FROM iris_usage WHERE user_id = ? AND day = ?",
    [userId, day],
  );
  return row?.messages ?? 0;
};

export const countMessage = async (conn, userId, day) => {
  await conn.query(
    `INSERT INTO iris_usage (user_id, day, messages) VALUES (?, ?, 1)
     ON DUPLICATE KEY UPDATE messages = messages + 1`,
    [userId, day],
  );
};

// The lesson the learner finished last in this language: the most recent
// finished attempt (kept a day), or else the most recent first completion.
export const getLastLessonId = async (userId, language) => {
  const [[attempt]] = await pool.query(
    `SELECT lesson_id FROM lesson_attempts
     WHERE user_id = ? AND language = ? AND completed_at IS NOT NULL
     ORDER BY completed_at DESC, id DESC LIMIT 1`,
    [userId, language],
  );
  if (attempt) return attempt.lesson_id;
  const [[progress]] = await pool.query(
    `SELECT lesson_id FROM lesson_progress WHERE user_id = ? AND language = ?
     ORDER BY completed_at DESC LIMIT 1`,
    [userId, language],
  );
  return progress?.lesson_id ?? null;
};
