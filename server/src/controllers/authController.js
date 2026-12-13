import bcrypt from "bcryptjs";
import config from "../config/env.js";
import {
  findUserByEmail,
  findUserById,
  revokeSessions,
  usernameExists,
} from "../models/userModel.js";
import {
  setAuthCookie,
  clearAuthCookie,
  publicUser,
  tokenFrom,
  verifyToken,
} from "../utils/authToken.js";
import { createPasswordReset, resetPasswordWithToken } from "../models/passwordResetModel.js";
import {
  confirmSignup,
  createPendingSignup,
  findLatestPendingSignup,
  renewPendingSignup,
} from "../models/signupModel.js";
import { INVALID_RESET_LINK } from "../middleware/validators.js";
import { sendMail } from "../services/mailer.js";
import { redact, reportError } from "../services/errorReporter.js";
import { readSession } from "../middleware/auth.js";
import {
  confirmEmail,
  passwordChangedEmail,
  passwordResetEmail,
  signupAttemptEmail,
} from "../services/emails.js";

const BCRYPT_ROUNDS = 12;

// Work done after the answer was sent (emails, mostly): a failure can't
// reach the user, so it's logged and reported for the owner. The mailer
// already reports its own failures (err.reported), so each is reported once.
const afterAnswer = async (what, work) => {
  try {
    await work();
  } catch (err) {
    if (err.reported) return;
    console.error(`${what} failed: ${redact(err.message)}`);
    await reportError(`${what} failed`, { error: err });
  }
};

export const FORGOT_PASSWORD_MESSAGE =
  "If there's an account with that email, we've sent it a link to choose a new password.";

// Compared against when the email doesn't exist, so a failed login takes the
// same time either way and can't be used to discover registered emails.
const DUMMY_HASH = bcrypt.hashSync("glossia-timing-guard", BCRYPT_ROUNDS);

// Sign-up answers this whether the email is new or already has an account,
// so it can't be used to find out which emails are registered.
export const SIGNUP_MESSAGE =
  "Check your email: we sent a link to finish creating your account.";

export const INVALID_SIGNUP_LINK =
  "This link is invalid or has expired. Sign up again to get a new one.";

export const EMAIL_NOT_SENT = "We couldn't send the email right now. Try again in a few minutes.";

export const EMAIL_NOT_CONFIRMED =
  "Confirm your email to log in. Open the link we sent you, or ask for a new one.";

const sendConfirmation = async ({ email, username, token }) => {
  // In the fragment (#), like reset links: never sent to a server or logged.
  const link = `${config.clientUrl}/verify-email#token=${token}`;
  await sendMail(confirmEmail({ to: email, username, link }));
};

// A new email gets a link to confirm it; the account is created when it's
// opened (confirmSignup). An email with an account gets a "someone tried to
// sign up" message instead, and no account or sign-up is made.
const startSignup = async ({ username, email, password, baseLanguage }) => {
  const user = await findUserByEmail(email);
  if (user) {
    await sendMail(
      signupAttemptEmail({
        to: user.email,
        username: user.username,
        hasPassword: Boolean(user.password),
        loginLink: `${config.clientUrl}/login`,
        forgotLink: `${config.clientUrl}/forgot-password`,
      }),
    );
    return;
  }
  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
  const token = await createPendingSignup({ username, email, passwordHash, baseLanguage });
  await sendConfirmation({ email, username, token });
};

// Usernames are public, so a taken one is said plainly. Everything about the
// email happens after the answer, so neither its content nor its timing
// says whether the email has an account.
export const register = async (req, res) => {
  const { username, email, password, baseLanguage = "en" } = req.body;
  if (await usernameExists(username)) {
    return res.status(409).json({ message: "Username already taken" });
  }

  res.status(202).json({ message: SIGNUP_MESSAGE });
  await afterAnswer("Sign-up", () => startSignup({ username, email, password, baseLanguage }));
};

// Opens the account of the emailed link and signs the learner in.
export const verifyEmail = async (req, res) => {
  const { userId, error } = await confirmSignup(req.body.token);
  if (error === "invalid") return res.status(400).json({ message: INVALID_SIGNUP_LINK });
  if (error === "email_taken") {
    return res.status(400).json({ message: "This email already has an account. Log in instead." });
  }
  if (error === "username_taken") {
    return res.status(409).json({
      message: "Someone took that username before you confirmed. Sign up again with another one.",
    });
  }

  const user = await findUserById(userId);
  setAuthCookie(res, user);
  res.json({ user: publicUser(user) });
};

