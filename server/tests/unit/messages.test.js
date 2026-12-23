import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { body } from "express-validator";
import { describe, expect, it, vi } from "vitest";
import { apiMessage, MESSAGES } from "../../src/config/messages.js";
import { validate } from "../../src/middleware/validate.js";

const sourceFiles = (dir) =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? sourceFiles(path) : path.endsWith(".js") ? [path] : [];
  });

// Every code the server sends: apiMessage("…"), withMessage("…"),
// { code: "…" }, new IrisError(status, "…"), the limiters' codes, the
// lesson errors [status, "…"] and the session errors of middleware/auth.js.
const usedCodes = () => {
  const patterns = [
    /apiMessage\("([a-z_]+)"/g,
    /withMessage\("([a-z_]+)"\)/g,
    /code: "([a-z_]+)"/g,
    /new IrisError\(\d+, "([a-z_]+)"/g,
    /limiter\(\s*\d+,\s*\d+,\s*"([a-z_]+)"/g,
    /error: \[\d+, "([a-z_]+)"\]/g,
  ];
  // Other files return { error: "…" } codes of their own (signupModel.js).
  const sessionErrors = /return \{ error: "([a-z_]+)" \}/g;
  const codes = new Set();
  for (const file of sourceFiles(join(import.meta.dirname, "../../src"))) {
    const text = readFileSync(file, "utf8");
    const filePatterns = file.endsWith(join("middleware", "auth.js"))
      ? [...patterns, sessionErrors]
      : patterns;
    for (const pattern of filePatterns) {
      for (const [, code] of text.matchAll(pattern)) codes.add(code);
    }
  }
  return codes;
};

describe("API messages", () => {
  it("answers with the code and its English text", () => {
    expect(apiMessage("login_failed")).toEqual({
      code: "login_failed",
      message: "Invalid email or password",
    });
  });

  it("fills placeholders and sends them as params", () => {
    expect(apiMessage("iris_message_too_long", { max: 500 })).toEqual({
      code: "iris_message_too_long",
      message: "Messages can be up to 500 characters",
      params: { max: 500 },
    });
  });

  it("leaves a placeholder without a value as it is", () => {
    expect(apiMessage("iris_daily_limit", {}).message).toContain("{limit}");
  });

  it("throws on an unknown code", () => {
    expect(() => apiMessage("no_such_code")).toThrow(/no_such_code/);
  });

  it("has a text for every code the server uses", () => {
    const codes = [...usedCodes()];
    // A sample from each kind of use, so a broken pattern can't pass empty.
    expect(codes).toEqual(
      expect.arrayContaining([
        "login_failed",
        "email_required",
        "iris_message_too_long",
        "iris_busy",
        "too_many_accounts",
        "lesson_locked",
        "session_invalid",
      ]),
    );
    expect(codes.filter((code) => !(code in MESSAGES))).toEqual([]);
  });

  it("uses lowercase snake_case codes", () => {
    expect(Object.keys(MESSAGES).filter((code) => !/^[a-z]+(_[a-z]+)*$/.test(code))).toEqual([]);
  });
});

describe("validate", () => {
  const check = async (chain, value) => {
    const req = { body: { field: value } };
    await chain.run(req);
    const res = { status: vi.fn().mockReturnThis(), json: vi.fn() };
    const next = vi.fn();
    validate(req, res, next);
    return { res, next };
  };

  it("sends the code of the rule that failed, with its text", async () => {
    const { res } = await check(body("field").notEmpty().withMessage("word_required"), "");
    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith(apiMessage("word_required"));
  });

  it("sends the params of a rule with placeholders", async () => {
    const rule = body("field")
      .isLength({ max: 3 })
      .withMessage({ code: "iris_message_too_long", params: { max: 3 } });
    const { res } = await check(rule, "long");
    expect(res.json).toHaveBeenCalledWith(apiMessage("iris_message_too_long", { max: 3 }));
  });

  it("sends invalid_value for a rule without a message", async () => {
    const { res } = await check(body("field").isInt(), "abc");
    expect(res.json).toHaveBeenCalledWith(apiMessage("invalid_value"));
  });

  it("lets a valid request through", async () => {
    const { res, next } = await check(body("field").isInt(), "12");
    expect(next).toHaveBeenCalled();
    expect(res.status).not.toHaveBeenCalled();
  });
});
