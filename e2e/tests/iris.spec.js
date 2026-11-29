import { test, expect } from "../fixtures.js";

test("Iris takes the translator's place in the menu and says it's coming soon", async ({
  page,
  user,
}) => {
  await page.goto("/");
  await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Iris" }).click();

  await expect(page).toHaveURL(/\/iris$/);
  await expect(page.getByRole("heading", { name: "Meet Iris" })).toBeVisible();
  await expect(page.getByText("Coming soon")).toBeVisible();
  await expect(page.getByText(/will be here soon to help you learn/)).toBeVisible();

  await page.getByRole("link", { name: "Practice flashcards" }).click();
  await expect(page).toHaveURL(/\/flashcards$/);
});

test("an old link to the translator opens Iris", async ({ page, user }) => {
  await page.goto("/translator");

  await expect(page).toHaveURL(/\/iris$/);
  await expect(page.getByRole("heading", { name: "Meet Iris" })).toBeVisible();
});

test("on a computer, Iris is in the middle of the sidebar and marked as coming soon", async ({
  page,
  user,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/");
  const links = page.getByRole("navigation", { name: "Main" }).getByRole("link");

  await expect(links).toHaveText(["Dashboard", "Learn", "Iris", "Flashcards", "Favorites"]);
  const iris = links.nth(2);
  await expect(iris).toHaveClass(/nav-item-featured/);
  const soon = await iris.evaluate((el) => getComputedStyle(el, "::after").content);
  expect(soon).toBe('"Soon"');
});
