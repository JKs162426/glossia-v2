import { describe, it, expect } from "vitest";
import request from "supertest";
import app from "../../src/app.js";
import { createTestUser } from "./helpers.js";
import { LANGUAGE_CODES } from "../../src/config/languages.js";

// GET /api/learn/languages: which languages have lessons. Today all 9 do;
// comingSoon.test.js covers a language that doesn't.

describe("GET /api/learn/languages", () => {
  it("needs a session", async () => {
    expect((await request(app).get("/api/learn/languages")).status).toBe(401);
  });

  it("lists every language in the usual order, all available today", async () => {
    const user = await createTestUser();
    const res = await request(app).get("/api/learn/languages").set("Cookie", user.cookie);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      languages: LANGUAGE_CODES.map((code) => ({ code, available: true })),
    });
  });

  it("says so on the path too", async () => {
    const user = await createTestUser();
    const res = await request(app).get("/api/learn/path?language=ja").set("Cookie", user.cookie);
    expect(res.status).toBe(200);
    expect(res.body.available).toBe(true);
  });
});
