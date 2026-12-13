import { describe, it, expect } from "vitest";
import request from "supertest";
import app from "../../src/app.js";
import pool from "../../src/config/db.js";
import { dayIn } from "../../src/middleware/localDay.js";
import { addDays } from "../../src/services/spacedRepetition.js";
import { createTestUser } from "./helpers.js";
import { playLesson } from "./lessonHelpers.js";

// Spanish decks from the seed data: Food is 2, Animals is 3.
const FOOD = 2;
const ANIMALS = 3;

// No X-Time-Zone header, so the server's "today" is the UTC date.
const today = () => dayIn("UTC");

const saveSession = (user, body) =>
  request(app)
    .post("/api/flashcards/sessions")
    .set("Cookie", user.cookie)
    .send({ language: "es", ...body });

const getDue = (user) =>
  request(app).get("/api/flashcards/due?language=es").set("Cookie", user.cookie);

const schedule = async (user, word) => {
  const [[row]] = await pool.query(
    `SELECT easiness, interval_days, repetitions,
            DATE_FORMAT(next_review_date, '%Y-%m-%d') AS next_review_date
     FROM flashcard_progress WHERE user_id = ? AND language = 'es' AND word = ?`,
    [user.id, word],
  );
  return row;
};

// Lets `days` pass for this user: their review dates move that many days
// closer, which is the same as the calendar moving forward.
const travel = (user, days) =>
  pool.query(
    "UPDATE flashcard_progress SET next_review_date = next_review_date - INTERVAL ? DAY WHERE user_id = ?",
    [days, user.id],
  );

describe("spaced repetition", () => {
  it("brings a missed card back tomorrow", async () => {
    const user = await createTestUser();
    const res = await saveSession(user, {
      categoryId: ANIMALS,
      results: [
        { word: "Perro", quality: 0 },
        { word: "Gato", quality: 3 },
      ],
    });

    expect(res.status).toBe(201);
    expect(res.body).toEqual({ correct: 1, total: 2, xp: 2, newStreak: 1, newBadges: [] });
    expect(await schedule(user, "Perro")).toMatchObject({
      repetitions: 0,
      interval_days: 1,
      next_review_date: addDays(today(), 1),
    });
    expect(Number((await schedule(user, "Perro")).easiness)).toBeLessThan(2.5);
  });

  it("spaces a card known three times in a row more than two weeks out", async () => {
    const user = await createTestUser();
    const review = () =>
      saveSession(user, { categoryId: ANIMALS, results: [{ word: "Caballo", quality: 5 }] });

    await review();
    expect((await schedule(user, "Caballo")).next_review_date).toBe(addDays(today(), 1));
    await travel(user, 1);
    await review();
    expect((await schedule(user, "Caballo")).next_review_date).toBe(addDays(today(), 6));
    await travel(user, 6);
    await review();

    const card = await schedule(user, "Caballo");
    expect(card.repetitions).toBe(3);
    expect(card.interval_days).toBeGreaterThanOrEqual(14);
    expect(card.next_review_date).toBe(addDays(today(), card.interval_days));
  });

  it("doesn't push a card further away when it's practiced before it's due", async () => {
    const user = await createTestUser();
    const review = () =>
      saveSession(user, { categoryId: ANIMALS, results: [{ word: "Vaca", quality: 5 }] });
    await review();
    const before = await schedule(user, "Vaca");

    await review();

    expect(await schedule(user, "Vaca")).toEqual(before);
  });

  it("still takes the older correct: true/false answers", async () => {
    const user = await createTestUser();
    const res = await saveSession(user, {
      categoryId: ANIMALS,
      results: [
        { word: "Perro", correct: true },
        { word: "Gato", correct: false },
      ],
    });

    expect(res.status).toBe(201);
    expect(res.body.correct).toBe(1);
    expect((await schedule(user, "Perro")).repetitions).toBe(1);
    expect((await schedule(user, "Gato")).repetitions).toBe(0);
  });

  it("rejects an unknown grade, a card without one, and a deck that's two at once (400)", async () => {
    const user = await createTestUser();
    const cases = [
      { categoryId: ANIMALS, results: [{ word: "Perro", quality: 4 }] },
      { categoryId: ANIMALS, results: [{ word: "Perro" }] },
      { categoryId: ANIMALS, deck: "review", results: [{ word: "Perro", quality: 5 }] },
      { deck: "everything", results: [{ word: "Perro", quality: 5 }] },
    ];
    for (const body of cases) {
      expect((await saveSession(user, body)).status, JSON.stringify(body)).toBe(400);
    }
  });

  it("doesn't schedule the words of a lesson", async () => {
    const user = await createTestUser();
    await playLesson(user, "a1-u1-l1");

    const [rows] = await pool.query(
      "SELECT COUNT(*) AS words, COUNT(next_review_date) AS scheduled FROM flashcard_progress WHERE user_id = ?",
      [user.id],
    );
    expect(Number(rows[0].words)).toBeGreaterThan(0);
    expect(Number(rows[0].scheduled)).toBe(0);
  });
});

