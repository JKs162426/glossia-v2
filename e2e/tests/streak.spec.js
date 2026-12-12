import { test, expect } from "../fixtures.js";
import { playLesson } from "./helpers/lesson.js";

// The big blue flame on a results screen shows only when that lesson or
// flashcard session is the day's first activity, the moment the streak grows.
// The browser is on UTC so "yesterday" below is the learner's yesterday.
test.use({ timezoneId: "UTC" });

const celebration = (page) => page.locator(".streak-celebration");

test("the day's first lesson shows the streak, the next one doesn't", async ({ page, user }) => {
  await page.goto("/learn/a1-u1-l1");
  await playLesson(page, "a1-u1-l1");
  await expect(celebration(page)).toContainText("1 day streak");
  await expect(celebration(page).locator("svg.streak-flame")).toBeVisible();

  await page.getByRole("button", { name: "Next lesson" }).click();
  // The first lesson's results stay up until the next one loads; playLesson
  // would take them for the end of the second.
  await expect(page.locator(".lesson-prompt")).toBeVisible();
  await playLesson(page, "a1-u1-l2");
  await expect(page.getByRole("heading", { name: "Lesson complete!" })).toBeVisible();
  await expect(celebration(page)).toHaveCount(0);
});

test("a flashcard session that keeps yesterday's streak going shows it", async ({ page, user, dbPool }) => {
  const yesterday = new Date(Date.now() - 86_400_000).toISOString().slice(0, 10);
  await dbPool.query("INSERT INTO activity_days (user_id, day, xp) VALUES (?, ?, 10)", [user.id, yesterday]);

  await page.goto("/flashcards");
  await page.getByRole("link", { name: /Greetings/ }).click();
  const position = page.locator(".deck-position");
  await expect(position).toHaveText(/^1 \/ \d+$/);
  const total = Number((await position.innerText()).split("/")[1]);
  const card = page.getByRole("button", { name: /Press space to reveal|^Answer:/ });
  for (let i = 1; i <= total; i++) {
    await expect(position).toHaveText(`${i} / ${total}`);
    await page.keyboard.press("Space");
    await expect(card).toHaveAttribute("aria-label", /^Answer: /);
    await page.keyboard.press("ArrowRight");
  }

  await expect(page.getByRole("heading", { name: "Session complete!" })).toBeVisible();
  await expect(celebration(page)).toContainText("2 day streak!");
});
