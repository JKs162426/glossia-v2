import { test, expect, uniqueUser } from "../fixtures.js";
import { emailTo } from "../outbox.js";

// The emailed link, as a path on this server (it points at the client URL).
const linkIn = (mail) => {
  const link = new URL(mail.text.match(/https?:\/\/\S+\/verify-email#token=\S+/)[0]);
  return `${link.pathname}${link.hash}`;
};

const signUp = async (page, { username, email, password }) => {
  await page.goto("/register");
  await page.getByLabel("Username").fill(username);
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByRole("status")).toContainText("Check your email");
};

test("logging in before confirming offers a new link, and the new link signs the learner in", async ({
  page,
  usersToDelete,
  expectedFailures,
}) => {
  // The login says the email isn't confirmed (403), and the old link is refused (400).
  expectedFailures.push("POST 403 /api/auth/login", "POST 400 /api/auth/verify-email");
  const user = uniqueUser();
  usersToDelete.push(user.email);
  await signUp(page, user);
  const firstLink = linkIn(await emailTo(user.email, /Confirm your email/));

  await test.step("log in before confirming", async () => {
    await page.goto("/login");
    await page.getByLabel("Email").fill(user.email);
    await page.getByLabel("Password", { exact: true }).fill(user.password);
    await page.getByRole("button", { name: "Log in" }).click();
    await expect(page.getByRole("alert")).toContainText("Confirm your email to log in");
  });

  await test.step("ask for a new link", async () => {
    await page.getByRole("button", { name: "Send a new link" }).click();
    await expect(page.getByRole("status")).toContainText("We sent you a new link");
  });

  await test.step("the first link no longer works", async () => {
    await expect
      .poll(async () => linkIn(await emailTo(user.email, /Confirm your email/)))
      .not.toBe(firstLink);
    await page.goto(firstLink);
    await expect(page.getByRole("alert")).toContainText("invalid or has expired");
  });

  await test.step("the new link opens the dashboard, signed in", async () => {
    // Leave the page first: from /verify-email, a link that only changes the
    // #token would be followed in the same page, unlike a link from an email.
    await page.goto("/login");
    await page.goto(linkIn(await emailTo(user.email, /Confirm your email/)));
    // Out of the address bar once read.
    await expect(page).toHaveURL(/\/$/);
    await expect(
      page.getByRole("heading", { name: new RegExp(`${user.username}!$`) }),
    ).toBeVisible();
  });
});

test("signing up with an email that has an account looks the same, and emails its owner", async ({
  page,
  account,
}) => {
  await signUp(page, { ...uniqueUser(), email: account.email });

  const mail = await emailTo(account.email, /Someone tried to sign up/);
  expect(mail.text).toContain(`Hi ${account.username},`);
});
