import { describe, it, expect, beforeEach, vi } from "vitest";
import request from "supertest";
import app from "../../src/app.js";
import pool from "../../src/config/db.js";
import { outbox } from "../../src/services/mailer.js";
import { getNode } from "../../src/services/curriculumService.js";
import { createTestUser, uniqueUser } from "./helpers.js";
import { startLesson } from "./lessonHelpers.js";

// The language a learner learns from (users.base_language): lesson,
// checkpoint and flashcard meanings are in it.

const ANIMALS = 3;

const setBase = (user, baseLanguage) =>
  request(app).patch("/api/users/me").set("Cookie", user.cookie).send({ baseLanguage });

const get = (user, path) => request(app).get(path).set("Cookie", user.cookie);

// The Spanish deck card with the same English reference: what a Spanish
// speaker should see as the meaning of a card in another language.
const spanishFor = async (language, term) => {
  const [[row]] = await pool.query(
    `SELECT es.translation FROM category_words w
     JOIN category_words es
       ON es.language = 'es' AND es.category_id = w.category_id AND es.word = w.word
     WHERE w.language = ? AND w.translation = ?`,
    [language, term],
  );
  return row.translation;
};

const firstLessonWords = getNode("a1-u1-l1").items;

beforeEach(() => {
  outbox.length = 0;
});

describe("PATCH /api/users/me", () => {
  it("saves the language the learner learns from", async () => {
    const user = await createTestUser();

    const res = await setBase(user, "es");

    expect(res.status).toBe(200);
    expect(res.body.user).toMatchObject({ id: user.id, base_language: "es" });
    expect((await get(user, "/api/auth/me")).body.user.base_language).toBe("es");
  });

  it("refuses a language that isn't English or Spanish", async () => {
    const user = await createTestUser();

    for (const baseLanguage of ["fr", "", undefined, 1]) {
      const res = await setBase(user, baseLanguage);
      expect(res.status, String(baseLanguage)).toBe(400);
    }
    expect((await get(user, "/api/auth/me")).body.user.base_language).toBe("en");
  });

  it("needs a session", async () => {
    const res = await request(app).patch("/api/users/me").send({ baseLanguage: "es" });
    expect(res.status).toBe(401);
  });
});

describe("a Spanish speaker learning French", () => {
  it("sees the lesson meanings in Spanish, and in English after switching back", async () => {
    const user = await createTestUser();
    await setBase(user, "es");

    const path = await get(user, "/api/learn/path?language=fr");
    expect(path.body.baseLanguage).toBe("es");

    const lesson = await get(user, "/api/learn/lessons/a1-u1-l1?language=fr");
    expect(lesson.body.baseLanguage).toBe("es");
    expect(lesson.body.cards.map((c) => c.meaning)).toEqual(firstLessonWords.map((w) => w.es));

    // The exercises a lesson is played with use them too.
    const attempt = await startLesson(user, "a1-u1-l1", { language: "fr" });
    const spanish = new Set(firstLessonWords.map((w) => w.es));
    const prompts = attempt.body.exercises.filter((e) => e.type === "reverse");
    expect(prompts.length).toBeGreaterThan(0);
    for (const e of prompts) expect(spanish.has(e.card.meaning), e.card.meaning).toBe(true);

    await setBase(user, "en");
    const again = await get(user, "/api/learn/lessons/a1-u1-l1?language=fr");
    expect(again.body.baseLanguage).toBe("en");
    expect(again.body.cards.map((c) => c.meaning)).toEqual(firstLessonWords.map((w) => w.en));
  });

  it("sees topic deck meanings in Spanish", async () => {
    const user = await createTestUser();
    await setBase(user, "es");

    const res = await get(user, `/api/categories/${ANIMALS}/deck?language=fr`);

    expect(res.status).toBe(200);
    expect(res.body.baseLanguage).toBe("es");
    expect(res.body.cards.length).toBeGreaterThan(10);
    for (const card of res.body.cards) {
      expect(card.meaning, card.term).toBe(await spanishFor("fr", card.term));
    }
    const dog = res.body.cards.find((c) => c.term === "Chien");
    expect(dog.meaning).toBe("Perro");

    await setBase(user, "en");
    const english = await get(user, `/api/categories/${ANIMALS}/deck?language=fr`);
    expect(english.body.cards.find((c) => c.term === "Chien").meaning).toBe("Dog");
  });

  it("sees the cards due for review in Spanish, favorites with their saved meaning", async () => {
    const user = await createTestUser();
    await setBase(user, "es");
    await pool.query(
      "INSERT INTO favorite_words (user_id, word, translation, language) VALUES (?, 'Merci beaucoup', 'Thanks a lot', 'fr')",
      [user.id],
    );
    const review = (body) =>
      request(app)
        .post("/api/flashcards/sessions")
        .set("Cookie", user.cookie)
        .send({ language: "fr", ...body });
    expect(
      (await review({ categoryId: ANIMALS, results: [{ word: "Chien", quality: 0 }] })).status,
    ).toBe(201);
    // No deck and no categoryId: the favorites deck.
    expect((await review({ results: [{ word: "Merci beaucoup", quality: 0 }] })).status).toBe(201);
    await pool.query(
      "UPDATE flashcard_progress SET next_review_date = next_review_date - INTERVAL 1 DAY WHERE user_id = ?",
      [user.id],
    );

    const res = await get(user, "/api/flashcards/due?language=fr");

    expect(res.body.baseLanguage).toBe("es");
    expect(res.body.cards.map(({ term, meaning }) => ({ term, meaning }))).toEqual(
      expect.arrayContaining([
        { term: "Chien", meaning: "Perro" },
        { term: "Merci beaucoup", meaning: "Thanks a lot" },
      ]),
    );
  });
});

