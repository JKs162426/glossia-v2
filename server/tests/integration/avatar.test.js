import { describe, it, expect } from "vitest";
import request from "supertest";
import app from "../../src/app.js";
import { AVATARS } from "../../src/config/avatars.js";
import { createTestUser } from "./helpers.js";

// A preset avatar instead of the initial (users.avatar).

const update = (user, body) =>
  request(app).patch("/api/users/me").set("Cookie", user.cookie).send(body);

const me = async (user) =>
  (await request(app).get("/api/auth/me").set("Cookie", user.cookie)).body.user;

describe("PATCH /api/users/me with an avatar", () => {
  it("saves it, returns it from /me, and null goes back to the initial", async () => {
    const user = await createTestUser();
    expect((await me(user)).avatar).toBeNull();

    const res = await update(user, { avatar: "comet" });

    expect(res.status).toBe(200);
    expect(res.body.user.avatar).toBe("comet");
    expect((await me(user)).avatar).toBe("comet");

    expect((await update(user, { avatar: null })).body.user.avatar).toBeNull();
    expect((await me(user)).avatar).toBeNull();
  });

  it("accepts every avatar on the list", async () => {
    const user = await createTestUser();
    for (const avatar of AVATARS) {
      expect((await update(user, { avatar })).status, avatar).toBe(200);
    }
  });

  it("refuses a name that isn't on the list, and changes nothing", async () => {
    const user = await createTestUser();
    await update(user, { avatar: "sun" });

    for (const avatar of ["owl", "", "SUN", 3, ["sun"], { name: "sun" }]) {
      const res = await update(user, { avatar });
      expect(res.status, JSON.stringify(avatar)).toBe(400);
    }
    expect((await me(user)).avatar).toBe("sun");
  });

  it("changes only what's sent", async () => {
    const user = await createTestUser();
    await update(user, { baseLanguage: "es" });

    await update(user, { avatar: "leaf" });
    expect(await me(user)).toMatchObject({ avatar: "leaf", base_language: "es" });

    await update(user, { baseLanguage: "en" });
    expect(await me(user)).toMatchObject({ avatar: "leaf", base_language: "en" });
  });

  it("refuses a request with nothing to change", async () => {
    const user = await createTestUser();
    const res = await update(user, {});
    expect(res.status).toBe(400);
  });

  it("is returned when logging in", async () => {
    const user = await createTestUser();
    await update(user, { avatar: "globe" });

    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: user.email, password: user.password });

    expect(res.body.user.avatar).toBe("globe");
  });
});
