import AxeBuilder from "@axe-core/playwright";
import { test, expect, uniqueUser } from "../fixtures.js";
import { playLesson } from "./helpers/lesson.js";

// WCAG 2.2 levels A and AA: the usual legal and industry baseline.
const WCAG_AA = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

// Runs axe on the page as it is now. One line per problem, so a failure
// says what's wrong and on which element. `except` lists reviewed false
// positives as [rule id, element]; every other rule still checks that element.
async function expectNoViolations(page, { except = [] } = {}) {
  // Check the page at rest. A button that was just enabled fades in from
  // the dimmed disabled look, and measured mid-fade its text fails the
  // contrast check. (They all end: animations play once with reduced motion.)
  await page.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished)));

  const { violations } = await new AxeBuilder({ page })
    // By default axe downloads every stylesheet with fetch(). The site's CSP
    // blocks that for Google Fonts (as it should), and the console error
    // would fail the test. Only one rule needs it: screen orientation lock.
    // (Before withTags: options() replaces everything set so far.)
    .options({ preload: false })
    .withTags(WCAG_AA)
    .analyze();
  const problems = violations.flatMap((v) =>
    v.nodes
      .filter((node) => !except.some(([rule, target]) => rule === v.id && node.target.join(" ") === target))
      .map((node) => `${v.id} (${v.impact}): ${v.help} — ${node.target.join(" ")}`),
  );
  expect(problems, "accessibility problems").toEqual([]);
}

// Before signing in, the interface follows the browser's language.
test.describe("logged out, browser in Spanish", () => {
  test.use({ locale: "es-MX" });

  test("login page", async ({ page }) => {
    await page.goto("/login");
    await expect(page.getByRole("button", { name: "Entrar" })).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute("lang", "es");
    await expectNoViolations(page);
  });

  test("register page", async ({ page }) => {
    await page.goto("/register");
    await expect(page.getByRole("button", { name: "Crear cuenta" })).toBeVisible();
    await expectNoViolations(page);
  });

  test("forgot password page", async ({ page }) => {
    await page.goto("/forgot-password");
    await expect(page.getByRole("button", { name: "Enviar el enlace" })).toBeVisible();
    await expectNoViolations(page);
  });
});

test.describe("logged out", () => {
  test("login page", async ({ page }) => {
    await page.goto("/login");
    await expect(page.getByRole("button", { name: "Log in" })).toBeVisible();
    await expectNoViolations(page);
  });

  test("register page", async ({ page }) => {
    await page.goto("/register");
    await expect(page.getByRole("button", { name: "Create account" })).toBeVisible();
    await expectNoViolations(page);
  });

  test("register page, after signing up", async ({ page, usersToDelete }) => {
    const user = uniqueUser();
    usersToDelete.push(user.email);
    await page.goto("/register");
    await page.getByLabel("Username").fill(user.username);
    await page.getByLabel("Email").fill(user.email);
    await page.getByLabel("Password", { exact: true }).fill(user.password);
    await page.getByRole("button", { name: "Create account" }).click();
    await expect(page.getByRole("status")).toContainText("Check your email");
    await expectNoViolations(page);
  });

  test("confirm email page, with a link that doesn't work", async ({ page, expectedFailures }) => {
    expectedFailures.push("POST 400 /api/auth/verify-email");
    await page.goto(`/verify-email#token=${"a".repeat(43)}`);
    await expect(page.getByRole("alert")).toContainText("invalid or has expired");
    await expectNoViolations(page);
  });

  test("forgot password page", async ({ page }) => {
    await page.goto("/forgot-password");
    await expect(page.getByRole("button", { name: "Send reset link" })).toBeVisible();
    await expectNoViolations(page);
  });

  test("new password page", async ({ page }) => {
    // Any well-formed token shows the form; it's only checked on submit.
    await page.goto(`/reset-password#token=${"a".repeat(43)}`);
    await page.getByLabel("New password").fill("BrandNew456");
    await expect(page.getByRole("button", { name: "Set new password" })).toBeEnabled();
    await expectNoViolations(page);
  });
});

