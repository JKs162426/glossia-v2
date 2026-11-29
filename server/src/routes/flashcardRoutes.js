import express from "express";
import { createSession, listDue } from "../controllers/flashcardController.js";
import authMiddleware from "../middleware/auth.js";
import {
  flashcardSessionValidators,
  languageQueryValidator,
} from "../middleware/validators.js";
import { validate } from "../middleware/validate.js";

const router = express.Router();

router.use(authMiddleware);

router.get("/due", languageQueryValidator, validate, listDue);
router.post("/sessions", flashcardSessionValidators, validate, createSession);

export default router;
