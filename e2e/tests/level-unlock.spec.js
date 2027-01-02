import { test, expect } from "../fixtures.js";
import { playLesson } from "./helpers/lesson.js";

const FIRST_A2 = "a2-u1-l1";

// Every A1 lesson and checkpoint finished, except the last checkpoint.
// Returns that checkpoint.
async function finishA1ButTheLastCheckpoint(page, dbPool, user) {
  const res = await page.request.get("/api/learn/path?language=es");
  expect(res.ok()).toBe(true);
  const { levels } = await res.json();
  const nodes = levels.find((l) => l.id === "A1").units.flatMap((unit) => unit.nodes);
  const last = nodes.pop();
  await dbPool.query(
    "INSERT INTO lesson_progress (user_id, language, lesson_id, best_score, stars) VALUES ?",
    [nodes.map((node) => [user.id, "es", node.id, 100, 3])],
  );
  return { last, total: nodes.length + 1 };
}

test.describe("before finishing A1", () => {
  test.use({ expectedFailures: [`POST 403 /api/learn/lessons/${FIRST_A2}/attempts`] });

  test("A2 shows its words but its lessons can't be opened, not even by address", async ({
    page,
    user,
  }) => {
    await page.goto("/learn");
    await page.getByRole("tab", { name: /^Locked A2/ }).click();
    const panel = page.getByRole("tabpanel", { name: /A2/ });
    await expect(panel).toContainText("to unlock A2");
    await expect(panel.getByRole("list", { name: /^Words in / }).first()).toBeVisible();
    await expect(panel.getByRole("link")).toHaveCount(0);

    await page.goto(`/learn/${FIRST_A2}`);
    await expect(page.getByText("Finish the previous lessons to unlock this one")).toBeVisible();
    await expect(page.locator(".lesson-prompt")).toHaveCount(0);
  });
});

test("passing the last A1 checkpoint opens A2, and its first lesson can be played", async ({
  page,
  user,
  dbPool,
}) => {
  const { last, total } = await finishA1ButTheLastCheckpoint(page, dbPool, user);

  await test.step("A2 is still locked with one checkpoint left", async () => {
    await page.goto("/learn");
    await expect(
      page.getByRole("tab", { name: `A1 ${total - 1} of ${total} lessons done` }),
    ).toHaveAttribute("aria-selected", "true");
    await expect(page.getByRole("tab", { name: /^Locked A2/ })).toBeVisible();
  });

  await test.step("pass the checkpoint", async () => {
    await page.getByRole("link", { name: `${last.title} — start` }).click();
    await expect(page).toHaveURL(new RegExp(`/learn/${last.id}$`));
    await playLesson(page, last.id);
    await expect(page.getByRole("heading", { name: "Checkpoint passed!" })).toBeVisible();
  });

  await test.step("the path opens on A2, unlocked", async () => {
    await page.getByRole("link", { name: "Back to path" }).click();
    const a2 = page.getByRole("tab", { name: /^A2 0 of \d+ lessons done$/ });
    await expect(a2).toHaveAttribute("aria-selected", "true");
    await expect(
      page.getByRole("tab", { name: `A1 ${total} of ${total} lessons done` }),
    ).toBeVisible();
  });

  await test.step("play A2's first lesson", async () => {
    const start = page
      .getByRole("tabpanel", { name: /A2/ })
      .getByRole("link", { name: / — start$/ });
    await expect(start).toHaveCount(1);
    await start.click();
    await expect(page).toHaveURL(new RegExp(`/learn/${FIRST_A2}$`));
    await playLesson(page, FIRST_A2);
    await page.getByRole("link", { name: "Back to path" }).click();
    await expect(page.getByRole("tab", { name: /^A2 1 of \d+ lessons done$/ })).toHaveAttribute(
      "aria-selected",
      "true",
    );
  });
});

test("lessons added to A1 later don't lock A2, and can be played", async ({
  page,
  user,
  dbPool,
}) => {
  // Finished A1 when each unit had 2 lessons and its checkpoint.
  const res = await page.request.get("/api/learn/path?language=es");
  const { levels } = await res.json();
  const ids = levels[0].units.flatMap((unit) => unit.nodes).map((node) => node.id);
  const old = ids.filter((id) => /-(l[12]|test)$/.test(id));
  await dbPool.query(
    "INSERT INTO lesson_progress (user_id, language, lesson_id, best_score, stars) VALUES ?",
    [old.map((id) => [user.id, "es", id, 100, 3])],
  );

  await page.goto("/learn");
  await expect(page.getByRole("tab", { name: /^A2 0 of/ })).toHaveAttribute(
    "aria-selected",
    "true",
  );
  const a1 = page.getByRole("tab", { name: `A1 ${old.length} of ${ids.length} lessons done` });
  await a1.click();
  await page.locator('a[data-node-id="a1-u1-l3"]').click();
  await playLesson(page, "a1-u1-l3");
  await page.getByRole("link", { name: "Back to path" }).click();
  // Back on A1, where the learner was, though the next lesson is in A2.
  await expect(
    page.getByRole("tab", { name: `A1 ${old.length + 1} of ${ids.length} lessons done` }),
  ).toHaveAttribute("aria-selected", "true");
  await expect(page.locator('a[data-node-id="a1-u1-l4"]')).toBeVisible();
});
