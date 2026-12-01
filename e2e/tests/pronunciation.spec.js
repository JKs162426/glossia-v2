import { test, expect } from "../fixtures.js";

// Records what the app says instead of playing it. With `without`, the
// browser also lists no voice in that language, like a device that has none.
const fakeSpeech = (page, { without } = {}) =>
  page.addInitScript((missing) => {
    window.__said = [];
    const synth = window.speechSynthesis;
    const voices = synth.getVoices.bind(synth);
    synth.getVoices = () => voices().filter((v) => !missing || !v.lang.startsWith(missing));
    synth.speak = (utterance) => window.__said.push({ text: utterance.text, lang: utterance.lang });
  }, without);

const said = (page) => page.evaluate(() => window.__said);

test("a flashcard says its word when it turns over, unless auto-play is off", async ({ page, user }) => {
  await fakeSpeech(page);
  const card = page.getByRole("button", { name: /Press space to reveal|^Answer:/ });

  await page.goto("/flashcards");
  await page.getByRole("link", { name: /Greetings/ }).click();
  const word = (await card.getAttribute("aria-label")).replace(/\. Press space to reveal$/, "");

  await page.keyboard.press("Space");
  await expect.poll(() => said(page)).toEqual([{ text: word, lang: "es-ES" }]);

  await test.step("turned off, the next card stays quiet", async () => {
    await page.keyboard.press("ArrowRight");
    await page.getByRole("button", { name: "Say each word when its card turns over" }).click();
    await page.keyboard.press("Space");
    await expect(card).toHaveAttribute("aria-label", /^Answer: /);
    expect(await said(page)).toHaveLength(1);
  });
});

test("without a Russian voice, Russian lessons have no listening exercises and the button says why", async ({
  page,
  user,
  dbPool,
}) => {
  await dbPool.query("UPDATE users SET target_language = 'ru' WHERE id = ?", [user.id]);
  await fakeSpeech(page, { without: "ru" });

  await test.step("the lesson asks for no listening exercises", async () => {
    const attempt = page.waitForResponse((r) => r.url().endsWith("/learn/lessons/a1-u1-l1/attempts"));
    await page.goto("/learn/a1-u1-l1");
    const response = await attempt;
    expect(response.request().postDataJSON()).toMatchObject({ language: "ru", canSpeak: false });
    const { exercises } = await response.json();
    expect(exercises.map((e) => e.type)).not.toContain("listen");
  });

  await test.step("the listen button says there's no voice instead of staying silent", async () => {
    const button = page.getByRole("button", { name: "No Russian voice on this device" });
    await button.click();
    await expect(page.locator(".speak-note")).toHaveText("No Russian voice on this device");
    expect(await said(page)).toEqual([]);
  });
});
