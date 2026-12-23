import { validationResult } from "express-validator";
import { apiMessage } from "../config/messages.js";

// Answers 400 with the first failed rule. A rule's message is a code (or
// { code, params }, see validators.js); a rule without one gets
// express-validator's default, "Invalid value".
export const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const { msg } = errors.array()[0];
    const { code, params } = typeof msg === "string" ? { code: msg } : msg;
    return res
      .status(400)
      .json(apiMessage(code === "Invalid value" ? "invalid_value" : code, params));
  }
  next();
};
