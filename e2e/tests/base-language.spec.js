import { test, expect } from "../fixtures.js";

// "I speak": the language flashcard and lesson meanings are in.

test("a learner of French switches the meanings to Spanish and back", async ({ page, user }) => {
  // The card's name follows the interface language too.
  const card = page.getByRole("button", {
    name: /Press space to reveal|^Answer:|Pulsa espacio|^Respuesta:/,
  });
  const iSpeak = page.getByRole("group", { name: "I speak" });

  await page.goto("/flashcards");
  await page.getByRole("button", { name: /change the language you're learning/ }).click();
  await page.getByRole("option", { name: "French" }).click();

  await test.step("the Greetings deck starts with Salut, meaning Hello", async () => {
    await page.getByRole("link", { name: /Greetings/ }).click();
    // A new learner gets the new cards in deck order.
    await expect(card).toHaveAttribute("aria-label", "Salut. Press space to reveal");
    await page.keyboard.press("Space");
    await expect(card).toHaveAttribute("aria-label", "Answer: Hello");
  });

  await test.step("in Spanish, the same card means Hola, and the interface is in Spanish", async () => {
    await iSpeak.getByRole("radio", { name: "Español" }).check();
    await expect(card).toHaveAttribute("aria-label", "Salut. Pulsa espacio para ver la respuesta");
    await page.keyboard.press("Space");
    await expect(card).toHaveAttribute("aria-label", "Respuesta: Hola");
    await expect(page.locator(".flashcard-face .badge", { hasText: "Español" })).toBeVisible();
    await expect(page.getByRole("navigation", { name: "Principal" })).toContainText("Tarjetas");
    await expect(page.locator("html")).toHaveAttribute("lang", "es");
  });

  await test.step("the choice is kept: Account shows it, and English brings Hello back", async () => {
    await page.goto("/account");
    // The Account page's own picker (the sidebar has one too), in Spanish.
    const onAccount = page.locator(".account").getByRole("group", { name: "Hablo" });
    await expect(onAccount.getByRole("radio", { name: "Español" })).toBeChecked();
    // Saved before leaving the page.
    const saved = page.waitForResponse((r) => r.url().endsWith("/api/users/me") && r.ok());
    await onAccount.getByRole("radio", { name: "English" }).check();
    await saved;
    await expect(page.getByRole("navigation", { name: "Main" })).toContainText("Flashcards");
    await expect(page.locator("html")).toHaveAttribute("lang", "en");

    await page.goto("/flashcards");
    await page.getByRole("link", { name: /Greetings/ }).click();
    await expect(card).toHaveAttribute("aria-label", "Salut. Press space to reveal");
    await page.keyboard.press("Space");
    await expect(card).toHaveAttribute("aria-label", "Answer: Hello");
  });
});

test("switching to Spanish brings the titles of lessons and decks in Spanish too", async ({
  page,
  user,
  dbPool,
}) => {
  await dbPool.query("UPDATE users SET target_language = 'fr' WHERE id = ?", [user.id]);
  await dbPool.query(
    "INSERT INTO flashcard_sessions (user_id, category_id, language, correct, total) VALUES (?, 1, 'fr', 5, 6)",
    [user.id],
  );

  // Seen in English first, so the decks are already in the page's cache.
  await page.goto("/flashcards");
  await expect(page.getByRole("link", { name: /Greetings/ })).toBeVisible();
  await page.getByRole("link", { name: "Learn", exact: true }).click();
  await expect(page.getByRole("heading", { name: "First Words" })).toBeVisible();

  await page
    .getByRole("group", { name: "I speak" })
    .getByRole("radio", { name: "Español" })
    .check();
  await expect(page.getByRole("heading", { name: "Primeras palabras" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Principiante" })).toBeVisible();
  await expect(page.getByText("Prueba: Primeras palabras", { exact: true })).toBeVisible();

  await page.getByRole("link", { name: "Tarjetas", exact: true }).click();
  await page.getByRole("link", { name: /Saludos/ }).click();
  await expect(page.getByText("Saludos").first()).toBeVisible();

  await page.getByRole("link", { name: "Inicio", exact: true }).click();
  await expect(page.locator(".continue-card")).toContainText("Primeras palabras");
  await expect(page.locator(".continue-card")).toContainText("Principiante");
  await expect(page.locator(".activity-list").first()).toContainText("Saludos");
});

test("Spanish can't be the base while learning Spanish", async ({ page, user }) => {
  // New accounts learn Spanish.
  await page.goto("/account");
  const iSpeak = page.locator(".account").getByRole("group", { name: "I speak" });

  await expect(iSpeak.getByRole("radio", { name: "English" })).toBeChecked();
  await expect(iSpeak.getByRole("radio", { name: "Español" })).toBeDisabled();
  await expect(iSpeak.getByText("Meanings are in English while you learn Spanish.")).toBeVisible();
});
