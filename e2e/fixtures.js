import { test as base, expect } from "@playwright/test";

// Test data goes straight into the test database through the server's own
// helpers (the same ones the integration tests use). NODE_ENV must be set
// first: it makes the server's config read server/.env.test.
process.env.NODE_ENV = "test";
const { createTestUser, uniqueUser } = await import("../server/tests/integration/helpers.js");
const { default: pool } = await import("../server/src/config/db.js");
const { AUTH_COOKIE } = await import("../server/src/utils/authToken.js");

export const test = base.extend({
  // Requests a test makes fail on purpose, as "METHOD status /api/path",
  // e.g. "POST 403 /api/auth/login". Chrome logs each failed request as a
  // console error; these are expected, every other one fails the test.
  expectedFailures: async ({}, use) => {
    await use([]);
  },

  // Fails the test if the page throws or logs an error.
  consoleErrors: [
    async ({ page, expectedFailures }, use) => {
      const errors = [];
      const failed = [];
      page.on("pageerror", (error) => errors.push(error.message));
      page.on("response", (response) => {
        if (response.status() >= 400) {
          const { pathname } = new URL(response.url());
          failed.push(`${response.request().method()} ${response.status()} ${pathname}`);
        }
      });
      page.on("console", (message) => {
        // Asking who's signed in (/api/auth/session) never answers 401, so a
        // visitor who isn't signed in has a clean console too.
        if (message.type() !== "error") return;
        const failedRequest = message.text().startsWith("Failed to load resource");
        if (failedRequest && message.location().url) {
          const { pathname } = new URL(message.location().url);
          const request = failed.find((f) => f.endsWith(` ${pathname}`));
          if (request && expectedFailures.includes(request)) return;
          errors.push(`${message.text()} (${request ?? pathname})`);
          return;
        }
        errors.push(message.text());
      });
      await use(errors);
      expect(errors, "errors in the browser console").toEqual([]);
    },
    { auto: true },
  ],

  // Emails of the users a test creates; they're deleted when it ends (their
  // progress and favorites go with them). Only this test's users, so tests
  // can run in parallel.
  usersToDelete: async ({}, use) => {
    const emails = [];
    await use(emails);
    if (emails.length) {
      await pool.query("DELETE FROM users WHERE email IN (?)", [emails]);
      // Sign-ups not confirmed yet aren't users.
      await pool.query("DELETE FROM pending_signups WHERE email IN (?)", [emails]);
    }
  },

  // A new account that isn't logged in anywhere.
  account: async ({ usersToDelete }, use) => {
    const account = await createTestUser();
    usersToDelete.push(account.email);
    await use(account);
  },

  // A new account, already logged in in the browser.
  user: async ({ context, baseURL, account: user }, use) => {
    await context.addCookies([
      {
        name: AUTH_COOKIE,
        value: user.cookie.slice(AUTH_COOKIE.length + 1),
        url: baseURL,
        httpOnly: true,
        sameSite: "Lax",
      },
    ]);
    await use(user);
  },

  // One connection pool per worker, closed when the worker ends.
  dbPool: [
    async ({}, use) => {
      await use(pool);
      await pool.end();
    },
    { scope: "worker", auto: true },
  ],
});

export { expect, uniqueUser, AUTH_COOKIE };
