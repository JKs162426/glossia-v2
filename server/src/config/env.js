import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";

const isTest = process.env.NODE_ENV === "test";

// Tests read only server/.env.test, never .env, so they can't pick up the
// real database. Paths are resolved from this file, not the working directory.
dotenv.config({
  path: path.resolve(
    path.dirname(fileURLToPath(import.meta.url)),
    "../..",
    isTest ? ".env.test" : ".env",
  ),
  quiet: true,
});

// Fail fast: the API must never start with missing secrets (e.g. an
// undefined JWT_SECRET would make every token trivially forgeable).
const required = [
  "DB_HOST",
  "DB_USER",
  "DB_NAME",
  "JWT_SECRET",
];
const missing = required.filter((key) => !process.env[key]);
if (missing.length) {
  console.error(`Missing required env vars: ${missing.join(", ")}`);
  process.exit(1);
}

// Integration tests create and wipe data; refuse anything but a *_test database.
if (isTest && !/_test$/.test(process.env.DB_NAME)) {
  console.error(`Tests must use a database ending in "_test" (got "${process.env.DB_NAME}")`);
  process.exit(1);
}

const isProd = process.env.NODE_ENV === "production";

if (isProd && process.env.JWT_SECRET.length < 32) {
  console.error("JWT_SECRET must be at least 32 characters in production");
  process.exit(1);
}

// Password reset links go out by email, so production can't run without an
// SMTP provider (Brevo). Elsewhere emails stay in a local outbox.
const mailRequired = ["SMTP_HOST", "SMTP_USER", "SMTP_PASS", "MAIL_FROM"];
const missingMail = mailRequired.filter((key) => !process.env[key]);
if (isProd && missingMail.length) {
  console.error(`Missing required env vars for email: ${missingMail.join(", ")}`);
  process.exit(1);
}
const smtpPort = Number(process.env.SMTP_PORT) || 587;

// On Render the app is served from one origin; Render provides its public URL.
const publicUrl = process.env.RENDER_EXTERNAL_URL;

// Managed MySQL needs TLS. Two ways to turn it on:
// - DB_SSL_CA: a private CA certificate (Aiven). "\n" escapes are accepted
//   so it can be pasted on a single line.
// - DB_SSL=true: a server with a public certificate (TiDB Cloud), checked
//   against the system's trusted CAs.
// Either way the certificate is verified; TLS 1.2 is the oldest allowed.
const sslCa = process.env.DB_SSL_CA?.replace(/\\n/g, "\n");
const dbSsl = sslCa
  ? { ca: sslCa, rejectUnauthorized: true, minVersion: "TLSv1.2" }
  : process.env.DB_SSL === "true"
    ? { rejectUnauthorized: true, minVersion: "TLSv1.2" }
    : undefined;

// A whole number from the environment, for limits. Unset → `fallback`;
// anything that isn't a whole number from `min` to `max` (text, decimals,
// negatives, huge values) → `fallback`, with a warning, so a typo can never
// remove a limit.
export function limitFromEnv(name, fallback, { min = 0, max }, env = process.env) {
  const raw = env[name];
  if (raw === undefined || raw.trim() === "") return fallback;
  const value = Number(raw.trim());
  if (/^\d+$/.test(raw.trim()) && value >= min && value <= max) return value;
  console.warn(`${name}="${raw}" isn't a whole number from ${min} to ${max}; using ${fallback}`);
  return fallback;
}

// Requests per minute per IP to the whole API (middleware/rateLimit.js).
// The e2e tests all come from one IP, so they may raise it; anywhere else
// the variable is ignored and the limit stays.
export const apiLimitFor = ({ isTest, env }) =>
  isTest ? limitFromEnv("TEST_API_RATE_LIMIT", 300, { min: 1, max: 100_000 }, env) : 300;

const GEMINI_MODEL_PATTERN = /^[a-z0-9][a-z0-9.-]{0,63}$/;
const geminiModel = process.env.GEMINI_MODEL?.trim();
if (geminiModel && !GEMINI_MODEL_PATTERN.test(geminiModel)) {
  console.warn(`GEMINI_MODEL="${geminiModel}" isn't a model name; using gemini-3.7-flash`);
}

const config = {
  isProd,
  isTest,
  port: Number(process.env.PORT) || 3000,
  // How many reverse proxies sit in front of the app. req.ip (and so the
  // rate limiter) is only the real client IP when this matches the host.
  trustProxyHops: Number(process.env.TRUST_PROXY_HOPS) || 1,
  apiRateLimit: apiLimitFor({ isTest, env: process.env }),
  clientUrl: process.env.CLIENT_URL || publicUrl || "http://localhost:5173",
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "7d",
  db: {
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    ssl: dbSsl,
  },
  google: {
    clientID: process.env.GOOGLE_CLIENT_ID,
    clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    callbackURL:
      process.env.GOOGLE_CALLBACK_URL ||
      `${publicUrl || "http://localhost:3000"}/api/auth/google/callback`,
  },
  // Optional: where failures (e.g. an email that couldn't be sent) are
  // reported, so the owner gets an alert. services/errorReporter.js
  sentryDsn: process.env.SENTRY_DSN?.trim() || undefined,
  mail: {
    from: process.env.MAIL_FROM || "Glossia <no-reply@localhost>",
    // null: no provider configured, emails go to the outbox (mailer.js).
    smtp: process.env.SMTP_HOST
      ? {
          host: process.env.SMTP_HOST,
          port: smtpPort,
          // 465 is TLS from the start; 587 and 2525 upgrade with STARTTLS.
          secure: smtpPort === 465,
          requireTLS: smtpPort !== 465,
          auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
        }
      : null,
    // The e2e tests read the emails the server "sent" from this file.
    outboxFile: process.env.MAIL_OUTBOX_FILE,
  },
  // Iris, the AI tutor, answers with Google Gemini. Without a key the API
  // still starts and the Iris page says she isn't available yet.
  gemini: {
    apiKey: process.env.GEMINI_API_KEY?.trim() || undefined,
    model:
      geminiModel && GEMINI_MODEL_PATTERN.test(geminiModel) ? geminiModel : "gemini-3.7-flash",
    // Calls to Gemini per learner per day. 0 turns Iris off for everyone.
    dailyLimit: limitFromEnv("IRIS_DAILY_LIMIT", 30, { max: 1000 }),
    // Calls per day for the whole app, all learners together: keeps the
    // project inside its Gemini quota (and its bill). Set it to the quota
    // shown in Google AI Studio.
    projectDailyLimit: limitFromEnv("IRIS_PROJECT_DAILY_LIMIT", 200, { max: 100_000 }),
    // Seconds a learner waits between two questions: a burst (a script, a
    // double send) can't fire several calls at once.
    minIntervalSeconds: limitFromEnv("IRIS_MIN_INTERVAL_SECONDS", 3, { max: 3600 }),
    // Questions per learner per minute, in each server process.
    perMinute: limitFromEnv("IRIS_PER_MINUTE", 10, { min: 1, max: 60 }),
  },
};

config.googleEnabled = Boolean(
  config.google.clientID && config.google.clientSecret,
);

export default config;
