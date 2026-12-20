import express from "express";
import {
  listLanguages,
  getPath,
  getLesson,
  startAttempt,
  completeLesson,
} from "../controllers/learnController.js";
import authMiddleware from "../middleware/auth.js";
import {
  languageQueryValidator,
  lessonParamValidators,
  lessonAttemptValidators,
  lessonCompleteValidators,
} from "../middleware/validators.js";
import { validate } from "../middleware/validate.js";

const router = express.Router();

router.use(authMiddleware);

router.get("/languages", listLanguages);
router.get("/path", languageQueryValidator, validate, getPath);
router.get("/lessons/:lessonId", lessonParamValidators, validate, getLesson);
router.post(
  "/lessons/:lessonId/attempts",
  lessonAttemptValidators,
  validate,
  startAttempt,
);
router.post(
  "/lessons/:lessonId/complete",
  lessonCompleteValidators,
  validate,
  completeLesson,
);

export default router;
