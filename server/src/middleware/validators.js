import { body, param, query } from "express-validator";
import { BASE_LANGUAGES, LANGUAGE_CODES } from "../config/languages.js";
import { AVATARS } from "../config/avatars.js";
import { QUALITIES } from "../services/spacedRepetition.js";
import { getNode } from "../services/curriculumService.js";

const email = () =>
  body("email")
    .trim()
    .notEmpty()
    .withMessage("Email is required")
    .isEmail()
    .withMessage("Invalid email format")
    .isLength({ max: 100 })
    .withMessage("Email is too long")
    .toLowerCase();

const languageIn = (field) =>
  field.isIn(LANGUAGE_CODES).withMessage("Unsupported language");

// "I speak": the language lessons and flashcards are explained in.
const baseLanguage = () =>
  body("baseLanguage").isIn(BASE_LANGUAGES).withMessage("You can learn from English or Spanish");

// The rules for a password someone chooses (registering or resetting it).
const newPassword = () =>
  body("password")
    .isString()
    .isLength({ min: 8 })
    .withMessage("Password must be at least 8 characters")
    // bcrypt silently ignores everything after 72 bytes
    .isLength({ max: 72 })
    .withMessage("Password must be at most 72 characters")
    .matches(/[a-zA-Z]/)
    .withMessage("Password must contain at least one letter")
    .matches(/\d/)
    .withMessage("Password must contain at least one number");

export const INVALID_RESET_LINK = "This link is invalid or has expired. Ask for a new one.";

export const registerValidators = [
  body("username")
    .trim()
    .notEmpty()
    .withMessage("Username is required")
    .isLength({ min: 3, max: 30 })
    .withMessage("Username must be 3–30 characters")
    .matches(/^[a-zA-Z0-9_]+$/)
    .withMessage("Username can only contain letters, numbers and underscores"),
  email(),
  newPassword(),
  baseLanguage().optional(),
];

export const forgotPasswordValidators = [email()];

// 32 random bytes in base64url (signupModel.js).
export const verifyEmailValidators = [
  body("token")
    .isString()
    .withMessage("This link is invalid or has expired. Sign up again to get a new one.")
    .bail()
    .matches(/^[A-Za-z0-9_-]{43}$/)
    .withMessage("This link is invalid or has expired. Sign up again to get a new one."),
];

export const resetPasswordValidators = [
  // 32 random bytes in base64url (passwordResetModel.js).
  body("token")
    .isString()
    .withMessage(INVALID_RESET_LINK)
    .bail()
    .matches(/^[A-Za-z0-9_-]{43}$/)
    .withMessage(INVALID_RESET_LINK),
  newPassword(),
];

export const loginValidators = [
  email(),
  body("password")
    .isString()
    .notEmpty()
    .withMessage("Password is required")
    .isLength({ max: 72 })
    .withMessage("Invalid credentials"),
];

// Google accounts send no password.
export const deleteAccountValidators = [
  body("password")
    .optional()
    .isString()
    .withMessage("Invalid password")
    .isLength({ max: 72 })
    .withMessage("Invalid password"),
];

export const languageBodyValidator = [languageIn(body("language"))];

// PATCH /api/users/me: each field is optional, but something must change.
// avatar null goes back to the initial.
export const updateProfileValidators = [
  body()
    .custom((profile) => profile?.baseLanguage !== undefined || profile?.avatar !== undefined)
    .withMessage("Nothing to change"),
  baseLanguage().optional(),
  body("avatar")
    .optional({ values: "undefined" })
    .custom((avatar) => avatar === null || AVATARS.includes(avatar))
    .withMessage("Unknown avatar"),
];

export const languageQueryValidator = [languageIn(query("language"))];

export const optionalLanguageQueryValidator = [
  languageIn(query("language").optional()),
];

export const idParamValidator = [
  param("id").isInt({ min: 1 }).withMessage("Invalid id").toInt(),
];

export const favoriteValidators = [
  body("word")
    .isString()
    .trim()
    .notEmpty()
    .withMessage("Word is required")
    .isLength({ max: 255 })
    .withMessage("Word must be under 255 characters"),
  body("translation")
    .isString()
    .trim()
    .notEmpty()
    .withMessage("Translation is required")
    .isLength({ max: 255 })
    .withMessage("Translation must be under 255 characters"),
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
    .withMessage("Unknown deck")
    .bail()
    .custom((_deck, { req }) => !req.body.categoryId)
    .withMessage("A session is either a topic deck or the review deck"),
  body("results")
    .isArray({ min: 1, max: 200 })
    .withMessage("Results must be a non-empty list"),
  body("results.*.word").isString().trim().notEmpty().isLength({ max: 255 }),
  body("results.*.quality").optional().isInt().toInt().isIn(QUALITIES).withMessage("Invalid grade"),
  body("results.*.correct").optional().isBoolean().toBoolean(),
  body("results.*")
    .custom((result) => result.quality !== undefined || result.correct !== undefined)
    .withMessage("Each card needs a grade"),
];

const lessonId = () =>
  param("lessonId")
    .matches(/^a[12]-u\d+-(l\d+|test)$/)
    .withMessage("Invalid lesson id");

export const lessonParamValidators = [lessonId(), languageIn(query("language"))];

// Iris: a lesson she can talk about must exist in the curriculum.
const existingLesson = (field) =>
  field
    .optional({ values: "null" })
    .isString()
    .custom((id) => Boolean(getNode(id)))
    .withMessage("Unknown lesson");

export const IRIS_MESSAGE_MAX = 500;

export const irisQueryValidators = [
  languageIn(query("language")),
  existingLesson(query("lesson")),
];

export const irisMessageValidators = [
  languageIn(body("language")),
  body("text")
    .isString()
    .withMessage("Write a message")
    .trim()
    .notEmpty()
    .withMessage("Write a message")
    .isLength({ max: IRIS_MESSAGE_MAX })
    .withMessage(`Messages can be up to ${IRIS_MESSAGE_MAX} characters`)
    // Text only: no control characters (line breaks and tabs are fine).
    .not()
    // eslint-disable-next-line no-control-regex -- these characters are what it rejects
    .matches(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/)
    .withMessage("Messages can only contain text"),
  existingLesson(body("lessonId")),
];

export const lessonAttemptValidators = [
  lessonId(),
  languageIn(body("language")),
  body("canSpeak").optional().isBoolean({ strict: true }).withMessage("canSpeak must be true or false"),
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
  body("attemptId").isInt({ min: 1 }).withMessage("Invalid attempt").toInt(),
  body("answers")
    .isArray({ min: 1, max: 20 })
    .withMessage("Answers must be a list")
    .bail()
    .custom((answers) => answers.every(isAnswer))
    .withMessage("Invalid answer"),
];
