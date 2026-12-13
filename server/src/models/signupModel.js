import crypto from "node:crypto";
import pool, { withTransaction } from "../config/db.js";

// A confirmation link works for this long.
export const SIGNUP_TTL_HOURS = 24;

const hashToken = (token) => crypto.createHash("sha256").update(token).digest("hex");
const newToken = () => crypto.randomBytes(32).toString("base64url");

// Saves a sign-up until its email is confirmed and returns the token for the
// link; the database only keeps its hash. Expired sign-ups are cleared on the
// way.
export const createPendingSignup = async ({
  username,
  email,
  passwordHash,
  baseLanguage = "en",
}) => {
  const token = newToken();
  await pool.query("DELETE FROM pending_signups WHERE expires_at < NOW()");
  await pool.query(
    `INSERT INTO pending_signups
       (email, username, password_hash, base_language, token_hash, expires_at)
     VALUES (?, ?, ?, ?, ?, NOW() + INTERVAL ? HOUR)`,
    [email, username, passwordHash, baseLanguage, hashToken(token), SIGNUP_TTL_HOURS],
  );
  return token;
};

// The latest sign-up still waiting for this email, to tell its owner at
// login that the email isn't confirmed yet.
export const findLatestPendingSignup = async (email) => {
  const [rows] = await pool.query(
    `SELECT id, username, password_hash FROM pending_signups
     WHERE email = ? AND expires_at > NOW()
     ORDER BY id DESC LIMIT 1`,
    [email],
  );
  return rows[0] || null;
};

// A new link for a sign-up (the old one stops working), for another 24 hours.
export const renewPendingSignup = async (id) => {
  const token = newToken();
  await pool.query(
    "UPDATE pending_signups SET token_hash = ?, expires_at = NOW() + INTERVAL ? HOUR WHERE id = ?",
    [hashToken(token), SIGNUP_TTL_HOURS, id],
  );
  return token;
};

// Creates the account of the sign-up whose link this is.
// Returns { userId }, or { error } with why it couldn't:
// - "invalid": no such link, or it expired;
// - "email_taken": the email got an account meanwhile (another sign-up's
//   link, or Google). Every sign-up for it is deleted;
// - "username_taken": someone else got the username first.
export const confirmSignup = (token) =>
  withTransaction(async (conn) => {
    const tokenHash = hashToken(token);
    const [[found]] = await conn.query(
      "SELECT email FROM pending_signups WHERE token_hash = ? AND expires_at > NOW()",
      [tokenHash],
    );
    if (!found) return { error: "invalid" };

    // Every sign-up of this email, locked in id order: two links of one email
    // opened at once (or one link twice) wait for each other instead of
    // deadlocking, and the second sees what the first did.
    const [signups] = await conn.query(
      `SELECT id, email, username, password_hash, base_language, token_hash,
              expires_at > NOW() AS live
       FROM pending_signups WHERE email = ? ORDER BY id FOR UPDATE`,
      [found.email],
    );
    const signup = signups.find((row) => row.token_hash === tokenHash && row.live);
    if (!signup) {
      // Gone while we waited: the email's account was just created. A locking
      // read sees it; a plain one would read the snapshot from before.
      const [[account]] = await conn.query(
        "SELECT 1 AS found FROM users WHERE email = ? FOR UPDATE",
        [found.email],
      );
      return { error: account ? "email_taken" : "invalid" };
    }

    let userId;
    try {
      const [result] = await conn.query(
        "INSERT INTO users (username, email, password, base_language) VALUES (?, ?, ?, ?)",
        [signup.username, signup.email, signup.password_hash, signup.base_language],
      );
      userId = result.insertId;
    } catch (err) {
      if (err.code !== "ER_DUP_ENTRY") throw err;
      if (/for key '(?:users\.)?username'/.test(err.sqlMessage)) {
        await conn.query("DELETE FROM pending_signups WHERE id = ?", [signup.id]);
        return { error: "username_taken" };
      }
      await conn.query("DELETE FROM pending_signups WHERE email = ?", [signup.email]);
      return { error: "email_taken" };
    }

    // The email has an account now: its other sign-ups' links stop working.
    await conn.query("DELETE FROM pending_signups WHERE email = ?", [signup.email]);
    return { userId };
  });
