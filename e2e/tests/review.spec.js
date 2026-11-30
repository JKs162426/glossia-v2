import { test, expect } from "../fixtures.js";

// Two Spanish cards that came due two days ago (in any time zone that's
// before the learner's today), as if practiced earlier and missed.
const seedDueCards = (pool, user) =>
  pool.query(
    `INSERT INTO flashcard_progress
       (user_id, word, language, incorrect_count, interval_days, next_review_date)
     VALUES (?, 'Perro', 'es', 1, 1, UTC_DATE() - INTERVAL 2 DAY),
            (?, 'Pan', 'es', 1, 1, UTC_DATE() - INTERVAL 2 DAY)`,
    [user.id, user.id],
  );

test("reviews the cards due today from the dashboard", async ({ page, user, dbPool }) => {
  await seedDueCards(dbPool, user);
  const card = page.getByRole("button", { name: /Press space to reveal|^Answer:/ });

  await test.step("the dashboard says how many words are due", async () => {
    await page.goto("/");
    await expect(page.getByText("You have 2 words to review today.")).toBeVisible();
    await page.getByRole("link", { name: "Review now" }).click();
  });

  await test.step("the review deck has the due cards, most overdue first", async () => {
    await expect(page.getByRole("heading", { name: "Due for review" })).toBeVisible();
    await expect(page.locator(".deck-position")).toHaveText("1 / 2");

    await page.keyboard.press("Space");
    await expect(card).toHaveAttribute("aria-label", /^Answer: /);
    await page.keyboard.press("ArrowDown"); // Hard
    await expect(page.locator(".deck-position")).toHaveText("2 / 2");
    await page.keyboard.press("Space");
    await expect(card).toHaveAttribute("aria-label", /^Answer: /);
    await page.keyboard.press("ArrowRight"); // Got it

    await expect(page.getByRole("heading", { name: "Session complete!" })).toBeVisible();
    await expect(page.getByText("+2 XP")).toBeVisible();
  });

  await test.step("both cards are off today's list and the session shows as a review", async () => {
    await page.getByRole("link", { name: "Dashboard" }).click();
    await expect(page.getByText(/Nothing to review today/)).toBeVisible();
    await expect(page.locator(".activity-list li", { hasText: "Review" })).toHaveCount(1);

    await page.goto("/flashcards");
    await expect(page.getByRole("link", { name: /Due for review/ })).toHaveCount(0);
    await expect(page.getByText("Nothing due today")).toBeVisible();
  });
});

test("a topic deck starts with the cards due, then the new ones", async ({ page, user, dbPool }) => {
  await seedDueCards(dbPool, user);

  await page.goto("/flashcards");
  await expect(page.getByRole("link", { name: /Due for review 2 cards/ })).toBeVisible();
  await page.getByRole("link", { name: /Animals/ }).click();

  const due = page.getByRole("button", { name: /^Due for review/ });
  await expect(due).toHaveAttribute("aria-pressed", "true");
  await expect(due).toContainText("1");
  await expect(page.locator(".deck-position")).toHaveText("1 / 1");
  await expect(page.getByRole("button", { name: "Perro. Press space to reveal" })).toBeVisible();

  await page.getByRole("button", { name: /^Learn new/ }).click();
  await expect(page.locator(".deck-position")).toHaveText(/^1 \/ \d+$/);
  await expect(page.getByRole("button", { name: "Gato. Press space to reveal" })).toBeVisible();
});
