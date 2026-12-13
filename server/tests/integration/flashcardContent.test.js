import { describe, it, expect } from "vitest";
import pool from "../../src/config/db.js";
import { LANGUAGE_CODES } from "../../src/config/languages.js";
import { SPANISH_MEANING } from "../../src/models/categoryModel.js";

// The A1 decks seeded by migrations 000, 002 and 007.

// For English the reference side (`word`) is Spanish, so the English text is
// in `translation`; for every other language it's in `word`.
const ENGLISH_SIDE = "CASE WHEN language = 'en' THEN translation ELSE word END";

const deckSizes = async () => {
  const [rows] = await pool.query(
    `SELECT c.name, w.language, COUNT(*) AS cards,
            SUM(${ENGLISH_SIDE} REGEXP '[.?!]$') AS sentences
     FROM category_words w JOIN categories c ON c.id = w.category_id
     GROUP BY c.id, w.language`,
  );
  return rows.map((r) => ({ ...r, cards: Number(r.cards), sentences: Number(r.sentences) }));
};

describe("A1 flashcard content", () => {
  it("has at least 200 cards in every language", async () => {
    const [rows] = await pool.query(
      "SELECT language, COUNT(*) AS cards FROM category_words GROUP BY language",
    );
    const counts = Object.fromEntries(rows.map((r) => [r.language, Number(r.cards)]));
    for (const language of LANGUAGE_CODES) {
      expect(counts[language], language).toBeGreaterThanOrEqual(200);
    }
  });

  it("has every deck in every language, with the same cards and at least 10 sentences", async () => {
    const [categories] = await pool.query("SELECT name FROM categories");
    const sizes = await deckSizes();

    expect(sizes).toHaveLength(categories.length * LANGUAGE_CODES.length);
    for (const { name } of categories) {
      const deck = sizes.filter((s) => s.name === name);
      expect(new Set(deck.map((s) => s.cards)).size, `${name} card counts`).toBe(1);
      for (const { language, sentences } of deck) {
        expect(sentences, `${name} (${language})`).toBeGreaterThanOrEqual(10);
      }
    }
  });

  it("refuses a term that's already in the language, even with other accents or case", async () => {
    // "Perro" is in the Animals deck in Spanish.
    await expect(
      pool.query(
        "INSERT INTO category_words (category_id, language, word, translation) VALUES (5, 'es', 'Doggy', 'PÉRRO')",
      ),
    ).rejects.toMatchObject({ code: "ER_DUP_ENTRY" });
  });

  it("refuses a second card with the same meaning in a language", async () => {
    await expect(
      pool.query(
        "INSERT INTO category_words (category_id, language, word, translation) VALUES (5, 'es', 'dog', 'Can')",
      ),
    ).rejects.toMatchObject({ code: "ER_DUP_ENTRY" });
  });
});

describe("Spanish meanings for Spanish speakers", () => {
  // A Spanish speaker's meaning of a card is the Spanish deck's card with the
  // same English reference (categoryModel.js). Every card must have one.
  it("finds one for every card in every language but English and Spanish", async () => {
    const [rows] = await pool.query(
      `SELECT w.language, w.translation AS term FROM category_words w
       ${SPANISH_MEANING}
       WHERE w.language NOT IN ('en', 'es') AND es.id IS NULL`,
      [true],
    );
    expect(rows).toEqual([]);
  });
});
