// Interface text in English. Every key must also be in es.js (a test checks
// both files have the same keys and placeholders). Placeholders look like
// {name}; counts use plural forms: { one: "1 day", other: "{count} days" }.
export default {
  // Shared
  "common.loading": "Loading…",
  "common.sending": "Sending…",
  "common.saving": "Saving…",
  "errors.network": "Couldn't reach the server. Try again.",

  // Navigation (sidebar and the phone's bars)
  "nav.main": "Main",
  "nav.dashboard": "Dashboard",
  "nav.learn": "Learn",
  "nav.iris": "Iris",
  "nav.flashcards": "Flashcards",
  "nav.favorites": "Favorites",
  "nav.account": "Account",
  "nav.logOut": "Log out",
  "nav.learning": "Learning",

  // Language pickers
  "language.change": "{mark} {name} — change the language you're learning",
  "language.toLearn": "Language to learn",
  "base.label": "I speak",
  "base.note": "Meanings are in {base} while you learn {learning}.",

  // Sign-in pages
  "auth.email": "Email",
  "auth.emailPlaceholder": "you@example.com",
  "auth.password": "Password",
  "auth.or": "or",
  "auth.google": "Continue with Google",
  "auth.show": "Show",
  "auth.hide": "Hide",
  "auth.showPassword": "Show password",
  "auth.hidePassword": "Hide password",
  "auth.logIn": "Log in",
  "auth.backToLogIn": "Back to log in",
  "auth.signingIn": "Signing you in…",
  "password.length": "8+ characters",
  "password.letter": "A letter",
  "password.number": "A number",

  "login.subtitle": "Your language learning companion",
  "login.googleFailed": "Google sign-in failed or was cancelled. Please try again.",
  "login.deleted": "Your account and all its data were deleted.",
  "login.passwordChanged": "Your password was changed. Log in with the new one.",
  "login.sendNewLink": "Send a new link",
  "login.passwordPlaceholder": "Your password",
  "login.forgot": "Forgot password?",
  "login.submitting": "Logging in…",
  "login.noAccount": "Don't have an account?",
  "login.createOne": "Create one",

  "register.subtitle": "Start your language journey",
  "register.username": "Username",
  "register.usernamePlaceholder": "e.g. maria_92",
  "register.usernameHint": "3–30 letters, numbers or underscores",
  "register.passwordPlaceholder": "Create a password",
  "register.submit": "Create account",
  "register.submitting": "Creating account…",
  "register.haveAccount": "Already have an account?",
  "register.sentSubtitle": "Check your email",
  "register.sentTo":
    "We sent it to {email}. The link works for 24 hours. If it doesn't arrive, check your spam folder.",
  "register.alreadyConfirmed": "Already confirmed?",

  "forgot.subtitle": "Reset your password",
  "forgot.intro":
    "Enter the email of your account and we'll send you a link to choose a new password.",
  "forgot.submit": "Send reset link",
  "forgot.linkLife": "The link works for 30 minutes. If it doesn't arrive, check your spam folder.",
  "forgot.remembered": "Remembered it?",

  "reset.subtitle": "Choose a new password",
  "reset.incomplete": "This link is incomplete. Ask for a new one.",
  "reset.newLink": "Get a new link",
  "reset.newPassword": "New password",
  "reset.note": "You'll be logged out everywhere, then log in with the new password.",
  "reset.submit": "Set new password",

  "verify.subtitle": "Confirm your email",
  "verify.confirming": "Confirming your email…",
  "verify.incomplete": "This link is incomplete. Sign up again to get a new one.",
  "verify.signUpAgain": "Sign up again",
};
