import { describe, it, expect } from "vitest";
import request from "supertest";
import app from "../../src/app.js";
import pool from "../../src/config/db.js";
import { A1_NODE_IDS, BADGES } from "../../src/services/badgeService.js";
import { createTestUser } from "./helpers.js";
import { answersFor, finishLesson, playLesson, startLesson } from "./lessonHelpers.js";

// Badges are checked when a lesson or a flashcard session is saved, and the
// ones earned right then come back as `newBadges`, once.

const ANIMALS = 3; // a Spanish deck from the seed data
const utcDay = (daysAgo) => new Date(Date.now() - daysAgo * 86_400_000).toISOString().slice(0, 10);

// A fixed-offset zone where it's now `hour` o'clock, so the tests don't
// depend on when they run. Etc/GMT-5 is UTC+5 (the sign is reversed).
const zoneAtHour = (hour) => {
  let offset = (hour - new Date().getUTCHours() + 24) % 24;
  if (offset > 14) offset -= 24;
  if (offset === 0) return "Etc/GMT";
  return offset > 0 ? `Etc/GMT-${offset}` : `Etc/GMT+${-offset}`;
};
// Picked away from 11 PM and 4 AM, so a change of hour mid-test can't matter.
const DAYTIME = zoneAtHour(13);
const NIGHT = zoneAtHour(1);

const ids = (res) => res.body.newBadges.map((badge) => badge.id);

const reviewCards = (user) =>
  request(app)
    .post("/api/flashcards/sessions")
    .set("Cookie", user.cookie)
    .send({ language: "es", categoryId: ANIMALS, results: [{ word: "Perro", quality: 5 }] });

const listBadges = (user) => request(app).get("/api/users/me/badges").set("Cookie", user.cookie);

const earned = async (user) =>
  (await listBadges(user)).body.badges.filter((b) => b.earnedAt).map((b) => b.id);

const activeDays = (user, daysAgo) =>
  pool.query(
    `INSERT INTO activity_days (user_id, day, xp) VALUES ${daysAgo.map(() => "(?, ?, 10)").join(", ")}`,
    daysAgo.flatMap((n) => [user.id, utcDay(n)]),
  );

const completedLessons = (user, language, lessonIds, score) =>
  pool.query(
    `INSERT INTO lesson_progress (user_id, language, lesson_id, best_score, stars)
     VALUES ${lessonIds.map(() => "(?, ?, ?, ?, 3)").join(", ")}`,
    lessonIds.flatMap((id) => [user.id, language, id, score]),
  );

const learnedWords = (user, language, count) =>
  pool.query(
    `INSERT INTO flashcard_progress (user_id, word, language, correct_count, incorrect_count)
     VALUES ${Array.from({ length: count }, () => "(?, ?, ?, 1, 0)").join(", ")}`,
    Array.from({ length: count }, (_, i) => [user.id, `word ${i}`, language]).flat(),
  );

// A lesson opened `seconds` ago, then finished with every answer right.
const lessonTaking = async (user, seconds, { zone = DAYTIME, wrong = 0 } = {}) => {
  const attempt = await startLesson(user, "a1-u1-l1");
  await pool.query(
    "UPDATE lesson_attempts SET created_at = NOW() - INTERVAL ? SECOND WHERE id = ?",
    [seconds, attempt.body.attemptId],
  );
  return finishLesson(
    user,
    "a1-u1-l1",
    { attemptId: attempt.body.attemptId, answers: answersFor(attempt.body.exercises, { wrong }) },
    { zone },
  );
};

describe("GET /api/users/me/badges", () => {
  it("lists every badge, none earned for a new learner", async () => {
    const res = await listBadges(await createTestUser());

    expect(res.status).toBe(200);
    expect(res.body.badges.map((b) => b.id)).toEqual(BADGES.map((b) => b.id));
    expect(res.body.badges[0]).toEqual({
      id: "on-fire",
      name: "On Fire",
      description: "Practice 7 days in a row.",
      icon: "flame",
      earnedAt: null,
    });
    expect(res.body.badges.every((b) => b.earnedAt === null)).toBe(true);
  });

  it("needs a session", async () => {
    expect((await request(app).get("/api/users/me/badges")).status).toBe(401);
  });

  it("shows only the learner's own badges", async () => {
    const ana = await createTestUser();
    const ben = await createTestUser();
    await playLesson(ana, "a1-u1-l1", { zone: NIGHT });

    expect(await earned(ana)).toContain("night-owl");
    expect(await earned(ben)).toEqual([]);
  });
});

describe("Speed Run", () => {
  it("is earned by a lesson finished in under 90 seconds", async () => {
    const user = await createTestUser();
    const res = await lessonTaking(user, 60);

    expect(res.status).toBe(200);
    expect(res.body.newBadges).toEqual([
      {
        id: "speed-run",
        name: "Speed Run",
        description: "Finish a lesson in under 90 seconds with 80% or more.",
        icon: "bolt",
      },
    ]);
    const [badge] = (await listBadges(user)).body.badges.filter((b) => b.id === "speed-run");
    expect(new Date(badge.earnedAt).getTime()).toBeGreaterThan(Date.now() - 60_000);
  });

  it("isn't earned at 90 seconds or more, timed by the server", async () => {
    const user = await createTestUser();
    expect(ids(await lessonTaking(user, 95))).toEqual([]);
    expect(await earned(user)).toEqual([]);
  });

  it("isn't earned by rushing through with wrong answers", async () => {
    const user = await createTestUser();
    expect(ids(await lessonTaking(user, 30, { wrong: 99 }))).toEqual([]);
  });
});

