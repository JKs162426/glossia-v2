// Every message the API sends to the learner, by code. Responses carry
// { code, message }, plus `params` when the text has {placeholders}. The
// English text is the message; the client shows its own translation of the
// code when the interface isn't in English (client/src/i18n/messages/es.js,
// keys "api.<code>").
export const MESSAGES = {
  // Validation
  invalid_value: "Invalid value",
  email_required: "Email is required",
  email_invalid: "Invalid email format",
  email_too_long: "Email is too long",
  language_unsupported: "Unsupported language",
  base_language_invalid: "You can learn from English or Spanish",
  password_too_short: "Password must be at least 8 characters",
  password_too_long: "Password must be at most 72 characters",
  password_needs_letter: "Password must contain at least one letter",
  password_needs_number: "Password must contain at least one number",
  password_required: "Password is required",
  password_invalid: "Invalid password",
  credentials_invalid: "Invalid credentials",
  username_required: "Username is required",
  username_length: "Username must be 3–30 characters",
  username_chars: "Username can only contain letters, numbers and underscores",
  nothing_to_change: "Nothing to change",
  avatar_unknown: "Unknown avatar",
  id_invalid: "Invalid id",
  word_required: "Word is required",
  word_too_long: "Word must be under 255 characters",
  translation_required: "Translation is required",
  translation_too_long: "Translation must be under 255 characters",
  deck_unknown: "Unknown deck",
  deck_conflict: "A session is either a topic deck or the review deck",
  results_invalid: "Results must be a non-empty list",
  grade_invalid: "Invalid grade",
  grade_required: "Each card needs a grade",
  lesson_id_invalid: "Invalid lesson id",
  lesson_unknown: "Unknown lesson",
  iris_message_required: "Write a message",
  iris_message_too_long: "Messages can be up to {max} characters",
  iris_message_text_only: "Messages can only contain text",
  can_speak_invalid: "canSpeak must be true or false",
  attempt_invalid: "Invalid attempt",
  answers_invalid: "Answers must be a list",
  answer_invalid: "Invalid answer",

  // Rate limits
  too_many_logins: "Too many login attempts. Try again in 15 minutes.",
  too_many_attempts: "Too many attempts. Try again in 15 minutes.",
  too_many_requests_wait: "Too many requests. Try again in 15 minutes.",
  too_many_email_requests: "Too many requests for this email. Try again in an hour.",
  too_many_emails: "Too many emails to this address. Try again in an hour.",
  too_many_accounts: "Too many accounts created. Try again later.",
  too_many_requests: "Too many requests. Slow down.",
  iris_rate_limit: "That's a lot of questions at once. Wait a minute and ask again.",

  // Requests and sessions
  route_not_found: "Route not found",
  invalid_json: "Invalid JSON body",
  body_too_large: "Request body too large",
  server_error: "Something went wrong",
  not_authenticated: "Not authenticated",
  session_invalid: "Invalid or expired session",

  // Accounts
  username_taken: "Username already taken",
  signup_sent: "Check your email: we sent a link to finish creating your account.",
  signup_link_invalid: "This link is invalid or has expired. Sign up again to get a new one.",
  email_has_account: "This email already has an account. Log in instead.",
  username_taken_before_confirm:
    "Someone took that username before you confirmed. Sign up again with another one.",
  email_not_confirmed:
    "Confirm your email to log in. Open the link we sent you, or ask for a new one.",
  login_failed: "Invalid email or password",
  email_not_sent: "We couldn't send the email right now. Try again in a few minutes.",
  confirmation_resent: "We sent you a new link. Check your email.",
  logged_out: "Logged out",
  reset_link_sent:
    "If there's an account with that email, we've sent it a link to choose a new password.",
  reset_link_invalid: "This link is invalid or has expired. Ask for a new one.",
  password_updated: "Password updated",
  account_gone: "Account no longer exists",
  password_incorrect: "Incorrect password",
  google_reauth: "Sign in with Google again to delete your account.",

  // Learning
  category_not_found: "Category not found",
  cards_not_in_deck: "These cards aren't in this deck",
  favorite_exists: "Already in your favorites",
  favorite_not_found: "Favorite not found",
  favorite_removed: "Favorite removed",
  lesson_not_found: "Lesson not found",
  lesson_coming_soon: "Lessons in this language are coming soon",
  language_coming_soon: "This language is coming soon",
  lesson_locked: "Finish the previous lessons to unlock this one",
  attempt_gone: "This lesson has expired. Start it again to save your progress.",
  result_mismatch: "This result doesn't match the lesson",

  // Iris
  iris_unavailable: "Iris isn't available yet.",
  iris_daily_limit: "You've asked Iris {limit} questions today. Come back tomorrow for more.",
  iris_project_limit: "Iris has answered all the questions she can for today. Come back tomorrow.",
  iris_too_fast: "Wait a moment before asking Iris again.",
  iris_busy: "Iris is getting a lot of questions right now. Try again in a minute.",
  iris_down: "Iris isn't available right now. Try again later.",
  iris_failed: "Iris couldn't answer. Try again.",
  iris_could_not_answer: "Iris couldn't answer that. Try asking another way.",
};

const fill = (text, params) =>
  text.replace(/\{(\w+)\}/g, (match, name) => (name in params ? String(params[name]) : match));

// The body of an answer with this message: { code, message } (+ params).
// An unknown code is a bug, so it throws instead of sending no text.
export const apiMessage = (code, params) => {
  const text = MESSAGES[code];
  if (text === undefined) throw new Error(`Unknown API message code: ${code}`);
  return params ? { code, message: fill(text, params), params } : { code, message: text };
};
