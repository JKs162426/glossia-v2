import { describe, it, expect, vi, afterEach } from "vitest";
import { apiLimitFor } from "../../src/config/env.js";

afterEach(() => vi.restoreAllMocks());

describe("The API's requests per minute", () => {
  it("can be raised for the e2e tests", () => {
    expect(apiLimitFor({ isTest: true, env: { TEST_API_RATE_LIMIT: "3000" } })).toBe(3000);
  });

  it("stay at 300 outside the tests, whatever the environment says", () => {
    expect(apiLimitFor({ isTest: false, env: { TEST_API_RATE_LIMIT: "3000" } })).toBe(300);
    expect(apiLimitFor({ isTest: false, env: {} })).toBe(300);
  });

  it("stay at 300 in the tests when unset, zero or not a number", () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    for (const value of [undefined, "", "0", "abc"]) {
      expect(apiLimitFor({ isTest: true, env: { TEST_API_RATE_LIMIT: value } }), value).toBe(300);
    }
  });
});
