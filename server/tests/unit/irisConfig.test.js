import { describe, it, expect, vi, afterEach } from "vitest";
import { limitFromEnv } from "../../src/config/env.js";
import { quotaDay } from "../../src/models/irisQuotaModel.js";

// config/env.js reads the environment once, when it's imported.
const loadConfig = async (env) => {
  vi.resetModules();
  for (const [key, value] of Object.entries(env)) vi.stubEnv(key, value);
  return (await import("../../src/config/env.js")).default;
};

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("Iris limits from the environment", () => {
  const limit = (raw) => limitFromEnv("LIMIT", 30, { min: 0, max: 1000 }, { LIMIT: raw });

  it("use the value when it's a whole number in range", () => {
    expect(limit("50")).toBe(50);
    expect(limit(" 7 ")).toBe(7);
    // 0 turns Iris off: no question can be reserved.
    expect(limit("0")).toBe(0);
  });

  it("use the safe default when unset or blank", () => {
    expect(limitFromEnv("LIMIT", 30, { max: 1000 }, {})).toBe(30);
    expect(limit("")).toBe(30);
  });

  it("use the safe default, with a warning, for anything else", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    for (const raw of ["-5", "abc", "2.5", "1e3", "Infinity", "5000", "0x10", "10 requests"]) {
      expect(limit(raw), raw).toBe(30);
    }
    expect(warn).toHaveBeenCalledTimes(8);
  });

  it("are read into the config, with defaults", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const config = await loadConfig({
      IRIS_DAILY_LIMIT: "-1",
      IRIS_PROJECT_DAILY_LIMIT: "500",
      IRIS_MIN_INTERVAL_SECONDS: "",
      IRIS_PER_MINUTE: "0",
      GEMINI_MODEL: "gemini-3.7-flash; DROP",
      GEMINI_API_KEY: "   ",
    });
    expect(config.gemini).toEqual({
      apiKey: undefined,
      model: "gemini-3.7-flash",
      dailyLimit: 30,
      projectDailyLimit: 500,
      minIntervalSeconds: 3,
      perMinute: 10,
    });
    expect(warn).toHaveBeenCalledTimes(3);
  });

  it("accept another valid model name", async () => {
    const config = await loadConfig({ GEMINI_MODEL: "gemini-4-hydrogen" });
    expect(config.gemini.model).toBe("gemini-4-hydrogen");
  });
});

describe("Iris's quota day", () => {
  it("follows Pacific time, when Gemini's quota resets", () => {
    // 07:59 UTC is still the previous day in California (PST, UTC-8)…
    expect(quotaDay(new Date("2026-12-03T07:59:00Z"))).toBe("2026-12-02");
    expect(quotaDay(new Date("2026-12-03T08:00:00Z"))).toBe("2026-12-03");
    // …and summer time (PDT, UTC-7) is handled.
    expect(quotaDay(new Date("2026-07-01T06:59:00Z"))).toBe("2026-06-30");
    expect(quotaDay(new Date("2026-07-01T07:00:00Z"))).toBe("2026-07-01");
  });
});
