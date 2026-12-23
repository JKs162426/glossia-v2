import { test, expect } from "../fixtures.js";

// The server sends a code with each message, and the app shows it in the
// interface language. Before signing in, that's the browser's language.

test.describe("browser in Spanish", () => {
  test.use({ locale: "es-MX" });

  test("a wrong password is answered in Spanish", async ({ page, account, expectedFailures }) => {
    expectedFailures.push("POST 401 /api/auth/login");
    await page.goto("/login");
    await page.getByLabel("Correo").fill(account.email);
    await page.getByLabel("Contraseña", { exact: true }).fill("WrongPassword1");
    await page.getByRole("button", { name: "Entrar" }).click();
    await expect(page.getByRole("alert")).toHaveText("El correo o la contraseña no son correctos.");
  });
});
