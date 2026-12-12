import crypto from "node:crypto";
import config from "../config/env.js";

// Reports failures to an error tracker (Sentry) so the owner gets an alert,
// with no SDK: an SDK also sends console logs, request data and the like,
// where an email address or a link could slip in. Here every event holds
// only what's written below, and every text goes through redact() first.
// Without SENTRY_DSN (development, tests) nothing is sent.

// https://<public key>@<host>/<project id>, as Sentry shows it.
export const parseDsn = (dsn) => {
  try {
    const url = new URL(dsn);
    const projectId = url.pathname.replace(/^\/+|\/+$/g, "");
    if (url.protocol !== "https:" || !url.username || !/^\d+$/.test(projectId)) return null;
    return { key: url.username, endpoint: `https://${url.host}/api/${projectId}/envelope/` };
  } catch {
    return null;
  }
};

// Takes out what could identify a person or open an account: links (reset
// and confirmation links carry tokens), email addresses and long tokens.
export const redact = (text) =>
  String(text ?? "")
    .replace(/https?:\/\/\S+/g, "[link]")
    .replace(/[^\s<>"'(),;:@]+@[^\s<>"'(),;:@]+\.[^\s<>"'(),;:@]+/g, "[email]")
    .replace(/[A-Za-z0-9_-]{32,}/g, "[token]")
    .slice(0, 500);

// `send` is fetch, and `log` console.error, unless a test passes its own.
export const createReporter = ({
  dsn,
  environment,
  send = fetch,
  log = (...args) => console.error(...args),
}) => {
  const target = dsn ? parseDsn(dsn) : null;
  if (dsn && !target) log("SENTRY_DSN isn't a valid Sentry DSN: errors won't be reported.");

  // `message` groups the events in Sentry (with `fingerprint`, if given);
  // `tags` are short labels to filter by, like the email type.
  return async function report(message, { error, tags = {}, fingerprint } = {}) {
    if (!target) return;
    const eventId = crypto.randomUUID().replaceAll("-", "");
    const details = error && {
      type: error.name || "Error",
      value: redact(error.message),
      // nodemailer's: e.g. ETIMEDOUT, "AUTH", 535. Never the response text.
      code: error.code,
      command: error.command,
      responseCode: error.responseCode,
    };
    const event = {
      event_id: eventId,
      timestamp: Date.now() / 1000,
      platform: "node",
      level: "error",
      environment,
      message: { formatted: redact(message) },
      tags,
      ...(fingerprint && { fingerprint }),
      ...(details && {
        exception: { values: [{ type: details.type, value: details.value }] },
        extra: { code: details.code, command: details.command, responseCode: details.responseCode },
      }),
    };
    const body = [
      JSON.stringify({ event_id: eventId, sent_at: new Date().toISOString() }),
      JSON.stringify({ type: "event" }),
      JSON.stringify(event),
    ].join("\n");

    // Reporting must never break what it reports on: failures are logged.
    try {
      const res = await send(target.endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/x-sentry-envelope",
          "X-Sentry-Auth": `Sentry sentry_version=7, sentry_key=${target.key}, sentry_client=glossia/1.0`,
        },
        body,
        signal: AbortSignal.timeout(5000),
      });
      if (!res.ok) log(`Error report refused by Sentry: ${res.status}`);
    } catch (err) {
      log(`Error report failed: ${err.message}`);
    }
  };
};

export const reportError = createReporter({
  dsn: config.sentryDsn,
  environment: config.isProd ? "production" : process.env.NODE_ENV || "development",
});
