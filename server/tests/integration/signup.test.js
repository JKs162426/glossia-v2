import { describe, it, expect, beforeEach, vi } from "vitest";
import request from "supertest";
import bcrypt from "bcryptjs";
import app from "../../src/app.js";
import pool from "../../src/config/db.js";
import { outbox } from "../../src/services/mailer.js";
import {
  EMAIL_NOT_CONFIRMED,
  INVALID_SIGNUP_LINK,
  SIGNUP_MESSAGE,
} from "../../src/controllers/authController.js";
import { createPendingSignup } from "../../src/models/signupModel.js";
import { AUTH_COOKIE } from "../../src/utils/authToken.js";
import { createTestUser, setCookie, uniqueUser } from "./helpers.js";

// Signing up sends a link to confirm the email; the account is created when
// it's opened. POST /register allows 10 requests per hour per IP, and each
// address gets at most 3 emails an hour, so most tests here make their
// sign-up straight in the model (pendingSignup) and only some go through
// the API.

const register = (body) => request(app).post("/api/auth/register").send(body);
const verify = (token) => request(app).post("/api/auth/verify-email").send({ token });
const login = (email, password) => request(app).post("/api/auth/login").send({ email, password });
const resend = (email, password) =>
  request(app).post("/api/auth/resend-confirmation").send({ email, password });

// The email is sent after the response, so wait for it to arrive.
const emailTo = (to, subject) =>
  vi.waitFor(() => {
    const mail = outbox.findLast((m) => m.to === to && subject.test(m.subject));
    if (!mail) throw new Error(`no email to ${to}`);
    return mail;
  });
const tokenIn = (mail) => mail.text.match(/\/verify-email#token=([A-Za-z0-9_-]{43})/)[1];

const pendingSignup = async (user = uniqueUser()) => ({
  ...user,
  token: await createPendingSignup({
    username: user.username,
    email: user.email,
    passwordHash: await bcrypt.hash(user.password, 4),
  }),
});

const userRow = async (email) =>
  (await pool.query("SELECT id, username, password FROM users WHERE email = ?", [email]))[0][0];
const pendingRows = async (email) =>
  (await pool.query("SELECT id FROM pending_signups WHERE email = ?", [email]))[0];

beforeEach(() => {
  outbox.length = 0;
});

describe("signing up", () => {
  it("sends a link to confirm the email, and creates no account yet", async () => {
    const user = uniqueUser();
    const res = await register(user);

    expect(res.status).toBe(202);
    expect(res.body).toEqual({ message: SIGNUP_MESSAGE });
    const mail = await emailTo(user.email, /Confirm your email/);
    expect(mail.text).toContain(`Hi ${user.username},`);
    expect(mail.text).toMatch(/works for 24 hours/);
    expect(tokenIn(mail)).toHaveLength(43);

    expect(await userRow(user.email)).toBeUndefined();
    const [[signup]] = await pool.query(
      "SELECT username, password_hash, token_hash FROM pending_signups WHERE email = ?",
      [user.email],
    );
    expect(signup.username).toBe(user.username);
    // A bcrypt hash of the password, and only the token's SHA-256.
    expect(signup.password_hash).toMatch(/^\$2[aby]\$12\$/);
    expect(signup.token_hash).toMatch(/^[0-9a-f]{64}$/);
    expect(signup.token_hash).not.toBe(tokenIn(mail));
  });

  it("answers the same for an email with an account, and tells its owner instead", async () => {
    const existing = await createTestUser();
    const res = await register({ ...uniqueUser(), email: existing.email.toUpperCase() });

    expect(res.status).toBe(202);
    expect(res.body).toEqual({ message: SIGNUP_MESSAGE });
    const mail = await emailTo(existing.email, /Someone tried to sign up/);
    expect(mail.text).toContain(`Hi ${existing.username},`);
    expect(mail.text).toMatch(/\/login/);
    expect(mail.text).toMatch(/\/forgot-password/);
    // No sign-up, no confirmation link, and the account is unchanged.
    expect(await pendingRows(existing.email)).toEqual([]);
    expect(outbox.some((m) => /Confirm your email/.test(m.subject))).toBe(false);
  });

  it("tells a Google account's owner to log in with Google", async () => {
    const existing = await createTestUser({ google: true });
    await register({ ...uniqueUser(), email: existing.email });

    const mail = await emailTo(existing.email, /Someone tried to sign up/);
    expect(mail.text).toMatch(/log in with Google/);
    expect(mail.text).not.toMatch(/forgot-password/);
  });
});

describe("POST /api/auth/verify-email", () => {
  it("creates the account with the sign-up's password and starts a session", async () => {
    const user = uniqueUser();
    await register(user);
    const token = tokenIn(await emailTo(user.email, /Confirm your email/));

    const res = await verify(token);

    expect(res.status).toBe(200);
    expect(res.body.user).toEqual({
      id: expect.any(Number),
      username: user.username,
      email: user.email,
      target_language: "es",
      base_language: "en",
      avatar: null,
      has_password: true,
    });
    const cookie = setCookie(res, AUTH_COOKIE);
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/SameSite=Lax/i);

    const row = await userRow(user.email);
    expect(row.password).toMatch(/^\$2[aby]\$12\$/);
    expect(await pendingRows(user.email)).toEqual([]);
    expect((await login(user.email, user.password)).status).toBe(200);
  });

  it("works once: the same link again is refused", async () => {
    const { token } = await pendingSignup();
    expect((await verify(token)).status).toBe(200);

    const again = await verify(token);
    expect(again.status).toBe(400);
    expect(again.body).toEqual({ message: INVALID_SIGNUP_LINK });
    expect(setCookie(again, AUTH_COOKIE)).toBeUndefined();
  });

  it("refuses a link that expired, or a made-up or malformed one", async () => {
    const { token, email } = await pendingSignup();
    await pool.query(
      "UPDATE pending_signups SET expires_at = NOW() - INTERVAL 1 SECOND WHERE email = ?",
      [email],
    );

    for (const bad of [token, "A".repeat(43), "too-short", undefined]) {
      const res = await verify(bad);
      expect(res.status, String(bad)).toBe(400);
      expect(res.body.message).toBe(INVALID_SIGNUP_LINK);
    }
    expect(await userRow(email)).toBeUndefined();
  });

  it("two requests with one link at once: one account, the other refused", async () => {
    const { token, email } = await pendingSignup();
    const results = await Promise.all([verify(token), verify(token)]);

    expect(results.map((r) => r.status).sort()).toEqual([200, 400]);
    expect((await pool.query("SELECT 1 FROM users WHERE email = ?", [email]))[0]).toHaveLength(1);
  });

  it("each link keeps its own sign-up's password: a second sign-up can't change the first", async () => {
    // The owner signs up; someone else then signs up with the owner's email
    // and another password. The owner's own link still uses the owner's.
    const owner = await pendingSignup();
    const other = await pendingSignup({
      ...uniqueUser(),
      email: owner.email,
      password: "Intruder999",
    });

    expect((await verify(owner.token)).status).toBe(200);
    expect((await login(owner.email, owner.password)).status).toBe(200);
    expect((await login(owner.email, "Intruder999")).status).toBe(401);

    // The other link stopped working when the email got its account.
    const late = await verify(other.token);
    expect(late.status).toBe(400);
    expect(late.body.message).toBe(INVALID_SIGNUP_LINK);
  });

  it("is refused when the email got an account meanwhile, e.g. with Google", async () => {
    const signup = await pendingSignup();
    await pool.query("INSERT INTO users (username, email) VALUES (?, ?)", [
      `${signup.username}_g`,
      signup.email,
    ]);

    const res = await verify(signup.token);
    expect(res.status).toBe(400);
    expect(res.body.message).toBe("This email already has an account. Log in instead.");
    expect(await pendingRows(signup.email)).toEqual([]);
  });

  it("is refused with 409 when someone took the username first", async () => {
    const taken = await createTestUser();
    const signup = await pendingSignup({ ...uniqueUser(), username: taken.username });

    const res = await verify(signup.token);
    expect(res.status).toBe(409);
    expect(res.body.message).toMatch(/took that username/);
    expect(await userRow(signup.email)).toBeUndefined();
  });
});