// The password a login or a resend is checked against: the account's, or,
// for an email without one, its latest sign-up's. Always one bcrypt compare,
// so the timing doesn't say which. DUMMY_HASH's plain text is public, so a
// match on it must never count.
const checkPassword = async (email, password) => {
  const user = await findUserByEmail(email);
  const signup = user ? null : await findLatestPendingSignup(email);
  const hash = user ? user.password : signup?.password_hash;
  const isMatch = await bcrypt.compare(password, hash || DUMMY_HASH);
  return { user: isMatch && user?.password ? user : null, signup: isMatch && signup ? signup : null };
};

export const login = async (req, res) => {
  const { email, password } = req.body;
  // Unknown emails and Google accounts (no password) get the same answer as
  // a wrong password, so neither reveals the email.
  const { user, signup } = await checkPassword(email, password);

  // Only someone with the sign-up's password learns the email isn't confirmed.
  if (signup) {
    return res.status(403).json({ message: EMAIL_NOT_CONFIRMED, code: "email_not_confirmed" });
  }
  if (!user) return res.status(401).json({ message: "Invalid email or password" });

  setAuthCookie(res, user);
  res.json({ user: publicUser(user) });
};

// A new confirmation link, from the login page. It needs the sign-up's
// password, like logging in, so nobody else can send it.
export const resendConfirmation = async (req, res) => {
  const { email, password } = req.body;
  const { signup } = await checkPassword(email, password);
  if (!signup) return res.status(401).json({ message: "Invalid email or password" });

  const token = await renewPendingSignup(signup.id);
  try {
    await sendConfirmation({ email, username: signup.username, token });
  } catch (err) {
    // The mailer logged and reported it, without the address.
    if (!err.reported) throw err;
    return res.status(503).json({ message: EMAIL_NOT_SENT });
  }
  res.status(202).json({ message: "We sent you a new link. Check your email." });
};

// Bumps the user's token_version so this token, and every other one issued
// before it (other devices, a copied cookie), stops working. A missing,
// forged or already revoked token has nothing to revoke: the cookie is
// cleared all the same.
export const logout = async (req, res) => {
  const token = tokenFrom(req);
  let payload = null;
  if (token) {
    try {
      payload = verifyToken(token);
    } catch {
      // Expired or forged.
    }
  }
  if (payload) await revokeSessions(payload.id, payload.ver ?? 0);

  clearAuthCookie(res);
  res.json({ message: "Logged out" });
};

const sendResetLink = async (email) => {
  const user = await findUserByEmail(email);
  if (!user) return;
  const token = await createPasswordReset(user.id);
  // In the fragment (#), not the query: browsers never send it to a server,
  // so the token stays out of access logs and Referer headers.
  const link = `${config.clientUrl}/reset-password#token=${token}`;
  await sendMail(passwordResetEmail({ to: user.email, username: user.username, link }));
};

// The answer goes out before looking anything up, so neither its content nor
// its timing tells whether the email has an account. Google accounts get a
// link too: it lets them add a password.
export const forgotPassword = async (req, res) => {
  res.status(202).json({ message: FORGOT_PASSWORD_MESSAGE });
  await afterAnswer("Password reset", () => sendResetLink(req.body.email));
};

// One-use link: sets the new password and logs out every device (the
// browser that used it included, so it signs in with the new password).
export const resetPassword = async (req, res) => {
  const { token, password } = req.body;
  // Hashed only for a valid token: bcrypt is slow on purpose, and made-up
  // tokens shouldn't be able to keep the server busy.
  const userId = await resetPasswordWithToken(token, () => bcrypt.hash(password, BCRYPT_ROUNDS));
  if (!userId) return res.status(400).json({ message: INVALID_RESET_LINK });

  clearAuthCookie(res);
  res.json({ message: "Password updated" });

  await afterAnswer("Password changed email", async () => {
    const user = await findUserById(userId);
    const forgotLink = `${config.clientUrl}/forgot-password`;
    await sendMail(passwordChangedEmail({ to: user.email, username: user.username, forgotLink }));
  });
};

export const googleCallback = (req, res) => {
  setAuthCookie(res, req.user);
  // No token in the URL: it would end up in browser history and server logs.
  res.redirect(`${config.clientUrl}/auth/callback`);
};

// Who's signed in, if anyone: always 200, with `user: null` when there's no
// valid session. The app asks this on every start, so a visitor who isn't
// signed in doesn't get a 401 (an error in the browser console). /me stays
// for routes and tests that need a 401.
export const getSession = async (req, res) => {
  res.set("Cache-Control", "no-store");
  const session = await readSession(req);
  const user = session.user && (await findUserById(session.user.id));
  // A cookie that no longer works is removed, like a 401 from /me would.
  if (!user && tokenFrom(req)) clearAuthCookie(res);
  res.json({ user: user ? publicUser(user) : null });
};

export const getMe = async (req, res) => {
  const user = await findUserById(req.user.id);
  if (!user) {
    clearAuthCookie(res);
    return res.status(401).json({ message: "Account no longer exists" });
  }
  res.json({ user: publicUser(user) });
};
