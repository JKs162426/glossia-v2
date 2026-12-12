import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import request from "supertest";
import bcrypt from "bcryptjs";
import app from "../../src/app.js";
import { outbox } from "../../src/services/mailer.js";
import {
  EMAIL_NOT_SENT,
  FORGOT_PASSWORD_MESSAGE,
  SIGNUP_MESSAGE,
} from "../../src/controllers/authController.js";
import { createPendingSignup } from "../../src/models/signupModel.js";
import { createTestUser, uniqueUser } from "./helpers.js";

// Every email fails to send, the way it did on Render when SMTP ports were
// blocked: the answers don't change, and each failure is logged once,
// without the address (and reported, when SENTRY_DSN is set).
let log;

beforeEach(() => {
  vi.spyOn(outbox, "push").mockImplementation(() => {
    throw Object.assign(new Error("Connection timeout"), { code: "ETIMEDOUT", command: "CONN" });
  });
  log = vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.restoreAllMocks();
});

// The email is sent after the answer, so wait for its failure.
const failures = () =>
  vi.waitFor(() => {
    const lines = log.mock.calls.map((call) => call.join(" "));
    if (!lines.some((line) => line.startsWith("Email failed to send"))) throw new Error("not yet");
    return lines;
  });

describe("when an email can't be sent", () => {
  it("forgot-password still answers 202, and the failure is logged once without the address", async () => {
    const user = await createTestUser();
    const res = await request(app).post("/api/auth/forgot-password").send({ email: user.email });

    expect(res.status).toBe(202);
    expect(res.body).toEqual({ message: FORGOT_PASSWORD_MESSAGE });
    const lines = await failures();
    expect(lines).toEqual(["Email failed to send (password_reset): Connection timeout"]);
    expect(lines.join("\n")).not.toContain(user.email);
  });

  it("sign-up still answers 202", async () => {
    const user = uniqueUser();
    const res = await request(app).post("/api/auth/register").send(user);

    expect(res.status).toBe(202);
    expect(res.body).toEqual({ message: SIGNUP_MESSAGE });
    expect(await failures()).toEqual([
      "Email failed to send (signup_confirmation): Connection timeout",
    ]);
  });

  it("a new confirmation link answers 503 with a message to try again", async () => {
    const user = uniqueUser();
    await createPendingSignup({
      username: user.username,
      email: user.email,
      passwordHash: await bcrypt.hash(user.password, 4),
    });

    const res = await request(app)
      .post("/api/auth/resend-confirmation")
      .send({ email: user.email, password: user.password });

    expect(res.status).toBe(503);
    expect(res.body).toEqual({ message: EMAIL_NOT_SENT });
    expect(await failures()).toEqual([
      "Email failed to send (signup_confirmation): Connection timeout",
    ]);
  });
});