describe("logging in before confirming", () => {
  it("says the email isn't confirmed, but only with the right password", async () => {
    const signup = await pendingSignup();

    const right = await login(signup.email, signup.password);
    expect(right.status).toBe(403);
    expect(right.body).toEqual({ message: EMAIL_NOT_CONFIRMED, code: "email_not_confirmed" });
    expect(setCookie(right, AUTH_COOKIE)).toBeUndefined();

    // A wrong password is answered like an unknown email.
    const wrong = await login(signup.email, "WrongPassword1");
    expect(wrong.status).toBe(401);
    expect(wrong.body).toEqual({ message: "Invalid email or password" });
  });

  it("checks the latest sign-up's password for that email", async () => {
    const first = await pendingSignup();
    const second = await pendingSignup({
      ...uniqueUser(),
      email: first.email,
      password: "Second222",
    });

    expect((await login(second.email, second.password)).status).toBe(403);
    expect((await login(first.email, first.password)).status).toBe(401);
  });
});

describe("POST /api/auth/resend-confirmation", () => {
  it("sends a new link with the sign-up's password; the old link stops working", async () => {
    const signup = await pendingSignup();

    const res = await resend(signup.email, signup.password);
    expect(res.status).toBe(202);
    const token = tokenIn(await emailTo(signup.email, /Confirm your email/));
    expect(token).not.toBe(signup.token);

    expect((await verify(signup.token)).status).toBe(400);
    expect((await verify(token)).status).toBe(200);
  });

  it("sends nothing without the right password, or for an account or an unknown email", async () => {
    const signup = await pendingSignup();
    const account = await createTestUser();

    for (const [email, password] of [
      [signup.email, "WrongPassword1"],
      [account.email, account.password],
      [uniqueUser().email, "Password123"],
    ]) {
      const res = await resend(email, password);
      expect(res.status).toBe(401);
      expect(res.body).toEqual({ message: "Invalid email or password" });
    }
    expect(outbox).toEqual([]);
  });
});
