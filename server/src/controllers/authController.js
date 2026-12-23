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
import { sendMail } from "../services/mailer.js";
import { redact, reportError } from "../services/errorReporter.js";
import { readSession } from "../middleware/auth.js";
import { apiMessage } from "../config/messages.js";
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

// Compared against when the email doesn't exist, so a failed login takes the
// same time either way and can't be used to discover registered emails.
const DUMMY_HASH = bcrypt.hashSync("glossia-timing-guard", BCRYPT_ROUNDS);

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
    return res.status(409).json(apiMessage("username_taken"));
  }

  // The same answer whether the email is new or already has an account, so
  // it can't be used to find out which emails are registered.
  res.status(202).json(apiMessage("signup_sent"));
  await afterAnswer("Sign-up", () => startSignup({ username, email, password, baseLanguage }));
};

// Opens the account of the emailed link and signs the learner in.
export const verifyEmail = async (req, res) => {
  const { userId, error } = await confirmSignup(req.body.token);
  if (error === "invalid") return res.status(400).json(apiMessage("signup_link_invalid"));
  if (error === "email_taken") {
    return res.status(400).json(apiMessage("email_has_account"));
  }
  if (error === "username_taken") {
    return res.status(409).json(apiMessage("username_taken_before_confirm"));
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
    return res.status(403).json(apiMessage("email_not_confirmed"));
  }
  if (!user) return res.status(401).json(apiMessage("login_failed"));

  setAuthCookie(res, user);
  res.json({ user: publicUser(user) });
};

// A new confirmation link, from the login page. It needs the sign-up's
// password, like logging in, so nobody else can send it.
export const resendConfirmation = async (req, res) => {
  const { email, password } = req.body;
  const { signup } = await checkPassword(email, password);
  if (!signup) return res.status(401).json(apiMessage("login_failed"));

  const token = await renewPendingSignup(signup.id);
  try {
    await sendConfirmation({ email, username: signup.username, token });
  } catch (err) {
    // The mailer logged and reported it, without the address.
    if (!err.reported) throw err;
    return res.status(503).json(apiMessage("email_not_sent"));
  }
  res.status(202).json(apiMessage("confirmation_resent"));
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
  res.json(apiMessage("logged_out"));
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
  res.status(202).json(apiMessage("reset_link_sent"));
  await afterAnswer("Password reset", () => sendResetLink(req.body.email));
};

// One-use link: sets the new password and logs out every device (the
// browser that used it included, so it signs in with the new password).
export const resetPassword = async (req, res) => {
  const { token, password } = req.body;
  // Hashed only for a valid token: bcrypt is slow on purpose, and made-up
  // tokens shouldn't be able to keep the server busy.
  const userId = await resetPasswordWithToken(token, () => bcrypt.hash(password, BCRYPT_ROUNDS));
  if (!userId) return res.status(400).json(apiMessage("reset_link_invalid"));

  clearAuthCookie(res);
  res.json(apiMessage("password_updated"));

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
    return res.status(401).json(apiMessage("account_gone"));
  }
  res.json({ user: publicUser(user) });
};
