import { tokenFrom, verifyToken } from "../utils/authToken.js";
import { findSessionUser } from "../models/userModel.js";
import { apiMessage } from "../config/messages.js";

// The session in the request's cookie: { user } when it's valid, or
// { error } with the message code saying why not. A valid signature isn't enough: the user must
// still exist and the token must carry their current token_version (logging
// out bumps it). Tokens from before versions existed have no `ver` and count
// as version 0.
export const readSession = async (req) => {
  const token = tokenFrom(req);
  if (!token) return { error: "not_authenticated" };

  let payload;
  try {
    payload = verifyToken(token);
  } catch {
    return { error: "session_invalid" };
  }

  const user = await findSessionUser(payload.id);
  if (!user || (payload.ver ?? 0) !== user.token_version) {
    return { error: "session_invalid" };
  }

  // signedInAt (seconds): tokens are only issued at sign-in, so it's when
  // the user last proved who they are.
  // baseLanguage: the language the learner chose to learn from (see
  // baseLanguageFor), read here so every request has it without a query.
  return {
    user: {
      id: user.id,
      username: user.username,
      baseLanguage: user.base_language,
      signedInAt: payload.iat,
    },
  };
};

const authMiddleware = async (req, res, next) => {
  const { user, error } = await readSession(req);
  if (!user) return res.status(401).json(apiMessage(error));
  req.user = user;
  next();
};

export default authMiddleware;