describe("GET /api/flashcards/due", () => {
  it("requires a session (401)", async () => {
    expect((await request(app).get("/api/flashcards/due?language=es")).status).toBe(401);
  });

  it("lists the cards due today from every deck, most overdue first", async () => {
    const user = await createTestUser();
    await request(app)
      .post("/api/favorites")
      .set("Cookie", user.cookie)
      .send({ word: "hasta pronto", translation: "see you soon", language: "es" });
    await saveSession(user, { categoryId: ANIMALS, results: [{ word: "Perro", quality: 0 }] });
    await travel(user, 2);
    await saveSession(user, { categoryId: FOOD, results: [{ word: "Pan", quality: 0 }] });
    await saveSession(user, { results: [{ word: "hasta pronto", quality: 0 }] });
    await travel(user, 1);
    // Known today: due in a day, so not in today's list.
    await saveSession(user, { categoryId: ANIMALS, results: [{ word: "Gato", quality: 5 }] });

    const res = await getDue(user);

    expect(res.status).toBe(200);
    expect(res.body.total).toBe(3);
    expect(res.body.cards.map(({ term, meaning }) => ({ term, meaning }))).toEqual([
      { term: "Perro", meaning: "Dog" },
      { term: "Pan", meaning: "Bread" },
      { term: "hasta pronto", meaning: "see you soon" },
    ]);
  });

  it("only shows the learner's own cards, in the language asked for", async () => {
    const user = await createTestUser();
    await saveSession(user, { categoryId: ANIMALS, results: [{ word: "Perro", quality: 0 }] });
    await travel(user, 1);

    expect((await getDue(await createTestUser())).body).toEqual({
      total: 0,
      baseLanguage: "en",
      cards: [],
    });
    const french = await request(app)
      .get("/api/flashcards/due?language=fr")
      .set("Cookie", user.cookie);
    expect(french.body.total).toBe(0);
  });

  it("shows a favorite that's also a deck card once, spelled like the deck", async () => {
    const user = await createTestUser();
    // "Buenas noches" is in the Greetings deck; the progress row is the same.
    await request(app)
      .post("/api/favorites")
      .set("Cookie", user.cookie)
      .send({ word: "buenas noches", translation: "good night", language: "es" });
    await saveSession(user, { results: [{ word: "buenas noches", quality: 0 }] });
    await travel(user, 1);

    const { body } = await getDue(user);

    expect(body.total).toBe(1);
    expect(body.cards).toMatchObject([{ term: "Buenas noches", meaning: "Good night" }]);
  });
});

describe("the review deck", () => {
  it("saves a session of due cards from several decks and takes them off the list", async () => {
    const user = await createTestUser();
    await saveSession(user, { categoryId: ANIMALS, results: [{ word: "Perro", quality: 0 }] });
    await saveSession(user, { categoryId: FOOD, results: [{ word: "Pan", quality: 0 }] });
    await travel(user, 1);

    const res = await saveSession(user, {
      deck: "review",
      results: [
        { word: "Perro", quality: 5 },
        { word: "Pan", quality: 3 },
      ],
    });

    expect(res.status).toBe(201);
    // The earlier sessions already made today active: no new streak.
    expect(res.body).toEqual({ correct: 2, total: 2, xp: 2, newStreak: null, newBadges: [] });
    expect((await getDue(user)).body.total).toBe(0);
    const [[session]] = await pool.query(
      "SELECT deck, category_id FROM flashcard_sessions WHERE user_id = ? ORDER BY id DESC LIMIT 1",
      [user.id],
    );
    expect(session).toEqual({ deck: "review", category_id: null });
  });

  it("rejects words that aren't a card the learner can review (400)", async () => {
    const user = await createTestUser();
    const res = await saveSession(user, {
      deck: "review",
      results: [{ word: "palabra inventada", quality: 5 }],
    });
    expect(res.status).toBe(400);
  });
});

describe("where the learner stands", () => {
  it("marks each card of a topic deck as new, due or later", async () => {
    const user = await createTestUser();
    await saveSession(user, { categoryId: ANIMALS, results: [{ word: "Perro", quality: 0 }] });
    await travel(user, 1);
    await saveSession(user, { categoryId: ANIMALS, results: [{ word: "Gato", quality: 5 }] });

    const res = await request(app)
      .get(`/api/categories/${ANIMALS}/deck?language=es`)
      .set("Cookie", user.cookie);
    const status = Object.fromEntries(res.body.cards.map((c) => [c.term, c.status]));

    expect(status).toMatchObject({ Perro: "due", Gato: "later", Caballo: "new" });
  });

  it("counts the cards due on the dashboard and names the review sessions", async () => {
    const user = await createTestUser();
    await saveSession(user, { categoryId: ANIMALS, results: [{ word: "Perro", quality: 0 }] });
    await travel(user, 1);
    const overview = () =>
      request(app).get("/api/stats/overview?language=es").set("Cookie", user.cookie);

    expect((await overview()).body.reviewsDue).toBe(1);

    await saveSession(user, { deck: "review", results: [{ word: "Perro", quality: 5 }] });
    const res = await overview();
    expect(res.body.reviewsDue).toBe(0);
    expect(res.body.recentSessions[0]).toMatchObject({ category: "Review", icon: "repeat" });
    expect(res.body.recentSessions[1]).toMatchObject({ category: "Animals", icon: "paw" });
  });
});
