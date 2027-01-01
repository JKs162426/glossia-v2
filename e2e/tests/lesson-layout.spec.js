import { test, expect } from "../fixtures.js";

// Puts the first exercise of `type` at the start of the lesson, to look at
// it without playing the ones before. Only for layout: the lesson isn't
// finished, so the server never grades this order.
const startWith = (page, type, matches = () => true) =>
  page.route("**/learn/lessons/*/attempts", async (route) => {
    const response = await route.fetch();
    const body = await response.json();
    const first = body.exercises.find((e) => e.type === type && matches(e));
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

test.describe("writing with the phone keyboard open", () => {
  // About what an iPhone leaves visible above its keyboard.
  test.use({ viewport: { width: 390, height: 430 } });

  for (const [name, dictation] of [
    ["a word", false],
    ["a dictation", true],
  ]) {
    test(`${name} fits with its box, and Enter is enough`, async ({ page, user }) => {
      await page.addInitScript(() => {
        window.speechSynthesis.getVoices = () => [{ lang: "es-ES", name: "es", default: true }];
        window.speechSynthesis.speak = (utterance) => {
          window.__lastSaid = utterance.text;
        };
      });
      await startWith(page, "type", (e) => Boolean(e.dictation) === dictation);
      await page.goto("/learn/a1-u1-l1");

      const input = page.getByRole("textbox");
      await expect(input).toBeFocused();
      await expect(page.locator(".prompt-card")).toBeInViewport({ ratio: 1 });
      await expect(input).toBeInViewport({ ratio: 1 });
      // In view isn't enough: the bar with "Check" could be on top of it.
      const covered = await input.evaluate((el) => {
        const { x, width, bottom } = el.getBoundingClientRect();
        return document.elementFromPoint(x + width / 2, bottom - 2) !== el;
      });
      expect(covered, "the box is covered").toBe(false);
      // iOS zooms the page into boxes with smaller text, and autocorrect
      // would change words of another language.
      expect(
        await input.evaluate((el) => parseFloat(getComputedStyle(el).fontSize)),
      ).toBeGreaterThanOrEqual(16);
      await expect(input).toHaveAttribute("autocorrect", "off");

      await input.fill("zzz");
      await input.press("Enter");
      await expect(page.locator(".feedback-text")).toContainText("Answer");
      await expect(page.getByRole("button", { name: "Continue" })).toBeInViewport({ ratio: 1 });
      if (dictation) expect(await page.evaluate(() => window.__lastSaid)).toBeTruthy();
    });
  }
});
