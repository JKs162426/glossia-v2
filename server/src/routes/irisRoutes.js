import express from "express";
import { deleteMessages, getIris, sendMessage } from "../controllers/irisController.js";
import authMiddleware from "../middleware/auth.js";
import { irisLimiter } from "../middleware/rateLimit.js";
import {
  irisMessageValidators,
  irisQueryValidators,
  languageQueryValidator,
} from "../middleware/validators.js";
import { validate } from "../middleware/validate.js";

const router = express.Router();

router.use(authMiddleware);

router.get("/", irisQueryValidators, validate, getIris);
router.post("/messages", irisLimiter, irisMessageValidators, validate, sendMessage);
router.delete("/messages", languageQueryValidator, validate, deleteMessages);

export default router;
