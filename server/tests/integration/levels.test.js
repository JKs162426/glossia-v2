import { describe, it, expect } from "vitest";
import request from "supertest";
import app from "../../src/app.js";
import pool from "../../src/config/db.js";
import { getNode, getNodeOrder } from "../../src/services/curriculumService.js";
import { createTestUser } from "./helpers.js";
import { startLesson } from "./lessonHelpers.js";

// Levels on GET /api/learn/path: their status, the word previews of a locked
// level, and the lock itself, with a real session and base language.

const order = getNodeOrder();
const a1 = order.filter((id) => id.startsWith("a1-"));
const firstA2 = order.find((id) => id.startsWith("a2-"));
const firstA2Words = getNode(firstA2).items;

const get = (user, path) => request(app).get(path).set("Cookie", user.cookie);
const getPath = (user, language) => get(user, `/api/learn/path?language=${language}`);
const setBase = (user, baseLanguage) =>
  request(app).patch("/api/users/me").set("Cookie", user.cookie).send({ baseLanguage });

// Marks lessons as completed without playing them.
const complete = (user, language, ids) =>
  pool.query(
    "INSERT INTO lesson_progress (user_id, language, lesson_id, best_score, stars) VALUES ?",
    [ids.map((id) => [user.id, language, id, 100, 3])],
  );

const nodesOf = (level) => level.units.flatMap((unit) => unit.nodes);
const lessonsOf = (level) => nodesOf(level).filter((node) => node.type === "lesson");

describe("levels on the path", () => {
  it("opens A1, locks A2 and lists B1 and B2 as coming soon", async () => {
    const user = await createTestUser();
    const res = await getPath(user, "fr");

    expect(res.status).toBe(200);
    expect(res.body.levels.map(({ id, status }) => ({ id, status }))).toEqual([
      { id: "A1", status: "open" },
      { id: "A2", status: "locked" },
      { id: "B1", status: "coming_soon" },
      { id: "B2", status: "coming_soon" },
    ]);
    const [, , b1, b2] = res.body.levels;
    for (const level of [b1, b2]) expect(level).toMatchObject({ units: [], total: 0 });
  });

  it("shows the titles and words of the locked level, but not of the open one", async () => {
    const user = await createTestUser();
    const [a1Level, a2Level] = (await getPath(user, "fr")).body.levels;

    for (const node of nodesOf(a1Level)) expect(node).not.toHaveProperty("words");

    expect(a2Level.units[0].title).toBe(getNode(firstA2).unitTitle.en);
    const [first] = lessonsOf(a2Level);
    expect(first).toMatchObject({
      id: firstA2,
      title: getNode(firstA2).title.en,
      status: "locked",
    });
    expect(first.words).toEqual(firstA2Words.map((w) => ({ term: w.fr, meaning: w.en })));
    for (const node of nodesOf(a2Level)) {
      if (node.type === "checkpoint") expect(node).not.toHaveProperty("words");
    }
  });

  it("gives the preview meanings in Spanish to a Spanish speaker, and in English after switching back", async () => {
    const user = await createTestUser();
    await setBase(user, "es");
    const [, es] = (await getPath(user, "fr")).body.levels;
    expect(lessonsOf(es)[0].words.map((w) => w.meaning)).toEqual(firstA2Words.map((w) => w.es));

    await setBase(user, "en");
    const [, en] = (await getPath(user, "fr")).body.levels;
    expect(lessonsOf(en)[0].words.map((w) => w.meaning)).toEqual(firstA2Words.map((w) => w.en));
  });

  it("still refuses a previewed lesson with 403", async () => {
    const user = await createTestUser();
    expect((await get(user, `/api/learn/lessons/${firstA2}?language=fr`)).status).toBe(403);
    expect((await startLesson(user, firstA2, { language: "fr" })).status).toBe(403);
  });

  it("keeps A2 locked until the last A1 checkpoint is done, then drops the preview", async () => {
    const user = await createTestUser();
    await complete(user, "fr", a1.slice(0, -1));

    const [, stillLocked] = (await getPath(user, "fr")).body.levels;
    expect(stillLocked.status).toBe("locked");
    expect((await get(user, `/api/learn/lessons/${firstA2}?language=fr`)).status).toBe(403);

    await complete(user, "fr", a1.slice(-1));
    const [a1Level, opened] = (await getPath(user, "fr")).body.levels;
    expect(a1Level).toMatchObject({ status: "open", completed: a1.length, total: a1.length });
    expect(opened.status).toBe("open");
    expect(lessonsOf(opened)[0]).toMatchObject({ id: firstA2, status: "current" });
    expect(lessonsOf(opened)[0]).not.toHaveProperty("words");
    expect((await get(user, `/api/learn/lessons/${firstA2}?language=fr`)).status).toBe(200);
  });

  it("keeps each language's progress when switching between them", async () => {
    const user = await createTestUser();
    await complete(user, "es", a1);

    const [esA1, esA2] = (await getPath(user, "es")).body.levels;
    expect(esA1.completed).toBe(a1.length);
    expect(esA2.status).toBe("open");

    const [frA1, frA2] = (await getPath(user, "fr")).body.levels;
    expect(frA1.completed).toBe(0);
    expect(frA2.status).toBe("locked");

    const [backA1, backA2] = (await getPath(user, "es")).body.levels;
    expect(backA1.completed).toBe(a1.length);
    expect(backA2.status).toBe("open");
    const [[{ n }]] = await pool.query(
      "SELECT COUNT(*) AS n FROM lesson_progress WHERE user_id = ? AND language = 'es'",
      [user.id],
    );
    expect(Number(n)).toBe(a1.length);
  });

  it("leaves B1 and B2 off the dashboard, which shows progress bars", async () => {
    const user = await createTestUser();
    const res = await get(user, "/api/stats/overview?language=fr");
    expect(res.status).toBe(200);
    expect(res.body.levels.map((level) => level.id)).toEqual(["A1", "A2"]);
  });
});
