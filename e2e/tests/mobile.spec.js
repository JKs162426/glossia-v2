import { test, expect } from "../fixtures.js";

// An iPhone 13–15 sized screen, with touch.
test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

// Apple's and Google's guidelines: touch targets of at least 44 px.
const MIN_TAP_SIZE = 44;

// Elements that stick out past the left or right edge. On a phone they're
// either cut off or make the whole page scroll sideways.
const elementsOffScreen = (page) =>
  page.evaluate(() => {
    const width = document.documentElement.clientWidth;
    return [...document.querySelectorAll("body *")]
      .filter((el) => {
        const box = el.getBoundingClientRect();
        return box.width > 0 && (box.left < -1 || box.right > width + 1);
      })
      .map((el) => el.outerHTML.slice(0, 100));
  });

// What every page in the app shell needs on a phone: no sideways scrolling,
// the top bar and bottom nav in place, and nothing hidden behind them.
async function expectPhoneLayout(page) {
  expect(await elementsOffScreen(page), "elements past the screen edges").toEqual([]);

  const topBar = page.locator(".mobile-topbar");
  await expect(topBar.getByRole("button", { name: "Log out" })).toBeVisible();

  const nav = page.getByRole("navigation", { name: "Main" });
  const links = nav.getByRole("link");
  await expect(links).toHaveText(["Dashboard", "Learn", "Iris", "Flashcards", "Favorites"]);
  const navBox = await nav.boundingBox();
  expect(navBox.y + navBox.height, "the nav sits at the bottom of the screen").toBe(844);
  for (const link of await links.all()) {
    const box = await link.boundingBox();
    expect(box.height, "nav link height").toBeGreaterThanOrEqual(MIN_TAP_SIZE);
    expect(box.width, "nav link width").toBeGreaterThanOrEqual(MIN_TAP_SIZE);
  }

  // The title starts below the fixed top bar…
  const topBarBox = await topBar.boundingBox();
  const titleBox = await page.getByRole("heading", { level: 1 }).boundingBox();
  expect(titleBox.y).toBeGreaterThanOrEqual(topBarBox.y + topBarBox.height);

  // …and the end of the page can be scrolled above the fixed nav.
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  const lastBox = await page.locator(".main-content > .page > :last-child").boundingBox();
  const navTop = (await nav.boundingBox()).y;
  expect(lastBox.y + lastBox.height, "the last section clears the bottom nav").toBeLessThanOrEqual(navTop);
}

test("the dashboard fits a 390 px phone screen", async ({ page, user }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: new RegExp(`${user.username}!$`) })).toBeVisible();
  await expect(page.locator(".stat-card")).toHaveCount(4);
  // The main action is on screen without scrolling.
  await expect(page.getByRole("link", { name: /Continue learning/ })).toBeInViewport({ ratio: 1 });

  // The stats go two per row instead of four.
  const [first, second, third] = await page.locator(".stat-card").all();
  const [a, b, c] = [await first.boundingBox(), await second.boundingBox(), await third.boundingBox()];
  expect(b.y).toBe(a.y);
  expect(c.y).toBeGreaterThan(a.y);

  // Iris is in the middle of the bottom bar, larger than the other icons and
  // raised above the bar.
  const nav = page.getByRole("navigation", { name: "Main" });
  const iris = await nav.locator(".nav-orb").boundingBox();
  const other = await nav.getByRole("link", { name: "Learn" }).locator(".nav-icon").boundingBox();
  const bar = await nav.boundingBox();
  expect(iris.width, "Iris is larger").toBeGreaterThan(other.width * 2);
  expect(iris.y, "Iris rises above the bar").toBeLessThan(bar.y);
  expect(Math.abs(iris.x + iris.width / 2 - 390 / 2), "Iris is centered").toBeLessThanOrEqual(2);

  await expectPhoneLayout(page);
});

test("the learning path fits a 390 px phone screen and opens a lesson with a tap", async ({
  page,
  user,
}) => {
  await page.goto("/learn");
  const firstLesson = page.getByRole("link", { name: "Hello! — start" });
  await expect(firstLesson).toBeVisible();

  await expectPhoneLayout(page);

  await page.evaluate(() => window.scrollTo(0, 0));
  const box = await firstLesson.boundingBox();
  expect(box.width).toBeGreaterThanOrEqual(MIN_TAP_SIZE);
  expect(box.height).toBeGreaterThanOrEqual(MIN_TAP_SIZE);

  await firstLesson.tap();
  await expect(page).toHaveURL(/\/learn\/a1-u1-l1$/);
  // Lessons are full screen: no app navigation around them.
  await expect(page.getByRole("navigation", { name: "Main" })).toHaveCount(0);
  expect(await elementsOffScreen(page), "elements past the screen edges").toEqual([]);
});