test.describe("logged in", () => {
  test("dashboard", async ({ page, user }) => {
    await page.goto("/");
    await expect(page.locator(".stat-card")).toHaveCount(4);
    await expectNoViolations(page);
  });

  test("learning path", async ({ page, user }) => {
    await page.goto("/learn");
    await expect(page.getByRole("link", { name: "Hello! — start" })).toBeVisible();
    await expectNoViolations(page);
  });

  test("the language selector, with a language coming soon", async ({ page, user }) => {
    await page.route("**/api/learn/languages", (route) =>
      route.fulfill({
        json: {
          languages: ["en", "es", "fr", "de", "it", "pt", "ru", "zh", "ja"].map((code) => ({
            code,
            available: code !== "ja",
          })),
        },
      }),
    );
    await page.goto("/learn");
    await page.getByRole("button", { name: /change the language you're learning/ }).click();
    await expect(page.getByRole("option", { name: "Japanese Coming soon" })).toBeVisible();
    await expectNoViolations(page);
  });

  test("learning path, on a locked level", async ({ page, user }) => {
    await page.goto("/learn");
    await page.getByRole("tab", { name: /^Locked A2/ }).click();
    await expect(page.getByRole("button", { name: "Go to A1" })).toBeVisible();
    await expectNoViolations(page);
  });

  test("learning path, on a level that's coming soon", async ({ page, user }) => {
    await page.goto("/learn");
    await page.getByRole("tab", { name: "B1 Coming soon" }).click();
    await expect(page.getByRole("heading", { name: "B1 is coming soon" })).toBeVisible();
    await expectNoViolations(page);
  });

  test("lesson", async ({ page, user }) => {
    await page.goto("/learn/a1-u1-l1");
    await expect(page.getByRole("button", { name: "Check" })).toBeVisible();
    await expectNoViolations(page);
  });

  test("flashcard decks and a deck", async ({ page, user }) => {
    await page.goto("/flashcards");
    await expect(page.getByRole("link", { name: /Greetings/ })).toBeVisible();
    await expectNoViolations(page);

    await page.getByRole("link", { name: /Greetings/ }).click();
    await expect(page.locator(".deck-position")).toHaveText(/^1 \//);
    // The card's name is the word plus the instruction ("Por favor. Press
    // space to reveal"), never the answer. axe counts the answer on the back
    // face as visible text, though it's turned away until the card flips.
    await expectNoViolations(page, { except: [["label-content-name-mismatch", ".flashcard"]] });
  });

  test("Iris, not available yet", async ({ page, user }) => {
    await page.goto("/iris");
    await expect(page.getByRole("heading", { name: "Meet Iris" })).toBeVisible();
    await expectNoViolations(page);
  });

  test("Iris, the chat with an answer", async ({ page, user }) => {
    // No Gemini key in the tests: the page is told Iris is there, and her
    // answer is written here.
    await page.route("**/api/iris?*", async (route) => {
      const response = await route.fetch();
      await route.fulfill({ response, json: { ...(await response.json()), available: true } });
    });
    await page.route("**/api/iris/messages", (route) =>
      route.fulfill({
        status: 201,
        json: {
          message: { id: 1, role: "model", text: "Hola means hello.", word: { term: "hola", meaning: "hello" } },
          remaining: 5,
        },
      }),
    );
    await page.goto("/iris");
    await page.getByRole("textbox", { name: "Message to Iris" }).fill("What's hola?");
    await page.getByRole("button", { name: "Send" }).click();
    await expect(page.getByRole("button", { name: "Save “hola”" })).toBeVisible();
    await expectNoViolations(page);
  });

  test("favorites, with a saved word", async ({ page, user }) => {
    const saved = await page.request.post("/api/favorites", {
      data: { word: "buenos días", translation: "good morning", language: "es" },
    });
    expect(saved.status()).toBe(201);
    await page.goto("/favorites");
    await expect(page.getByRole("heading", { name: "buenos días" })).toBeVisible();
    await expectNoViolations(page);
  });

  test("badges, one earned, and the shelf on the dashboard", async ({ page, user, dbPool }) => {
    await dbPool.query("INSERT INTO user_badges (user_id, badge) VALUES (?, 'on-fire')", [user.id]);
    await page.goto("/badges");
    await expect(page.getByText("Earned", { exact: false }).first()).toBeVisible();
    await expectNoViolations(page);

    await page.goto("/");
    await expect(page.getByRole("region", { name: /Badges/ })).toContainText("On Fire");
    await expectNoViolations(page);
  });

  test("lesson results with a new badge", async ({ page, user }) => {
    await page.goto("/learn/a1-u1-l1");
    await playLesson(page, "a1-u1-l1");
    await expect(page.getByText("You earned: Speed Run!")).toBeVisible();
    await expectNoViolations(page);
  });

  test("account, with the delete confirmation open", async ({ page, user }) => {
    await page.goto("/account");
    await expect(page.getByRole("heading", { name: "Account", exact: true })).toBeVisible();
    await expectNoViolations(page);

    await page.getByRole("button", { name: "Delete account…" }).click();
    await page.getByLabel("Enter your password to confirm").fill(user.password);
    await expectNoViolations(page);
  });
});

// The same pages with "I speak" set to Spanish (learning French, since a
// learner of Spanish sees the interface in English).
test.describe("logged in, interface in Spanish", () => {
  test.beforeEach(async ({ user, dbPool }) => {
    await dbPool.query(
      "UPDATE users SET base_language = 'es', target_language = 'fr' WHERE id = ?",
      [user.id],
    );
  });

  test("dashboard", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByText("Palabras de francés aprendidas")).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute("lang", "es");
    await expectNoViolations(page);
  });

  test("learning path", async ({ page }) => {
    await page.goto("/learn");
    await expect(page.getByRole("tab", { name: "B1 Próximamente" })).toBeVisible();
    await expect(page.getByRole("link", { name: "¡Hola!: empezar" })).toBeVisible();
    await expectNoViolations(page);
  });

  test("learning path, on a locked level", async ({ page }) => {
    await page.goto("/learn");
    await page.getByRole("tab", { name: /^Bloqueado A2/ }).click();
    await expect(page.getByRole("button", { name: "Ir a A1" })).toBeVisible();
    await expectNoViolations(page);
  });

  test("lesson", async ({ page }) => {
    await page.goto("/learn/a1-u1-l1");
    await expect(page.getByRole("button", { name: "Comprobar" })).toBeVisible();
    await expectNoViolations(page);
  });

  test("flashcard decks", async ({ page }) => {
    await page.goto("/flashcards");
    await expect(page.getByRole("heading", { name: "Tus mazos" })).toBeVisible();
    await expectNoViolations(page);
  });

  test("badges", async ({ page }) => {
    await page.goto("/badges");
    await expect(page.getByRole("heading", { name: "Insignias", level: 1 })).toBeVisible();
    await expectNoViolations(page);
  });

  test("account, with the delete confirmation open", async ({ page, user }) => {
    await page.goto("/account");
    await expect(page.getByRole("heading", { name: "Cuenta", exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Eliminar cuenta…" }).click();
    await page.getByLabel("Escribe tu contraseña para confirmar").fill(user.password);
    await expectNoViolations(page);
  });
});

test("in a lesson, Enter does what the focused button says", async ({ page, user }) => {
  await page.goto("/learn/a1-u1-l1");
  const check = page.getByRole("button", { name: "Check", exact: true });

  await test.step("on an option it picks it, and again checks it", async () => {
    await expect(check).toBeDisabled();
    await page.locator(".option").first().focus();
    await page.keyboard.press("Enter");
    await expect(check).toBeEnabled();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("button", { name: "Continue" })).toBeVisible();
  });

  await test.step("with nothing focused it goes on", async () => {
    await page.keyboard.press("Enter");
    await expect(check).toBeVisible();
  });

  await test.step("on the exit button it leaves", async () => {
    page.on("dialog", (dialog) => dialog.accept()); // asked once something is solved
    await page.getByRole("button", { name: "Exit lesson" }).focus();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/learn$/);
  });
});
