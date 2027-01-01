import { test, expect } from "../fixtures.js";
import { playLesson } from "./helpers/lesson.js";

// "Introductions": every word but one has synonyms, and a lesson types two
// different words, so at least one answer below is always a synonym.
const LESSON = "a1-u1-l2";
const SYNONYMS = {
  "me llamo…": "mi nombre es",
  "mucho gusto": "encantado",
  "¿cómo estás?": "que tal",
  "estoy bien": "bien",
  "lo siento": "perdon",
};

test("a typed synonym is right, shows the lesson's word and scores 100", async ({
  page,
  user,
  dbPool,
}) => {
  await dbPool.query(
    "INSERT INTO lesson_progress (user_id, language, lesson_id, best_score, stars) VALUES (?, 'es', 'a1-u1-l1', 100, 3)",
    [user.id],
  );
  await page.goto(`/learn/${LESSON}`);
  const typed = await playLesson(page, LESSON, "es", { typeInstead: SYNONYMS });
  expect(typed).toBeGreaterThan(0);

  // The server graded the same answers the browser called right.
  const [[row]] = await dbPool.query(
    "SELECT best_score FROM lesson_progress WHERE user_id = ? AND lesson_id = ?",
    [user.id, LESSON],
  );
  expect(row.best_score).toBe(100);
});
