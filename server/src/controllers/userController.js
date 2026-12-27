import bcrypt from "bcryptjs";
import {
  updateTargetLanguage,
  updateProfile as saveProfile,
  findUserById,
  findPasswordHash,
  deleteUser,
} from "../models/userModel.js";
import { getBadges } from "../models/badgeModel.js";
import { clearAuthCookie, publicUser } from "../utils/authToken.js";
import { apiMessage } from "../config/messages.js";
import { isLanguageAvailable } from "../services/curriculumService.js";

// A Google account has no password to confirm with, so it must have signed
// in with Google this recently instead.
const GOOGLE_REAUTH_SECONDS = 10 * 60;

// A language that's "Coming soon" can't be picked. Learners already in it
// stay there with their progress until they pick another one.
export const setLanguage = async (req, res) => {
  if (!isLanguageAvailable(req.body.language)) {
    return res.status(409).json(apiMessage("language_coming_soon"));
  }
  await updateTargetLanguage(req.user.id, req.body.language);
  const user = await findUserById(req.user.id);
  res.json({ user: publicUser(user) });
};

// The profile settings a learner can change: the language they learn from
// and their avatar. Only the ones sent change.
export const updateProfile = async (req, res) => {
  const { baseLanguage, avatar } = req.body;
  await saveProfile(req.user.id, { baseLanguage, avatar });
  const user = await findUserById(req.user.id);
  res.json({ user: publicUser(user) });
};

// 403, not 401: the session is fine, and the client logs out on any 401.
export const deleteAccount = async (req, res) => {
  const hash = await findPasswordHash(req.user.id);

  if (hash) {
    const { password } = req.body;
    if (!password || !(await bcrypt.compare(password, hash))) {
      return res.status(403).json(apiMessage("password_incorrect"));
    }
  } else {
    const secondsSinceSignIn = Date.now() / 1000 - req.user.signedInAt;
    if (secondsSinceSignIn > GOOGLE_REAUTH_SECONDS) {
      return res.status(403).json({ ...apiMessage("google_reauth"), reauth: true });
    }
  }

  await deleteUser(req.user.id);
  clearAuthCookie(res);
  res.status(204).end();
};

// Every badge, with when the learner earned it (null if not yet).
export const listBadges = async (req, res) => {
  res.json({ badges: await getBadges(req.user.id) });
};
