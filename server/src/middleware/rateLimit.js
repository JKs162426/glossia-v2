import config from "../config/env.js";
import { rateLimit } from "express-rate-limit";
import { apiMessage } from "../config/messages.js";

// `code` is the message the 429 carries (config/messages.js).
const limiter = (windowMinutes, limit, code) =>
  rateLimit({
    windowMs: windowMinutes * 60 * 1000,
    limit,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: apiMessage(code),
  });

// Brute-force protection on credentials; successful logins don't count.
export const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: apiMessage("too_many_logins"),
});

// Deleting the account asks for the password: same protection as login, so
// someone with a stolen session can't guess it.
export const deleteAccountLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: apiMessage("too_many_attempts"),
});

// Every request sends an email, so it's limited per IP and per address:
// nobody can flood someone's inbox with reset links from many IPs.
export const forgotPasswordLimiter = limiter(15, 5, "too_many_requests_wait");
export const forgotPasswordEmailLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 3,
  // After the validators, so the address is already trimmed and lowercased.
  keyGenerator: (req) => req.body.email,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: apiMessage("too_many_email_requests"),
});

// The token is 256 random bits, so this isn't about guessing it: it caps the
// bcrypt work (cost 12) of failed attempts. It runs after validation, so
// malformed tokens (rejected for free) don't count, and successful resets
// need a real token, which forgot-password already limits.
export const resetPasswordLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: apiMessage("too_many_attempts"),
});

// Signing up and asking for a new confirmation link both send an email:
// 3 per hour per address, like forgot-password, so nobody can flood an
// inbox. A separate counter from forgot-password's.
export const signupEmailLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 3,
  // After the validators, so the address is already trimmed and lowercased.
  keyGenerator: (req) => req.body.email,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: apiMessage("too_many_emails"),
});

// A new confirmation link checks the password, like logging in: per IP here,
// and per address with signupEmailLimiter.
export const resendConfirmationLimiter = limiter(15, 5, "too_many_requests_wait");

// The token is 256 random bits; this only caps the work of failed attempts.
export const verifyEmailLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: apiMessage("too_many_attempts"),
});

export const registerLimiter = limiter(60, 10, "too_many_accounts");

export const apiLimiter = limiter(1, config.apiRateLimit, "too_many_requests");

// Each message to Iris is a call to Gemini. A first, quick limit per learner
// (after auth, so people behind one network don't share it), kept in each
// server process's memory. The limits that must hold across instances (the
// daily ones and the spacing between questions) are reserved in the
// database (irisQuotaModel.js). Same 429 shape as those.
export const irisLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: config.gemini.perMinute,
  keyGenerator: (req) => `user-${req.user.id}`,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  handler: (req, res) => res.status(429).json(apiMessage("iris_rate_limit")),
});
