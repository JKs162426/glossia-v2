import { test, expect } from "../fixtures.js";

// Every language has its content today, so these tests make the browser see
// Japanese as "Coming soon". The server refuses it on its own as well
// (server/tests/integration/comingSoon.test.js).
const CODES = ["en", "es", "fr", "de", "it", "pt", "ru", "zh", "ja"];
async function japaneseComingSoon(page) {
  await page.route("**/api/learn/languages", (route) =>
    route.fulfill({
      json: { languages: CODES.map((code) => ({ code, available: code !== "ja" })) },
    }),
  );
  await page.route("**/api/learn/path?language=ja", async (route) => {
    const response = await route.fetch();
    route.fulfill({ response, json: { ...(await response.json()), available: false } });
  });
}

const trigger = (page) => page.getByRole("button", { name: /change the language you're learning/ });

test("the sidebar's selector shows a language coming soon, and it can't be picked", async ({
  page,
  user,
}) => {
  await japaneseComingSoon(page);
  await page.goto("/learn");
  await trigger(page).click();

  const japanese = page.getByRole("option", { name: "Japanese Coming soon" });
  await expect(japanese).toHaveAttribute("aria-disabled", "true");
  // Playwright won't click an aria-disabled option on its own: force it, as a
  // learner's click would.
  await japanese.click({ force: true });
  // Nothing changed, and the list stays open for another pick.
  await expect(page.getByRole("listbox", { name: "Language to learn" })).toBeVisible();
  await expect(trigger(page)).toHaveAccessibleName(/^Es Spanish/);

  await page.getByRole("option", { name: "German" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Learn German De");
});

test.describe("on a 390 px phone", () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

  test("the top bar's selector shows it too, inside the screen", async ({ page, user }) => {
    await japaneseComingSoon(page);
    await page.goto("/learn");
    await trigger(page).tap();

    const japanese = page.getByRole("option", { name: "Japanese Coming soon" });
    await expect(japanese).toBeVisible();
    const box = await japanese.boundingBox();
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(390);
  });
});

test("a learner already in that language keeps their progress, and can move on", async ({
  page,
  user,
  dbPool,
}) => {
  await dbPool.query("UPDATE users SET target_language = 'ja' WHERE id = ?", [user.id]);
  await dbPool.query(
    "INSERT INTO lesson_progress (user_id, language, lesson_id, best_score, stars) VALUES (?, 'ja', 'a1-u1-l1', 90, 2)",
    [user.id],
  );
  await japaneseComingSoon(page);
  await page.goto("/learn");

  await expect(
    page.getByText("Japanese lessons are coming soon. Your progress is saved", { exact: false }),
  ).toBeVisible();
  await expect(page.getByRole("tab", { name: "A1 1 of 42 lessons done" })).toBeVisible();

  await trigger(page).click();
  await expect(page.getByRole("option", { name: "Japanese Coming soon" })).toHaveAttribute(
    "aria-selected",
    "true",
  );
  await page.getByRole("option", { name: "French" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Learn French Fr");
  await expect(page.getByText(/lessons are coming soon/)).toHaveCount(0);
});
