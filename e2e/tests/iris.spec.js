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
