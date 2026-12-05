import { test, expect } from "../fixtures.js";
import { playLesson } from "./helpers/lesson.js";

// A lesson played straight through takes seconds, so it earns Speed Run
// (under 90 seconds with 80% or more). Night Owl may come with it, depending
// on the hour, so the tests only look for Speed Run.

test("a fast lesson earns Speed Run: a toast on the results, then the badge everywhere", async ({
  page,
  user,
}) => {
  await page.goto("/learn/a1-u1-l1");
  await playLesson(page, "a1-u1-l1");

  const toast = page.getByRole("status").filter({ hasText: "You earned" });
  await expect(toast).toContainText("You earned: Speed Run!");
  await expect(toast).toContainText("Finish a lesson in under 90 seconds with 80% or more.");

  await toast.getByRole("link", { name: "See your badges" }).click();
  await expect(page).toHaveURL(/\/badges$/);
  const speedRun = page.getByRole("listitem").filter({ hasText: "Speed Run" });
  await expect(speedRun).toContainText(/Earned \w{3} \d{1,2}, \d{4}/);
  await expect(page.getByRole("listitem").filter({ hasText: "On Fire" })).toContainText(
    "Not earned yet",
  );

  await page.goto("/");
  const shelf = page.getByRole("region", { name: /Badges/ });
  await expect(shelf).toContainText("Speed Run");
  await shelf.getByRole("link", { name: "See all" }).click();
  await expect(page.getByRole("heading", { name: "Badges", level: 1 })).toBeVisible();
});

test("the toast closes with its button", async ({ page, user }) => {
  await page.goto("/learn/a1-u1-l1");
  await playLesson(page, "a1-u1-l1");

  const toast = page.getByRole("status").filter({ hasText: "You earned" });
  await expect(toast).toBeVisible();
  await toast.getByRole("button", { name: "Close" }).click();
  await expect(page.getByText("You earned: Speed Run!")).toHaveCount(0);
  // The results stay.
  await expect(page.getByRole("heading", { name: "Lesson complete!" })).toBeVisible();
});

test("a badge earned before shows on the dashboard and the account page", async ({
  page,
  user,
  dbPool,
}) => {
  await dbPool.query("INSERT INTO user_badges (user_id, badge) VALUES (?, 'explorer')", [user.id]);

  await page.goto("/");
  await expect(page.getByRole("region", { name: /Badges/ })).toContainText("Explorer");
  await page.goto("/account");
  await expect(page.getByRole("region", { name: /Badges/ })).toContainText("1 of 6");
});
