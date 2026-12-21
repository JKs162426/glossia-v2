import { test, expect } from "../fixtures.js";
import { playLesson } from "./helpers/lesson.js";

// The e2e server has no Gemini key, so Iris says she isn't available yet.
// To test the chat, the page is told she is, and her answers are written
// here; everything else (the lesson context, favorites) is the real API.
async function fakeGemini(page, answer) {
  const sent = [];
  await page.route("**/api/iris?*", async (route) => {
    const response = await route.fetch();
    await route.fulfill({ response, json: { ...(await response.json()), available: true } });
  });
  await page.route("**/api/iris/messages", async (route) => {
    const body = route.request().postDataJSON();
    sent.push(body);
    await route.fulfill({
      status: 201,
      json: { message: { id: sent.length, role: "model", ...answer(body) }, remaining: 29 },
    });
  });
  return sent;
}

test("Iris takes the translator's place in the menu and says when she isn't available", async ({
  page,
  user,
}) => {
  await page.goto("/");
  await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Iris" }).click();

  await expect(page).toHaveURL(/\/iris$/);
  await expect(page.getByRole("heading", { name: "Meet Iris" })).toBeVisible();
  await expect(page.getByText("Coming soon")).toBeVisible();
  await expect(page.getByText(/isn't available yet/)).toBeVisible();

  await page.getByRole("link", { name: "Practice flashcards" }).click();
  await expect(page).toHaveURL(/\/flashcards$/);
});

test("an old link to the translator opens Iris", async ({ page, user }) => {
  await page.goto("/translator");

  await expect(page).toHaveURL(/\/iris$/);
  await expect(page.getByRole("heading", { name: "Meet Iris" })).toBeVisible();
});

test("on a computer, Iris is in the middle of the sidebar, without the 'Soon' tag", async ({
  page,
  user,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/");
  const links = page.getByRole("navigation", { name: "Main" }).getByRole("link");

  await expect(links).toHaveText(["Dashboard", "Learn", "Iris", "Flashcards", "Favorites"]);
  const iris = links.nth(2);
  await expect(iris).toHaveClass(/nav-item-featured/);
  const tag = await iris.evaluate((el) => getComputedStyle(el, "::after").content);
  expect(tag).toBe("none");
});

test("after a lesson, Iris talks about its words and saves one to the favorites", async ({
  page,
  user,
}) => {
  const sent = await fakeGemini(page, () => ({
    text: "Gracias means thank you. Example: ¡Gracias, Ana! = Thank you, Ana!",
    word: { term: "gracias", meaning: "thank you" },
  }));

  await page.goto("/learn/a1-u1-l1");
  await playLesson(page, "a1-u1-l1");
  await page.getByRole("link", { name: "Ask Iris about these words" }).click();

  await expect(page).toHaveURL(/\/iris\?lesson=a1-u1-l1$/);
  await expect(page.getByRole("heading", { name: "Iris" })).toBeVisible();
  await expect(page.getByText("Talking about your lesson “Hello!”")).toBeVisible();

  await page.getByRole("button", { name: "How do I use “hola” in a real conversation?" }).click();
  const log = page.getByRole("log", { name: "Conversation with Iris" });
  await expect(log.getByText("How do I use “hola” in a real conversation?")).toBeVisible();
  await expect(log.getByText(/Gracias means thank you/)).toBeVisible();
  expect(sent).toEqual([
    { language: "es", text: "How do I use “hola” in a real conversation?", lessonId: "a1-u1-l1" },
  ]);

  await page.getByRole("button", { name: "Save “Gracias”" }).click();
  await page.getByRole("link", { name: "Saved" }).click();
  await expect(page).toHaveURL(/\/favorites$/);
  // Saved as Iris wrote it, shown with a capital like every word.
  await expect(page.getByText("Gracias", { exact: true })).toBeVisible();
});

test("on a phone, the chat fits the screen", async ({ page, user }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await fakeGemini(page, () => ({
    text: "Une très longue réponse ".repeat(12),
    word: { term: "s'il vous plaît", meaning: "please" },
  }));
  await page.goto("/iris");

  await page.getByRole("textbox", { name: "Message to Iris" }).fill("How do I say please?");
  await page.getByRole("button", { name: "Send" }).click();
  await expect(page.getByRole("button", { name: "Save “s'il vous plaît”" })).toBeVisible();

  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBe(0);
  const panel = await page.locator(".iris-panel").boundingBox();
  expect(panel.width).toBeGreaterThan(340);
});
