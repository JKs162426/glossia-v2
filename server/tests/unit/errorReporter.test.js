import { describe, it, expect, vi } from "vitest";
import { createReporter, parseDsn, redact } from "../../src/services/errorReporter.js";
import { createMailer } from "../../src/services/mailer.js";

const DSN = "https://abc123publickey@o42.ingest.sentry.io/4507";
const ADDRESS = "ana.lopez@example.com";
const TOKEN = "Zq3_k9X-pL2mN7vB4cR8tY1uW6eA0sD5fG3hJ9kQxYz";

// What fetch received: the envelope's three lines, parsed.
const envelopes = (send) =>
  send.mock.calls.map(([url, init]) => ({
    url,
    headers: init.headers,
    raw: init.body,
    lines: init.body.split("\n").map((line) => JSON.parse(line)),
  }));

const fakeSend = () => vi.fn().mockResolvedValue({ ok: true, status: 200 });

describe("parseDsn", () => {
  it("reads the key and the endpoint of a Sentry DSN", () => {
    expect(parseDsn(DSN)).toEqual({
      key: "abc123publickey",
      endpoint: "https://o42.ingest.sentry.io/api/4507/envelope/",
    });
  });

  it("refuses anything else", () => {
    for (const dsn of [
      "",
      "not a url",
      "http://key@o42.ingest.sentry.io/4507",
      "https://o42.ingest.sentry.io/4507",
      "https://key@o42.ingest.sentry.io/abc",
    ]) {
      expect(parseDsn(dsn), dsn).toBeNull();
    }
  });
});

describe("redact", () => {
  it("takes out email addresses, links and long tokens", () => {
    const text = `550 5.1.1 <${ADDRESS}>: Recipient rejected; see https://glossia.dev/reset-password#token=${TOKEN} and ${TOKEN}`;
    const clean = redact(text);
    expect(clean).toBe("550 5.1.1 <[email]>: Recipient rejected; see [link] and [token]");
  });

  it("keeps short codes and the SMTP command", () => {
    expect(redact("Connection timeout (ETIMEDOUT) on CONN")).toBe(
      "Connection timeout (ETIMEDOUT) on CONN",
    );
  });
});

describe("the error reporter", () => {
  it("sends nothing without a DSN", async () => {
    const send = fakeSend();
    await createReporter({ send })("Email failed to send");
    expect(send).not.toHaveBeenCalled();
  });

  it("warns once about a DSN that isn't valid, and sends nothing", async () => {
    const send = fakeSend();
    const log = vi.fn();
    await createReporter({ dsn: "nonsense", send, log })("Email failed to send");
    expect(log).toHaveBeenCalledWith(expect.stringMatching(/SENTRY_DSN isn't a valid/));
    expect(send).not.toHaveBeenCalled();
  });

  it("never throws when Sentry can't be reached", async () => {
    const log = vi.fn();
    const report = createReporter({
      dsn: DSN,
      send: vi.fn().mockRejectedValue(new Error("offline")),
      log,
    });
    await expect(report("Email failed to send")).resolves.toBeUndefined();
    expect(log).toHaveBeenCalledWith("Error report failed: offline");
  });
});

describe("a failed email", () => {
  const failingTransport = () => ({
    sendMail: vi.fn().mockRejectedValue(
      Object.assign(new Error(`Mail command failed: 550 <${ADDRESS}> rejected`), {
        code: "EENVELOPE",
        command: "RCPT TO",
        responseCode: 550,
        response: `550 <${ADDRESS}> rejected`,
      }),
    ),
  });

  const resetEmail = {
    type: "password_reset",
    to: ADDRESS,
    subject: "Reset your Glossia password",
    text: `Open https://glossia.dev/reset-password#token=${TOKEN}`,
    html: `<a href="https://glossia.dev/reset-password#token=${TOKEN}">Reset</a>`,
  };

  it("is reported once, with its type, and the report holds no address or token", async () => {
    const send = fakeSend();
    const log = vi.fn();
    const report = createReporter({ dsn: DSN, environment: "production", send, log });
    const { sendMail } = createMailer({
      transport: failingTransport(),
      from: "Glossia <x@y.z>",
      report,
      log,
    });

    await expect(sendMail(resetEmail)).rejects.toMatchObject({ reported: true });

    expect(send).toHaveBeenCalledTimes(1);
    const [{ url, headers, raw, lines }] = envelopes(send);
    expect(url).toBe("https://o42.ingest.sentry.io/api/4507/envelope/");
    expect(headers["X-Sentry-Auth"]).toContain("sentry_key=abc123publickey");
    const event = lines[2];
    expect(lines[1]).toEqual({ type: "event" });
    expect(event).toMatchObject({
      level: "error",
      environment: "production",
      message: { formatted: "Email failed to send" },
      tags: { email_type: "password_reset" },
      fingerprint: ["email-failed", "password_reset"],
      exception: {
        values: [{ type: "Error", value: "Mail command failed: 550 <[email]> rejected" }],
      },
      extra: { code: "EENVELOPE", command: "RCPT TO", responseCode: 550 },
    });
    expect(raw).not.toContain(ADDRESS);
    expect(raw).not.toContain(TOKEN);
    expect(raw).not.toContain("glossia.dev");

    // The log line is redacted too.
    expect(log).toHaveBeenCalledTimes(1);
    expect(log.mock.calls[0][0]).toBe(
      "Email failed to send (password_reset): Mail command failed: 550 <[email]> rejected",
    );
  });

  it("is reported even when it fails in the outbox (no SMTP)", async () => {
    const report = vi.fn();
    const { sendMail } = createMailer({
      transport: null,
      outboxFile: "/no/such/dir/outbox.jsonl",
      report,
      log: vi.fn(),
      quiet: true,
    });

    await expect(sendMail(resetEmail)).rejects.toThrow();
    expect(report).toHaveBeenCalledTimes(1);
    expect(report.mock.calls[0][1].tags).toEqual({ email_type: "password_reset" });
  });
});

describe("the startup check", () => {
  it("logs and reports 'Email is not working' when SMTP fails, without throwing", async () => {
    const report = vi.fn();
    const log = vi.fn();
    const transport = { verify: vi.fn().mockRejectedValue(new Error("Connection timeout")) };
    const { verifyMailer } = createMailer({ transport, report, log });

    await expect(verifyMailer()).resolves.toBe(false);
    expect(log).toHaveBeenCalledWith("Email is not working: Connection timeout");
    expect(report).toHaveBeenCalledTimes(1);
    expect(report.mock.calls[0][0]).toBe("Email is not working");
  });

  it("passes when SMTP answers, and without SMTP", async () => {
    const report = vi.fn();
    const ok = createMailer({ transport: { verify: vi.fn().mockResolvedValue(true) }, report });
    expect(await ok.verifyMailer()).toBe(true);
    expect(await createMailer({ transport: null, report }).verifyMailer()).toBe(true);
    expect(report).not.toHaveBeenCalled();
  });
});
