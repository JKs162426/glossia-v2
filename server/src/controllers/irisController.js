import config from "../config/env.js";
import { withTransaction } from "../config/db.js";
import {
  clearMessages,
  getLastLessonId,
  getMessages,
  saveExchange,
} from "../models/irisModel.js";
import {
  QuotaError,
  getUsage,
  quotaDay,
  releaseCall,
  reserveCall,
} from "../models/irisQuotaModel.js";
import { getNode } from "../services/curriculumService.js";
import { askIris, isIrisEnabled, lessonContext } from "../services/irisService.js";

// The lesson the learner came from (?lesson= / lessonId, after a lesson), or
// else the one they finished last. Its meanings are in the learner's base
// language, as in the lesson.
const findLesson = async (user, language, lessonId) =>
  lessonContext(
    getNode(lessonId ?? (await getLastLessonId(user.id, language))),
    language,
    user.baseLanguage,
  );

// Questions the learner can still ask today: their own limit, or what's left
// for the whole app if that's less.
const remainingToday = ({ user, project }) =>
  Math.max(
    0,
    Math.min(config.gemini.dailyLimit - user, config.gemini.projectDailyLimit - project),
  );

// Every limit answers 429 with the same shape: { message, code, remaining }.
const LIMITS = {
  user_daily: {
    code: "iris_daily_limit",
    message: () =>
      `You've asked Iris ${config.gemini.dailyLimit} questions today. Come back tomorrow for more.`,
  },
  project_daily: {
    code: "iris_project_limit",
    message: () => "Iris has answered all the questions she can for today. Come back tomorrow.",
  },
  burst: {
    code: "iris_too_fast",
    message: () => "Wait a moment before asking Iris again.",
    retryAfter: () => config.gemini.minIntervalSeconds,
  },
};

export const getIris = async (req, res) => {
  const { language, lesson: lessonId } = req.query;
  const userId = req.user.id;
  const [messages, lesson, usage] = await Promise.all([
    getMessages(userId, language),
    findLesson(req.user, language, lessonId),
    getUsage(userId, quotaDay()),
  ]);
  res.json({
    available: isIrisEnabled(),
    messages,
    lesson,
    remaining: remainingToday(usage),
  });
};

export const sendMessage = async (req, res) => {
  const { language, text, lessonId } = req.body;
  const userId = req.user.id;
  const day = quotaDay();

  if (!isIrisEnabled()) {
    return res.status(503).json({ message: "Iris isn't available yet." });
  }

  // Everything the call needs is read first, so nothing but the call itself
  // happens between reserving and sending it.
  const [history, lesson] = await Promise.all([
    getMessages(userId, language),
    findLesson(req.user, language, lessonId),
  ]);

  try {
    await reserveCall(userId, day, {
      userDaily: config.gemini.dailyLimit,
      projectDaily: config.gemini.projectDailyLimit,
      minIntervalSeconds: config.gemini.minIntervalSeconds,
    });
  } catch (err) {
    if (!(err instanceof QuotaError)) throw err;
    const limit = LIMITS[err.reason];
    if (limit.retryAfter) res.set("Retry-After", String(limit.retryAfter()));
    return res.status(429).json({
      message: limit.message(),
      code: limit.code,
      remaining: remainingToday(await getUsage(userId, day)),
    });
  }

  let answer;
  try {
    answer = await askIris({
      language,
      baseLanguage: req.user.baseLanguage,
      lesson,
      history: history.map(({ role, text: said }) => ({ role, text: said })),
      text,
    });
  } catch (err) {
    // The reservation is kept once the request may have reached Gemini
    // (see irisQuotaModel.js); only a call that never left is given back.
    if (err.sent === false) await releaseCall(userId, day);
    throw err;
  }

  const message = await withTransaction((conn) =>
    saveExchange(conn, { userId, language, question: text, answer }),
  );
  res.status(201).json({ message, remaining: remainingToday(await getUsage(userId, day)) });
};

export const deleteMessages = async (req, res) => {
  await clearMessages(req.user.id, req.query.language);
  res.status(204).end();
};