describe("the language being learned is never the base", () => {
  it("uses English for a Spanish speaker learning Spanish", async () => {
    const user = await createTestUser();
    await setBase(user, "es");

    const lesson = await get(user, "/api/learn/lessons/a1-u1-l1?language=es");
    expect(lesson.body.baseLanguage).toBe("en");
    expect(lesson.body.cards.map((c) => c.meaning)).toEqual(firstLessonWords.map((w) => w.en));

    const deck = await get(user, `/api/categories/${ANIMALS}/deck?language=es`);
    expect(deck.body.baseLanguage).toBe("en");
    expect(deck.body.cards.find((c) => c.term === "Perro").meaning).toBe("Dog");
  });

  it("uses Spanish for an English speaker learning English", async () => {
    const user = await createTestUser();

    const lesson = await get(user, "/api/learn/lessons/a1-u1-l1?language=en");
    expect(lesson.body.baseLanguage).toBe("es");
    expect(lesson.body.cards.map((c) => c.meaning)).toEqual(firstLessonWords.map((w) => w.es));

    const deck = await get(user, `/api/categories/${ANIMALS}/deck?language=en`);
    expect(deck.body.baseLanguage).toBe("es");
    expect(deck.body.cards.find((c) => c.term === "Dog").meaning).toBe("Perro");
  });
});

describe("choosing it when signing up", () => {
  // The email is sent after the response, so wait for it to arrive.
  const linkTokenFor = (to) =>
    vi.waitFor(() => {
      const mail = outbox.findLast((m) => m.to === to && /Confirm your email/.test(m.subject));
      if (!mail) throw new Error(`no email to ${to}`);
      return mail.text.match(/\/verify-email#token=([A-Za-z0-9_-]{43})/)[1];
    });

  it("gives the new account the language chosen on the form", async () => {
    const user = uniqueUser();
    const res = await request(app)
      .post("/api/auth/register")
      .send({ ...user, baseLanguage: "es" });
    expect(res.status).toBe(202);

    const token = await linkTokenFor(user.email);
    const confirmed = await request(app).post("/api/auth/verify-email").send({ token });

    expect(confirmed.status).toBe(200);
    expect(confirmed.body.user.base_language).toBe("es");
  });

  it("refuses a language that isn't English or Spanish", async () => {
    const res = await request(app)
      .post("/api/auth/register")
      .send({ ...uniqueUser(), baseLanguage: "de" });

    expect(res.status).toBe(400);
  });
});

describe("titles and deck names", () => {
  const decks = async (user, language) =>
    (await get(user, `/api/categories?language=${language}`)).body.map((deck) => deck.name);

  it("are in Spanish everywhere for a learner who speaks Spanish", async () => {
    const user = await createTestUser();
    await setBase(user, "es");
    await pool.query(
      `INSERT INTO flashcard_sessions (user_id, category_id, language, correct, total, deck)
       VALUES (?, ?, 'fr', 1, 2, 'category')`,
      [user.id, ANIMALS],
    );

    expect(await decks(user, "fr")).toEqual([
      "Saludos",
      "Comida",
      "Animales",
      "Ropa",
      "Familia",
      "Colores",
      "Números",
      "Cuerpo",
      "Casa",
      "Transporte",
    ]);
    const deck = await get(user, `/api/categories/${ANIMALS}/deck?language=fr`);
    expect(deck.body.category).toEqual({ id: ANIMALS, name: "Animales", icon: "paw" });

    const overview = (await get(user, "/api/stats/overview?language=fr")).body;
    expect(overview.recentSessions[0]).toMatchObject({ category: "Animales", deck: "category" });
    expect(overview.levels[0].title).toBe("Principiante");
    expect(overview.nextLesson).toMatchObject({ title: "¡Hola!", unitTitle: "Primeras palabras" });

    const lesson = await startLesson(user, "a1-u1-l1", { language: "fr" });
    expect(lesson.body).toMatchObject({ title: "¡Hola!", unitTitle: "Primeras palabras" });
    const iris = await get(user, "/api/iris?language=fr&lesson=a1-u1-l1");
    expect(iris.body.lesson.title).toBe("¡Hola!");
  });

  it("are in English while learning Spanish, like the meanings", async () => {
    const user = await createTestUser();
    await setBase(user, "es");
    expect((await decks(user, "es")).slice(0, 2)).toEqual(["Greetings", "Food"]);
    expect((await decks(user, "en")).slice(0, 2)).toEqual(["Saludos", "Comida"]);
  });
});
