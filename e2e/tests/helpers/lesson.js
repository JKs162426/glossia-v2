import { expect } from "@playwright/test";

const escape = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Plays the lesson open in `page`, answering every exercise right the way a
// learner would: reading the prompt, then clicking or typing. The answers
// come from the lesson's own words (GET /api/learn/lessons/:id).
// `typeInstead` maps a word to a synonym to type in its place; returns how
// many were typed.
export async function playLesson(page, lessonId, language = "es", { typeInstead = {} } = {}) {
  let synonymsTyped = 0;
  // Keeps the last word the lesson says, to write it in a dictation.
  await page.evaluate(() => {
    window.speechSynthesis.speak = (utterance) => {
      window.__lastSaid = utterance.text;
    };
  });
  const res = await page.request.get(`/api/learn/lessons/${lessonId}?language=${language}`);
  expect(res.ok()).toBe(true);
  const { cards } = await res.json();
  // The screen capitalizes every word ("El hombre"), the API doesn't
  // ("el hombre"): look words up ignoring case.
  const key = (text) => text.toLowerCase();
  const meaningOf = new Map(cards.map((c) => [key(c.term), c.meaning]));
  const termFor = new Map(cards.map((c) => [key(c.meaning), c.term]));

  const prompt = page.locator(".lesson-prompt");
  const results = page.getByRole("heading", { name: /complete!|passed!/ });

  for (;;) {
    // The next exercise, or the results once the last one is saved.
    await expect(prompt.or(results)).toBeVisible();
    if (await results.isVisible()) return synonymsTyped;

    const question = await prompt.innerText();
    let synonymOf;
    if (question === "Match the pairs") {
      const left = page.locator(".match-col").first().getByRole("button");
      const right = page.locator(".match-col").nth(1);
      for (const term of (await left.allInnerTexts()).map((t) => t.trim())) {
        await left.filter({ hasText: new RegExp(`^${escape(term)}$`) }).click();
        await right
          .getByRole("button", { name: new RegExp(`^${escape(meaningOf.get(key(term)))}$`, "i") })
          .click();
      }
    } else if (question === "Write what you hear") {
      await page.evaluate(() => delete window.__lastSaid);
      await page.getByRole("button", { name: "Listen" }).click();
      await page.waitForFunction(() => window.__lastSaid);
      await page.getByRole("textbox").fill(await page.evaluate(() => window.__lastSaid));
      await page.getByRole("button", { name: "Check", exact: true }).click();
    } else {
      const shown = (await page.locator(".prompt-text").innerText()).replace(/[“”]/g, "");
      if (question.startsWith("Write this")) {
        const term = termFor.get(key(shown));
        if (Object.hasOwn(typeInstead, term)) synonymOf = term;
        await page.getByRole("textbox").fill(typeInstead[term] ?? term);
      } else {
        const answer =
          question === "What does this mean?" ? meaningOf.get(key(shown)) : termFor.get(key(shown));
        // Options read "1 hola": the key number, then the word.
        await page
          .locator(".options")
          .getByRole("button", { name: new RegExp(`^\\d ${escape(answer)}$`, "i") })
          .click();
      }
      await page.getByRole("button", { name: "Check", exact: true }).click();
    }

    await expect(page.getByText("Correct!", { exact: true })).toBeVisible();
    if (synonymOf) {
      synonymsTyped += 1;
      await expect(page.locator(".feedback-text")).toContainText(synonymOf, { ignoreCase: true });
    }
    await page.getByRole("button", { name: "Continue" }).click();
  }
}