describe("Night Owl", () => {
  it("is earned by a lesson finished between 11 PM and 4 AM in the learner's time zone", async () => {
    const user = await createTestUser();
    expect(ids(await lessonTaking(user, 300, { zone: NIGHT }))).toEqual(["night-owl"]);
  });

  it("isn't earned during the day", async () => {
    const user = await createTestUser();
    expect(ids(await lessonTaking(user, 300, { zone: DAYTIME }))).toEqual([]);
  });

  it("isn't earned by flashcards", async () => {
    const user = await createTestUser();
    const res = await reviewCards(user).set("X-Time-Zone", NIGHT);
    expect(res.status).toBe(201);
    expect(res.body.newBadges).toEqual([]);
  });
});

describe("On Fire", () => {
  it("is earned on the 7th day in a row", async () => {
    const user = await createTestUser();
    await activeDays(user, [1, 2, 3, 4, 5, 6]);

    // No X-Time-Zone: today is the UTC date, like the days above.
    expect(ids(await reviewCards(user))).toEqual(["on-fire"]);
  });

  it("isn't earned with 6 days", async () => {
    const user = await createTestUser();
    await activeDays(user, [1, 2, 3, 4, 5]);

    expect(ids(await reviewCards(user))).toEqual([]);
  });

  it("counts a 7-day streak from before, for learners who had one already", async () => {
    const user = await createTestUser();
    await activeDays(user, [20, 21, 22, 23, 24, 25, 26]);

    expect(ids(await reviewCards(user))).toEqual(["on-fire"]);
  });
});

describe("First Hundred", () => {
  it("counts the words learned in every language", async () => {
    const user = await createTestUser();
    await learnedWords(user, "fr", 99);

    // The session's "Perro" is the 100th.
    expect(ids(await reviewCards(user))).toEqual(["first-hundred"]);
  });

  it("isn't earned with 99", async () => {
    const user = await createTestUser();
    await learnedWords(user, "fr", 98);

    expect(ids(await reviewCards(user))).toEqual([]);
  });
});

describe("Explorer", () => {
  it("is earned by studying a third language, in lessons or flashcards", async () => {
    const user = await createTestUser();
    await completedLessons(user, "fr", ["a1-u1-l1"], 100);
    await completedLessons(user, "de", ["a1-u1-l1"], 100);

    expect(ids(await reviewCards(user))).toEqual(["explorer"]);
  });

  it("isn't earned with two", async () => {
    const user = await createTestUser();
    await completedLessons(user, "fr", ["a1-u1-l1"], 100);

    expect(ids(await reviewCards(user))).toEqual([]);
  });
});

describe("A1 Graduate", () => {
  const last = A1_NODE_IDS.at(-1);
  const graduate = async (user) =>
    playLesson(user, last, { zone: DAYTIME }).then((res) => {
      expect(res.status).toBe(200);
      return res;
    });

  it("is earned by 90% or more on every A1 lesson and checkpoint of one language", async () => {
    const user = await createTestUser();
    await completedLessons(user, "es", A1_NODE_IDS.slice(0, -1), 90);

    expect(ids(await graduate(user))).toContain("a1-graduate");
  });

  it("isn't earned while one of them is under 90%", async () => {
    const user = await createTestUser();
    await completedLessons(user, "es", A1_NODE_IDS.slice(0, -2), 95);
    await completedLessons(user, "es", [A1_NODE_IDS.at(-2)], 89);

    expect(ids(await graduate(user))).not.toContain("a1-graduate");
  });

  it("needs them all in the same language", async () => {
    const user = await createTestUser();
    const half = Math.floor(A1_NODE_IDS.length / 2);
    await completedLessons(user, "fr", A1_NODE_IDS.slice(0, half), 100);
    await completedLessons(user, "es", A1_NODE_IDS.slice(half), 100);

    expect(ids(await reviewCards(user))).not.toContain("a1-graduate");
  });
});

describe("newBadges", () => {
  it("announces a badge once, and again only when a lost response is sent again", async () => {
    const user = await createTestUser();
    const attempt = await startLesson(user, "a1-u1-l1");
    const body = { attemptId: attempt.body.attemptId, answers: answersFor(attempt.body.exercises) };

    const first = await finishLesson(user, "a1-u1-l1", body, { zone: NIGHT });
    const retry = await finishLesson(user, "a1-u1-l1", body, { zone: NIGHT });
    const next = await playLesson(user, "a1-u1-l1", { zone: NIGHT });

    expect(ids(first)).toContain("night-owl");
    expect(retry.body).toEqual(first.body);
    expect(ids(next)).toEqual([]);
  });

  it("gives a badge once when two lessons that earn it finish at the same time", async () => {
    const user = await createTestUser();
    const results = await Promise.all([
      playLesson(user, "a1-u1-l1", { zone: NIGHT }),
      playLesson(user, "a1-u1-l1", { zone: NIGHT }),
    ]);

    expect(results.map((res) => res.status)).toEqual([200, 200]);
    expect(results.flatMap(ids).filter((id) => id === "night-owl")).toHaveLength(1);
    const [[{ count }]] = await pool.query(
      "SELECT COUNT(*) AS count FROM user_badges WHERE user_id = ? AND badge = 'night-owl'",
      [user.id],
    );
    expect(Number(count)).toBe(1);
  });

  it("are deleted with the account", async () => {
    const user = await createTestUser();
    await playLesson(user, "a1-u1-l1", { zone: NIGHT });
    await pool.query("DELETE FROM users WHERE id = ?", [user.id]);

    const [rows] = await pool.query("SELECT 1 FROM user_badges WHERE user_id = ?", [user.id]);
    expect(rows).toEqual([]);
  });
});
