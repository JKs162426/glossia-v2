import express from "express";
import {
  setLanguage,
  updateProfile,
  deleteAccount,
  listBadges,
} from "../controllers/userController.js";
import authMiddleware from "../middleware/auth.js";
import {
  languageBodyValidator,
  updateProfileValidators,
  deleteAccountValidators,
} from "../middleware/validators.js";
import { validate } from "../middleware/validate.js";
import { deleteAccountLimiter } from "../middleware/rateLimit.js";

const router = express.Router();

router.use(authMiddleware);

router.get("/me/badges", listBadges);
router.put("/language", languageBodyValidator, validate, setLanguage);
router.patch("/me", updateProfileValidators, validate, updateProfile);
router.delete(
  "/me",
  deleteAccountLimiter,
  deleteAccountValidators,
  validate,
  deleteAccount,
);

export default router;
