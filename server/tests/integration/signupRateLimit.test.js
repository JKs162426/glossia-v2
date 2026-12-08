// Its own file: once a limit is hit, every request for this email is blocked
// for the rest of the window. Each test file starts with fresh limiters.
import { describe, it, expect, vi } from "vitest";
import request from "supertest";
import app from "../../src/app.js";
import { outbox } from "../../src/services/mailer.js";
import { uniqueUser } from "./helpers.js";

const register = (body) => request(app).post("/api/auth/register").send(body);
const resend = (email, password) =>
  request(app).post("/api/auth/resend-confirmation").send({ email, password });

describe("sign-up email rate limits", () => {
  it("send at most 3 emails per hour to one address, sign-ups and new links together", async () => {
    const user = uniqueUser();
    expect((await register(user)).status).toBe(202);
    expect((await register({ ...user, username: `${user.username}_2` })).status).toBe(202);
    // The sign-ups are saved after the answer: wait for their emails.
    await vi.waitFor(() => {
      if (outbox.filter((m) => m.to === user.email).length < 2) throw new Error("no emails yet");
    });
    expect((await resend(user.email, user.password)).status).toBe(202);

    // Different capitals and spaces are still the same address.
    const blocked = await register({ ...uniqueUser(), email: `  ${user.email.toUpperCase()} ` });
    expect(blocked.status).toBe(429);
    expect(blocked.body.message).toMatch(/Too many emails to this address/);
    expect((await resend(user.email, user.password)).status).toBe(429);
  });
});
