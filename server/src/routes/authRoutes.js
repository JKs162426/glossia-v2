import express from "express";
import passport from "passport";
import config from "../config/env.js";
import {
  register,
  verifyEmail,
  resendConfirmation,
  login,
  logout,
  getMe,
  getSession,
  googleCallback,
  forgotPassword,
  resetPassword,
} from "../controllers/authController.js";
import {
  registerValidators,
  verifyEmailValidators,
  loginValidators,
  forgotPasswordValidators,
  resetPasswordValidators,
} from "../middleware/validators.js";
import { validate } from "../middleware/validate.js";
import {
  loginLimiter,
  registerLimiter,
  signupEmailLimiter,
  verifyEmailLimiter,
  resendConfirmationLimiter,
  forgotPasswordLimiter,
  forgotPasswordEmailLimiter,
  resetPasswordLimiter,
} from "../middleware/rateLimit.js";
import authMiddleware from "../middleware/auth.js";

const router = express.Router();

// Email/password auth. Signing up sends an email to confirm; the account is
// created when its link is opened (verify-email).
router.post(
  "/register",
  registerLimiter,
  registerValidators,
  validate,
  signupEmailLimiter,
  register,
);
router.post("/verify-email", verifyEmailValidators, validate, verifyEmailLimiter, verifyEmail);
router.post(
  "/resend-confirmation",
  resendConfirmationLimiter,
  loginValidators,
  validate,
  signupEmailLimiter,
  resendConfirmation,
);
router.post("/login", loginLimiter, loginValidators, validate, login);
router.post("/logout", logout);
router.get("/me", authMiddleware, getMe);
router.get("/session", getSession);

// Password reset
router.post(
  "/forgot-password",
  forgotPasswordLimiter,
  forgotPasswordValidators,
  validate,
  forgotPasswordEmailLimiter,
  forgotPassword,
);
router.post(
  "/reset-password",
  resetPasswordValidators,
  validate,
  resetPasswordLimiter,
  resetPassword,
);

// Google OAuth
const googleFailure = `${config.clientUrl}/login?error=google`;

router.get("/google", (req, res, next) => {
  if (!config.googleEnabled) return res.redirect(googleFailure);
  passport.authenticate("google", { scope: ["profile", "email"] })(
    req,
    res,
    next,
  );
});

// Any failure (cancelled consent, bad state, expired code, Google outage)
// sends the user back to the login page instead of an error response.
router.get("/google/callback", (req, res, next) => {
  if (!config.googleEnabled) return res.redirect(googleFailure);
  passport.authenticate("google", { session: false }, (err, user) => {
    if (err) console.error("Google sign-in failed:", err.message);
    if (err || !user) return res.redirect(googleFailure);
    req.user = user;
    googleCallback(req, res);
  })(req, res, next);
});

export default router;
