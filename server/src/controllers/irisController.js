import config from "../config/env.js";
import { withTransaction } from "../config/db.js";
import {
  clearMessages,
  countMessage,
  getLastLessonId,
  getMessages,
  getUsage,
  saveExchange,
} from "../models/irisModel.js";
import { getNode } from "../services/curriculumService.js";
import { askIris, isIrisEnabled, lessonContext } from "../services/irisService.js";

// The lesson the learner came from (?lesson= / lessonId, after a lesson), or
// else the one they finished last.
const findLesson = async (userId, language, lessonId) =>
  lessonContext(getNode(lessonId ?? (await getLastLessonId(userId, language))), language);

const remainingToday = (used) => Math.max(0, config.gemini.dailyLimit - used);

export const getIris = async (req, res) => {
  const { language, lesson: lessonId } = req.query;
  const userId = req.user.id;
  const [messages, lesson, used] = await Promise.all([
    getMessages(userId, language),
    findLesson(userId, language, lessonId),
    getUsage(userId, req.today),
  ]);
  res.json({
    available: isIrisEnabled(),
    messages,
    lesson,
    remaining: remainingToday(used),
  });
};

export const sendMessage = async (req, res) => {
  const { language, text, lessonId } = req.body;
  const userId = req.user.id;

  if (!isIrisEnabled()) {
    return res.status(503).json({ message: "Iris isn't available yet." });
  }
  const used = await getUsage(userId, req.today);
  if (used >= config.gemini.dailyLimit) {
    return res.status(429).json({
      message: `You've asked Iris ${config.gemini.dailyLimit} questions today. Come back tomorrow for more.`,
      remaining: 0,
    });
  }

  const [history, lesson] = await Promise.all([
    getMessages(userId, language),
    findLesson(userId, language, lessonId),
  ]);
  const answer = await askIris({
    language,
    lesson,
    history: history.map(({ role, text: said }) => ({ role, text: said })),
    text,
  });

  // Only answered questions are saved and counted.
  const message = await withTransaction(async (conn) => {
    await countMessage(conn, userId, req.today);
    return saveExchange(conn, { userId, language, question: text, answer });
  });
  res.status(201).json({ message, remaining: remainingToday(used + 1) });
};

export const deleteMessages = async (req, res) => {
  await clearMessages(req.user.id, req.query.language);
  res.status(204).end();
};
