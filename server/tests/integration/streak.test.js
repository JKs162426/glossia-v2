import { describe, it, expect } from "vitest";
import request from "supertest";
import app from "../../src/app.js";
import pool from "../../src/config/db.js";
import { createTestUser } from "./helpers.js";
import { playLesson, startLesson, answersFor, finishLesson } from "./lessonHelpers.js";

// The results screens celebrate the streak once a day: lessons and flashcard
// sessions answer `newStreak` (the streak, counting today) only when they're
// the day's first activity, and null afterwards. Without X-Time-Zone the
// server's "today" is the UTC date.
const ANIMALS = 3; // a Spanish deck from the seed data
const utcDay = (daysAgo) => new Date(Date.now() - daysAgo * 86_400_000).toISOString().slice(0, 10);

const reviewCards = (user) =>
  request(app)
    .post("/api/flashcards/sessions")
    .set("Cookie", user.cookie)
    .send({ language: "es", categoryId: ANIMALS, results: [{ word: "Perro", quality: 5 }] });

const activeDays = (user, ...daysAgo) =>
  pool.query(
    `INSERT INTO activity_days (user_id, day, xp) VALUES ${daysAgo.map(() => "(?, ?, 10)").join(", ")}`,
    daysAgo.flatMap((n) => [user.id, utcDay(n)]),
  );

describe("newStreak", () => {
  it("is 1 for a new learner's first lesson, then null for the next one that day", async () => {
    const user = await createTestUser();

    const first = await playLesson(user, "a1-u1-l1");
    expect(first.status).toBe(200);
    expect(first.body.newStreak).toBe(1);

    const second = await playLesson(user, "a1-u1-l1");
    expect(second.body.newStreak).toBeNull();
  });

  it("counts the days before today", async () => {
    const user = await createTestUser();
    await activeDays(user, 1, 2, 3);

    const res = await playLesson(user, "a1-u1-l1");

    expect(res.body.newStreak).toBe(4);
  });

  it("starts again at 1 after a missed day", async () => {
    const user = await createTestUser();
    await activeDays(user, 2, 3);

    const res = await playLesson(user, "a1-u1-l1");

    expect(res.body.newStreak).toBe(1);
  });

  it("comes with the day's first flashcard session too, and not after a lesson", async () => {
    const user = await createTestUser();
    await activeDays(user, 1);

    const session = await reviewCards(user);
    expect(session.status).toBe(201);
    expect(session.body.newStreak).toBe(2);

    expect((await playLesson(user, "a1-u1-l1")).body.newStreak).toBeNull();
    expect((await reviewCards(user)).body.newStreak).toBeNull();
  });

  it("is the same when a lost response is sent again, so the screen can still show it", async () => {
    const user = await createTestUser();
    const attempt = await startLesson(user, "a1-u1-l1");
    const body = { attemptId: attempt.body.attemptId, answers: answersFor(attempt.body.exercises) };

    const first = await finishLesson(user, "a1-u1-l1", body);
    const retry = await finishLesson(user, "a1-u1-l1", body);

    expect(first.body.newStreak).toBe(1);
    expect(retry.body).toEqual(first.body);
  });
});
