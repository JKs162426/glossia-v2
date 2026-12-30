import { test, expect } from "../fixtures.js";

// The --focus-ring of client/src/index.css, as the browser computes it.
const RING = /0px 0px 0px 3px/;

// Goes through the page with the Tab key, once around, and checks that each
// stop shows the focus ring. axe can't tell: it doesn't move the focus.
// Returns the accessible roles or tags it stopped at.
async function tabThrough(page) {
  const stops = [];
  for (let i = 0; i < 60; i++) {
    await page.keyboard.press("Tab");
    const focused = page.locator(":focus");
    // Past the last element the focus leaves the page.
    if ((await focused.count()) === 0) break;
    const stop = await focused.evaluate((el) => {
      if (el.dataset.tabStop) return null;
      el.dataset.tabStop = "seen";
      return `${el.getAttribute("role") ?? el.tagName.toLowerCase()}: ${el.innerText?.trim()}`;
    });
    if (stop === null) break;
    await expect(focused, `focus ring on "${stop}"`).toHaveCSS("box-shadow", RING);
    stops.push(stop);
  }
  return stops;
}

test("the keyboard focus is always visible on the learning path", async ({ page, user }) => {
  await page.goto("/learn");
  await expect(page.getByRole("link", { name: "Hello! — start" })).toBeVisible();
  const stops = await tabThrough(page);
  // One stop for the four level tabs, on the selected one.
  expect(stops.filter((stop) => stop.startsWith("tab:"))).toHaveLength(1);
  expect(stops).toContain("a: Iris");
});

test("the keyboard focus is always visible in a lesson, on a picked option too", async ({
  page,
  user,
}) => {
  // An exercise with options first, whatever order the lesson came in.
  await page.route("**/learn/lessons/*/attempts", async (route) => {
    const response = await route.fetch();
    const body = await response.json();
    const first = body.exercises.find((e) => e.options);
    body.exercises = [first, ...body.exercises.filter((e) => e !== first)];
    await route.fulfill({ response, json: body });
  });
  await page.goto("/learn/a1-u1-l1");
  const option = page.locator(".options").getByRole("button").first();
  await expect(option).toBeVisible();
  await tabThrough(page);

  await option.focus();
  await page.keyboard.press("Space");
  await expect(option).toHaveClass(/selected/);
  await expect(option).toHaveCSS("box-shadow", RING);
});
