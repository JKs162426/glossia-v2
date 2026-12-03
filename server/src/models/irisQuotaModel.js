import pool, { withTransaction } from "../config/db.js";

// Iris's quota: each call to Gemini is reserved here BEFORE it's made, in the
// database, so the limits hold across requests that arrive at once and across
// server instances. A call that couldn't be reserved is never made.
//
// Policy once a call is reserved:
// - Gemini answered (well or badly), refused it, failed or timed out: the
//   reservation stays. The request reached Google, so it may have used
//   quota, and nothing proves it didn't.
// - The call was never sent (the code failed before the request): the
//   reservation is released (releaseCall).

// Gemini's daily quota resets at midnight Pacific time, so Iris's days
// follow that clock, for every learner. The learner's own time zone (the
// X-Time-Zone header) isn't used: they could change it to get a new day.
const QUOTA_TIME_ZONE = "America/Los_Angeles";
const dayFormat = new Intl.DateTimeFormat("en-CA", {
  timeZone: QUOTA_TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

export const quotaDay = (now = new Date()) => dayFormat.format(now);

export class QuotaError extends Error {
  // reason: "user_daily" | "project_daily" | "burst"
  constructor(reason) {
    super(reason);
    this.reason = reason;
  }
}

// Reserves one call for the learner, or throws QuotaError saying which limit
// stopped it. `limits`: { userDaily, projectDaily, minIntervalSeconds }.
export async function reserveCall(userId, day, limits) {
  // The day's rows first, each on its own (autocommit), so the transaction
  // below only takes the rows' write locks, always user before project: two
  // requests can't deadlock waiting for each other.
  await pool.query("INSERT IGNORE INTO iris_usage (user_id, day, messages) VALUES (?, ?, 0)", [
    userId,
    day,
  ]);
  await pool.query("INSERT IGNORE INTO iris_project_usage (day, calls) VALUES (?, 0)", [day]);

  await withTransaction(async (conn) => {
    // One statement checks and takes the learner's place: of two requests
    // at once, the second waits for the first's lock and then sees its count.
    const [user] = await conn.query(
      `UPDATE iris_usage
       SET messages = messages + 1, last_request_at = NOW(3)
       WHERE user_id = ? AND day = ? AND messages < ?
         AND (last_request_at IS NULL OR last_request_at <= NOW(3) - INTERVAL ? SECOND)`,
      [userId, day, limits.userDaily, limits.minIntervalSeconds],
    );
    if (user.affectedRows !== 1) {
      const [[row]] = await conn.query(
        "SELECT messages FROM iris_usage WHERE user_id = ? AND day = ?",
        [userId, day],
      );
      throw new QuotaError(row.messages >= limits.userDaily ? "user_daily" : "burst");
    }
    const [project] = await conn.query(
      "UPDATE iris_project_usage SET calls = calls + 1 WHERE day = ? AND calls < ?",
      [day, limits.projectDaily],
    );
    // Throwing rolls back the learner's place taken above.
    if (project.affectedRows !== 1) throw new QuotaError("project_daily");
  });
}

// Gives back a reservation whose call was never sent.
export async function releaseCall(userId, day) {
  await withTransaction(async (conn) => {
    await conn.query(
      "UPDATE iris_usage SET messages = messages - 1 WHERE user_id = ? AND day = ? AND messages > 0",
      [userId, day],
    );
    await conn.query(
      "UPDATE iris_project_usage SET calls = calls - 1 WHERE day = ? AND calls > 0",
      [day],
    );
  });
}

// Calls the learner and the whole app have made today.
export async function getUsage(userId, day) {
  const [[[user]], [[project]]] = await Promise.all([
    pool.query("SELECT messages FROM iris_usage WHERE user_id = ? AND day = ?", [userId, day]),
    pool.query("SELECT calls FROM iris_project_usage WHERE day = ?", [day]),
  ]);
  return { user: user?.messages ?? 0, project: project?.calls ?? 0 };
}
