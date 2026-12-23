import { body, param, query } from "express-validator";
import { BASE_LANGUAGES, LANGUAGE_CODES } from "../config/languages.js";
import { AVATARS } from "../config/avatars.js";
import { QUALITIES } from "../services/spacedRepetition.js";
import { getNode } from "../services/curriculumService.js";

// Each .withMessage is a code from config/messages.js (validate.js sends
// its text), or { code, params } for a text with placeholders.
const email = () =>
  body("email")
    .trim()
    .notEmpty()
    .withMessage("email_required")
    .isEmail()
    .withMessage("email_invalid")
    .isLength({ max: 100 })
    .withMessage("email_too_long")
    .toLowerCase();

const languageIn = (field) =>
  field.isIn(LANGUAGE_CODES).withMessage("language_unsupported");

// "I speak": the language lessons and flashcards are explained in.
const baseLanguage = () =>
  body("baseLanguage").isIn(BASE_LANGUAGES).withMessage("base_language_invalid");

// The rules for a password someone chooses (registering or resetting it).
const newPassword = () =>
  body("password")
    .isString()
    .isLength({ min: 8 })
    .withMessage("password_too_short")
    // bcrypt silently ignores everything after 72 bytes
    .isLength({ max: 72 })
    .withMessage("password_too_long")
    .matches(/[a-zA-Z]/)
    .withMessage("password_needs_letter")
    .matches(/\d/)
    .withMessage("password_needs_number");

export const registerValidators = [
  body("username")
    .trim()
    .notEmpty()
    .withMessage("username_required")
    .isLength({ min: 3, max: 30 })
    .withMessage("username_length")
    .matches(/^[a-zA-Z0-9_]+$/)
    .withMessage("username_chars"),
  email(),
  newPassword(),
  baseLanguage().optional(),
];

export const forgotPasswordValidators = [email()];

// 32 random bytes in base64url (signupModel.js).
export const verifyEmailValidators = [
  body("token")
    .isString()
    .withMessage("signup_link_invalid")
    .bail()
    .matches(/^[A-Za-z0-9_-]{43}$/)
    .withMessage("signup_link_invalid"),
];

export const resetPasswordValidators = [
  // 32 random bytes in base64url (passwordResetModel.js).
  body("token")
    .isString()
    .withMessage("reset_link_invalid")
    .bail()
    .matches(/^[A-Za-z0-9_-]{43}$/)
    .withMessage("reset_link_invalid"),
  newPassword(),
];

export const loginValidators = [
  email(),
  body("password")
    .isString()
    .notEmpty()
    .withMessage("password_required")
    .isLength({ max: 72 })
    .withMessage("credentials_invalid"),
];

// Google accounts send no password.
export const deleteAccountValidators = [
  body("password")
    .optional()
    .isString()
    .withMessage("password_invalid")
    .isLength({ max: 72 })
    .withMessage("password_invalid"),
];

export const languageBodyValidator = [languageIn(body("language"))];

// PATCH /api/users/me: each field is optional, but something must change.
// avatar null goes back to the initial.
export const updateProfileValidators = [
  body()
    .custom((profile) => profile?.baseLanguage !== undefined || profile?.avatar !== undefined)
    .withMessage("nothing_to_change"),
  baseLanguage().optional(),
  body("avatar")
    .optional({ values: "undefined" })
    .custom((avatar) => avatar === null || AVATARS.includes(avatar))
    .withMessage("avatar_unknown"),
];

export const languageQueryValidator = [languageIn(query("language"))];

export const optionalLanguageQueryValidator = [
  languageIn(query("language").optional()),
];

export const idParamValidator = [
  param("id").isInt({ min: 1 }).withMessage("id_invalid").toInt(),
];

export const favoriteValidators = [
  body("word")
    .isString()
    .trim()
    .notEmpty()
    .withMessage("word_required")
    .isLength({ max: 255 })
    .withMessage("word_too_long"),
  body("translation")
    .isString()
    .trim()
    .notEmpty()
    .withMessage("translation_required")
    .isLength({ max: 255 })
    .withMessage("translation_too_long"),
  languageIn(body("language")),
];

// A session is one deck: a topic (categoryId), the "due for review" deck
// (deck: "review") or, with neither, the favorites. Each card is graded with
// `quality` (0 Missed, 3 Hard, 5 Got it); the older `correct` (true/false)
// still works and counts as 5 or 0.
export const flashcardSessionValidators = [
  languageIn(body("language")),
  body("categoryId").optional({ values: "null" }).isInt({ min: 1 }).toInt(),
  body("deck")
    .optional({ values: "null" })
    .isIn(["review"])
    .withMessage("deck_unknown")
    .bail()
    .custom((_deck, { req }) => !req.body.categoryId)
    .withMessage("deck_conflict"),
  body("results")
    .isArray({ min: 1, max: 200 })
    .withMessage("results_invalid"),
  body("results.*.word").isString().trim().notEmpty().isLength({ max: 255 }),
  body("results.*.quality").optional().isInt().toInt().isIn(QUALITIES).withMessage("grade_invalid"),
  body("results.*.correct").optional().isBoolean().toBoolean(),
  body("results.*")
    .custom((result) => result.quality !== undefined || result.correct !== undefined)
    .withMessage("grade_required"),
];

const lessonId = () =>
  param("lessonId")
    .matches(/^a[12]-u\d+-(l\d+|test)$/)
    .withMessage("lesson_id_invalid");

export const lessonParamValidators = [lessonId(), languageIn(query("language"))];

// Iris: a lesson she can talk about must exist in the curriculum.
const existingLesson = (field) =>
  field
    .optional({ values: "null" })
    .isString()
    .custom((id) => Boolean(getNode(id)))
    .withMessage("lesson_unknown");

export const IRIS_MESSAGE_MAX = 500;

export const irisQueryValidators = [
  languageIn(query("language")),
  existingLesson(query("lesson")),
];

export const irisMessageValidators = [
  languageIn(body("language")),
  body("text")
    .isString()
    .withMessage("iris_message_required")
    .trim()
    .notEmpty()
    .withMessage("iris_message_required")
    .isLength({ max: IRIS_MESSAGE_MAX })
    .withMessage({ code: "iris_message_too_long", params: { max: IRIS_MESSAGE_MAX } })
    // Text only: no control characters (line breaks and tabs are fine).
    .not()
    // eslint-disable-next-line no-control-regex -- these characters are what it rejects
    .matches(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/)
    .withMessage("iris_message_text_only"),
  existingLesson(body("lessonId")),
];

export const lessonAttemptValidators = [
  lessonId(),
  languageIn(body("language")),
  body("canSpeak").optional().isBoolean({ strict: true }).withMessage("can_speak_invalid"),
];

// An answer is what the learner picked or typed, or, for a match, the list
// of tries: [term on the left, term of the meaning on the right].
const isText = (value) => typeof value === "string" && value.length <= 255;
const isAnswer = (value) =>
  isText(value) ||
  (Array.isArray(value) &&
    value.length <= 40 &&
    value.every((pair) => Array.isArray(pair) && pair.length === 2 && pair.every(isText)));

export const lessonCompleteValidators = [
  lessonId(),
  languageIn(body("language")),
  body("attemptId").isInt({ min: 1 }).withMessage("attempt_invalid").toInt(),
  body("answers")
    .isArray({ min: 1, max: 20 })
    .withMessage("answers_invalid")
    .bail()
    .custom((answers) => answers.every(isAnswer))
    .withMessage("answer_invalid"),
];
