import { RESET_TTL_MINUTES } from "../models/passwordResetModel.js";
import { SIGNUP_TTL_HOURS } from "../models/signupModel.js";

// Each email has a `type`, which is all a failure report says about it
// (mailer.js): never the address or the link.

// Usernames are only letters, numbers and underscores (validators.js and
// passport.js), so they're safe to put in the HTML as they are.
const button = (link, label) =>
  `<a href="${link}" style="display:inline-block;background:#0e7490;color:#fff;padding:10px 18px;border-radius:8px;text-decoration:none;font-weight:600">${label}</a>`;

const layout = (paragraphs) =>
  `<div style="font-family:system-ui,sans-serif;font-size:16px;line-height:1.5;color:#1f2937;max-width:480px">
${paragraphs.map((p) => `<p>${p}</p>`).join("\n")}
<p style="color:#6b7280;font-size:13px">Glossia</p>
</div>`;

export const passwordResetEmail = ({ to, username, link }) => ({
  type: "password_reset",
  to,
  subject: "Reset your Glossia password",
  text: [
    `Hi ${username},`,
    `Someone asked to reset the password of your Glossia account. To choose a new one, open this link (it works once, for ${RESET_TTL_MINUTES} minutes):`,
    link,
    "If it wasn't you, ignore this email: your password stays the same.",
  ].join("\n\n"),
  html: layout([
    `Hi ${username},`,
    `Someone asked to reset the password of your Glossia account. The link works once, for ${RESET_TTL_MINUTES} minutes.`,
    button(link, "Choose a new password"),
    "If it wasn't you, ignore this email: your password stays the same.",
  ]),
});

export const passwordChangedEmail = ({ to, username, forgotLink }) => ({
  type: "password_changed",
  to,
  subject: "Your Glossia password was changed",
  text: [
    `Hi ${username},`,
    "The password of your Glossia account was just changed, and every device was logged out.",
    `If it wasn't you, reset it right away: ${forgotLink}`,
  ].join("\n\n"),
  html: layout([
    `Hi ${username},`,
    "The password of your Glossia account was just changed, and every device was logged out.",
    `If it wasn't you, <a href="${forgotLink}">reset it right away</a>.`,
  ]),
});

export const confirmEmail = ({ to, username, link }) => ({
  type: "signup_confirmation",
  to,
  subject: "Confirm your email for Glossia",
  text: [
    `Hi ${username},`,
    `To finish creating your Glossia account, open this link (it works for ${SIGNUP_TTL_HOURS} hours):`,
    link,
    "If you didn't sign up for Glossia, ignore this email: no account is created.",
  ].join("\n\n"),
  html: layout([
    `Hi ${username},`,
    `To finish creating your Glossia account, confirm your email. The link works for ${SIGNUP_TTL_HOURS} hours.`,
    button(link, "Confirm my email"),
    "If you didn't sign up for Glossia, ignore this email: no account is created.",
  ]),
});

// Someone signed up with an email that already has an account. Sign-up
// answers the same either way, so this email is how the owner finds out.
export const signupAttemptEmail = ({ to, username, hasPassword, loginLink, forgotLink }) => {
  const how = hasPassword
    ? "If it was you, you already have an account: log in, or reset your password if you forgot it."
    : "If it was you, you already have an account: log in with Google.";
  return {
    type: "signup_attempt",
    to,
    subject: "Someone tried to sign up with your email",
    text: [
      `Hi ${username},`,
      "Someone just tried to create a Glossia account with this email.",
      how,
      `Log in: ${loginLink}`,
      ...(hasPassword ? [`Reset your password: ${forgotLink}`] : []),
      "If it wasn't you, ignore this email: nothing changed in your account.",
    ].join("\n\n"),
    html: layout([
      `Hi ${username},`,
      "Someone just tried to create a Glossia account with this email.",
      how,
      hasPassword
        ? `<a href="${loginLink}">Log in</a> · <a href="${forgotLink}">Reset your password</a>`
        : `<a href="${loginLink}">Log in</a>`,
      "If it wasn't you, ignore this email: nothing changed in your account.",
    ]),
  };
};
