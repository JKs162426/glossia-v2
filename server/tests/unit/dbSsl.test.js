import { describe, it, expect, vi, afterEach } from "vitest";

// config/env.js reads the environment once, when it's imported.
const loadConfig = async (env) => {
  vi.resetModules();
  for (const [key, value] of Object.entries(env)) vi.stubEnv(key, value);
  return (await import("../../src/config/env.js")).default;
};

afterEach(() => vi.unstubAllEnvs());

describe("database TLS", () => {
  it("is off without DB_SSL_CA or DB_SSL (a local MySQL)", async () => {
    const config = await loadConfig({ DB_SSL_CA: "", DB_SSL: "" });
    expect(config.db.ssl).toBeUndefined();
  });

  it("verifies a private CA from DB_SSL_CA, with \\n escapes (Aiven)", async () => {
    const config = await loadConfig({ DB_SSL_CA: "-----BEGIN CERTIFICATE-----\\nABC\\n-----END CERTIFICATE-----", DB_SSL: "" });
    expect(config.db.ssl).toEqual({
      ca: "-----BEGIN CERTIFICATE-----\nABC\n-----END CERTIFICATE-----",
      rejectUnauthorized: true,
      minVersion: "TLSv1.2",
    });
  });

  it("verifies a public certificate with DB_SSL=true (TiDB Cloud)", async () => {
    const config = await loadConfig({ DB_SSL_CA: "", DB_SSL: "true" });
    expect(config.db.ssl).toEqual({ rejectUnauthorized: true, minVersion: "TLSv1.2" });
  });
});
