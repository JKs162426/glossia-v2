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

test("Spanish can't be the base while learning Spanish", async ({ page, user }) => {
  // New accounts learn Spanish.
  await page.goto("/account");
  const iSpeak = page.locator(".account").getByRole("group", { name: "I speak" });

  await expect(iSpeak.getByRole("radio", { name: "English" })).toBeChecked();
  await expect(iSpeak.getByRole("radio", { name: "Español" })).toBeDisabled();
  await expect(iSpeak.getByText("Meanings are in English while you learn Spanish.")).toBeVisible();
});
