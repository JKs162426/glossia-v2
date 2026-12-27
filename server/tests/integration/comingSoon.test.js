import { describe, it, expect, vi } from "vitest";
import request from "supertest";
import app from "../../src/app.js";
import pool from "../../src/config/db.js";
import { createTestUser } from "./helpers.js";
import { answersFor, finishLesson, startLesson } from "./lessonHelpers.js";
import { apiMessage } from "../../src/config/messages.js";

// A language missing words shows "Coming soon". Every language is complete
// today, so this file pretends Japanese isn't.
vi.mock("../../src/services/curriculumService.js", async (importOriginal) => {
  const original = await importOriginal();
  const isLanguageAvailable = (code) => code !== "ja";
  return {
    ...original,
    isLanguageAvailable,
    getLanguages: () =>
      original.getLanguages().map(({ code }) => ({ code, available: isLanguageAvailable(code) })),
  };
});

const get = (user, path) => request(app).get(path).set("Cookie", user.cookie);
const pickLanguage = (user, language) =>
  request(app).put("/api/users/language").set("Cookie", user.cookie).send({ language });
const targetLanguage = async (user) =>
  (await pool.query("SELECT target_language FROM users WHERE id = ?", [user.id]))[0][0]
    .target_language;

const progressRows = async (user) =>
  (
    await pool.query(
      "SELECT language, lesson_id, best_score, stars FROM lesson_progress WHERE user_id = ? ORDER BY language",
      [user.id],
    )
  )[0];

describe('a language that is "Coming soon"', () => {
  it("is listed as unavailable", async () => {
    const user = await createTestUser();
    const { body } = await get(user, "/api/learn/languages");
    expect(body.languages.find((l) => l.code === "ja")).toEqual({ code: "ja", available: false });
    expect(body.languages.filter((l) => l.available)).toHaveLength(8);
  });

  it("refuses its lessons with 409, to open, to start or to complete", async () => {
    const user = await createTestUser();
    const opened = await get(user, "/api/learn/lessons/a1-u1-l1?language=ja");
    expect(opened.status).toBe(409);
    expect(opened.body.message).toBe("Lessons in this language are coming soon");
    expect((await startLesson(user, "a1-u1-l1", { language: "ja" })).status).toBe(409);

    const other = await startLesson(user, "a1-u1-l1", { language: "es" });
    const finished = await finishLesson(user, "a1-u1-l1", {
      language: "ja",
      attemptId: other.body.attemptId,
      answers: answersFor(other.body.exercises),
    });
    expect(finished.status).toBe(409);
  });

  it("keeps the learner's progress in it, and other languages work as before", async () => {
    const user = await createTestUser();
    await pool.query(
      "INSERT INTO lesson_progress (user_id, language, lesson_id, best_score, stars) VALUES (?, 'ja', 'a1-u1-l1', 90, 2)",
      [user.id],
    );

    const path = await get(user, "/api/learn/path?language=ja");
    expect(path.status).toBe(200);
    expect(path.body).toMatchObject({ language: "ja", available: false });
    expect(path.body.levels[0].completed).toBe(1);
    expect(path.body.levels[0].units[0].nodes[0]).toMatchObject({ status: "completed", stars: 2 });

    expect((await get(user, "/api/learn/lessons/a1-u1-l1?language=es")).status).toBe(200);
    expect(await progressRows(user)).toEqual([
      { language: "ja", lesson_id: "a1-u1-l1", best_score: 90, stars: 2 },
    ]);
  });

  it("can't be picked to learn, and a learner already in it can still leave", async () => {
    const user = await createTestUser();
    const before = await targetLanguage(user);
    const refused = await pickLanguage(user, "ja");
    expect(refused.status).toBe(409);
    expect(refused.body).toEqual(apiMessage("language_coming_soon"));
    expect(await targetLanguage(user)).toBe(before);

    await pool.query("UPDATE users SET target_language = 'ja' WHERE id = ?", [user.id]);
    const left = await pickLanguage(user, "fr");
    expect(left.status).toBe(200);
    expect(left.body.user.target_language).toBe("fr");
  });
});
