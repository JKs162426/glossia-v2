import { test, expect } from "../fixtures.js";

// Puts the first exercise of `type` at the start of the lesson, to look at
// it without playing the ones before. Only for layout: the lesson isn't
// finished, so the server never grades this order.
const startWith = (page, type) =>
  page.route("**/learn/lessons/*/attempts", async (route) => {
    const response = await route.fetch();
    const body = await response.json();
    const first = body.exercises.find((e) => e.type === type);
    body.exercises = [first, ...body.exercises.filter((e) => e !== first)];
    await route.fulfill({ response, json: body });
  });

const box = async (locator) => {
  const { x, y, width, height } = await locator.boundingBox();
  return { x: Math.round(x), y: Math.round(y), width: Math.round(width), height: Math.round(height) };
};

test.use({ viewport: { width: 390, height: 844 } });

test("in a match, each word and the meaning beside it are the same size", async ({ page, user, dbPool }) => {
  // Chinese words carry their pinyin, so they're taller than the meanings.
  await dbPool.query("UPDATE users SET target_language = 'zh' WHERE id = ?", [user.id]);
  await startWith(page, "match");
  await page.goto("/learn/a1-u1-l1");

  const words = page.locator(".match-col").first().getByRole("button");
  const meanings = page.locator(".match-col").nth(1).getByRole("button");
  await expect(words).toHaveCount(5);
  for (let i = 0; i < 5; i++) {
    const [word, meaning] = [await box(words.nth(i)), await box(meanings.nth(i))];
    expect(meaning.y, `row ${i + 1}`).toBe(word.y);
    expect(meaning.width, `row ${i + 1}`).toBe(word.width);
    expect(meaning.height, `row ${i + 1}`).toBe(word.height);
  }
});

test("the big listen button is in the middle of its card", async ({ page, user, dbPool }) => {
  // Listening exercises are for languages that aren't typed, like Russian.
  await dbPool.query("UPDATE users SET target_language = 'ru' WHERE id = ?", [user.id]);
  await page.addInitScript(() => {
    window.speechSynthesis.speak = () => {};
  });
  await startWith(page, "listen");
  await page.goto("/learn/a1-u1-l1");

  const card = await box(page.locator(".listen-card"));
  const button = await box(page.getByRole("button", { name: "Listen" }));
  const offCenter = button.x + button.width / 2 - (card.x + card.width / 2);
  expect(Math.abs(offCenter)).toBeLessThanOrEqual(1);
});