// Learn's level tabs, in the language with the longest labels too: "Coming
// soon" is "Próximamente". 320 px is the narrowest phone, 481 and 769 px are
// just past the widths where the page and the sidebar change.
for (const language of ["English", "Spanish"]) {
  test(`the level tabs fit phones and tablets, in ${language}`, async ({ page, user, dbPool }) => {
    if (language === "Spanish") {
      await dbPool.query(
        "UPDATE users SET base_language = 'es', target_language = 'fr' WHERE id = ?",
        [user.id],
      );
    }
    const soon = language === "Spanish" ? "B1 Próximamente" : "B1 Coming soon";
    await page.goto("/learn");
    for (const width of [320, 390, 481, 600, 769]) {
      await page.setViewportSize({ width, height: 844 });
      // The whole words for screen readers, even when a short label is shown.
      await expect(page.getByRole("tab", { name: soon })).toBeVisible();
      expect(await elementsOffScreen(page), `past the edges at ${width} px`).toEqual([]);

      const tabs = page.getByRole("tab");
      await expect(tabs).toHaveCount(4);
      for (const tab of await tabs.all()) {
        const box = await tab.boundingBox();
        expect(box.height, `tab height at ${width} px`).toBeGreaterThanOrEqual(MIN_TAP_SIZE);
        expect(box.width, `tab width at ${width} px`).toBeGreaterThanOrEqual(MIN_TAP_SIZE);
      }
      const cutOff = await page
        .locator(".level-tab-name, .level-tab-meta")
        .evaluateAll((els) =>
          els.filter((el) => el.scrollWidth > el.clientWidth).map((el) => el.innerText),
        );
      expect(cutOff, `labels cut off at ${width} px`).toEqual([]);
    }
  });
}

test("a locked level's preview fits a 390 px phone screen", async ({ page, user }) => {
  await page.goto("/learn");
  await page.getByRole("tab", { name: /^Locked A2/ }).tap();
  const goBack = page.getByRole("button", { name: "Go to A1" });
  await expect(goBack).toBeVisible();
  await expect(page.getByRole("list", { name: /^Words in / }).first()).toBeVisible();
  // Locked lessons are shown, not opened: no link to any lesson.
  await expect(page.getByRole("tabpanel").getByRole("link")).toHaveCount(0);

  await expectPhoneLayout(page);
  const box = await goBack.boundingBox();
  expect(box.height).toBeGreaterThanOrEqual(MIN_TAP_SIZE);
});

test("the badges page fits a 390 px phone screen", async ({ page, user }) => {
  await page.goto("/badges");
  await expect(page.getByRole("heading", { name: "Badges", level: 1 })).toBeVisible();
  await expect(page.getByRole("listitem")).toHaveCount(6);

  // Two badges per row.
  const [first, second, third] = await page.getByRole("listitem").all();
  const [a, b, c] = [await first.boundingBox(), await second.boundingBox(), await third.boundingBox()];
  expect(b.y).toBe(a.y);
  expect(c.y).toBeGreaterThan(a.y);

  await expectPhoneLayout(page);
});

test("Account fits a 390 px phone screen, and the picked avatar shows in the top bar", async ({
  page,
  user,
}) => {
  await page.goto("/account");
  const picker = page.getByRole("group", { name: "Avatar" });
  const saved = page.waitForResponse((r) => r.url().endsWith("/api/users/me") && r.ok());
  await picker.getByRole("radio", { name: "Moon" }).check();
  await saved;

  await expect(page.locator(".mobile-topbar .avatar svg")).toBeVisible();
  await expectPhoneLayout(page);
  for (const option of await picker.locator(".avatar-option").all()) {
    const box = await option.boundingBox();
    expect(box.height, "avatar option height").toBeGreaterThanOrEqual(MIN_TAP_SIZE);
    expect(box.width, "avatar option width").toBeGreaterThanOrEqual(MIN_TAP_SIZE);
  }
});
