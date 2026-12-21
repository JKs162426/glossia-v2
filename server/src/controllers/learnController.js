import {
  buildPath,
  computeStatuses,
  getLanguages,
  getLevelCards,
  getNode,
  getNodeCards,
  isLanguageAvailable,
  nextNodeAfter,
} from "../services/curriculumService.js";
import { baseLanguageFor } from "../config/languages.js";
import {
  getLessonProgress,
  saveLessonResult,
  recordWordResults,
  addXp,
} from "../models/progressModel.js";
import { starsFor, xpFor } from "../services/scoringService.js";
import { buildExercises, gradeAnswers } from "../services/exerciseService.js";
import { createAttempt, lockAttempt, finishAttempt } from "../models/lessonAttemptModel.js";
import { withTransaction } from "../config/db.js";
import { getStreak } from "../models/statsModel.js";
import { awardNewBadges } from "../models/badgeModel.js";
import { hourIn } from "../middleware/localDay.js";

// Loads the node and refuses access while it's still locked for this user,
// or while the language is missing words ("Coming soon").
const loadPlayableNode = async (userId, lessonId, language) => {
  const node = getNode(lessonId);
  if (!node) return { error: [404, "Lesson not found"] };
  if (!isLanguageAvailable(language)) {
    return { error: [409, "Lessons in this language are coming soon"] };
  }

  const progress = await getLessonProgress(userId, language);
  const status = computeStatuses(new Set(progress.keys())).get(node.id);
  if (status === "locked") {
    return { error: [403, "Finish the previous lessons to unlock this one"] };
  }
  return { node, progress, status };
};

// Which languages have lessons. The selector shows the others as "Coming soon".
export const listLanguages = (req, res) => {
  res.json({ languages: getLanguages() });
};

export const getPath = async (req, res) => {
  const { language } = req.query;
  const progress = await getLessonProgress(req.user.id, language);
  res.json({
    language,
    available: isLanguageAvailable(language),
    baseLanguage: baseLanguageFor(language, req.user.baseLanguage),
    levels: buildPath(progress, language, req.user.baseLanguage),
  });
};

const lessonInfo = (node, language, preferred) => ({
  id: node.id,
  type: node.type,
  title: node.title,
  level: node.level,
  unitTitle: node.unitTitle,
  unitIcon: node.unitIcon,
  language,
  baseLanguage: baseLanguageFor(language, preferred),
});

// The lesson and its words. The app plays lessons through startAttempt; this
// is the content on its own.
export const getLesson = async (req, res) => {
  const { language } = req.query;
  const { node, error } = await loadPlayableNode(
    req.user.id,
    req.params.lessonId,
    language,
  );
  if (error) return res.status(error[0]).json({ message: error[1] });

  const base = req.user.baseLanguage;
  res.json({
    ...lessonInfo(node, language, base),
    cards: getNodeCards(node, language, base),
    distractors: getLevelCards(node.level, language, base),
  });
};

// Opens a lesson: builds its exercises and keeps them, answers included, to
// grade what comes back (completeLesson).
export const startAttempt = async (req, res) => {
  const { language, canSpeak = false } = req.body;
  const userId = req.user.id;
  const { node, error } = await loadPlayableNode(userId, req.params.lessonId, language);
  if (error) return res.status(error[0]).json({ message: error[1] });

  // The exercises keep the meanings in the learner's base language as it is
  // now: changing it mid-lesson doesn't change this attempt.
  const base = req.user.baseLanguage;
  const exercises = buildExercises({
    type: node.type,
    cards: getNodeCards(node, language, base),
    distractors: getLevelCards(node.level, language, base),
    language,
    canSpeak,
  });
  const attemptId = await createAttempt(userId, language, node.id, exercises);
  res.status(201).json({ ...lessonInfo(node, language, base), attemptId, exercises });
};

const ATTEMPT_GONE = "This lesson has expired. Start it again to save your progress.";

// Finishes an attempt: grades the learner's first answer to each exercise
// against the exercises the server built, then saves the score and the XP.
export const completeLesson = async (req, res) => {
  const { language, attemptId, answers } = req.body;
  const userId = req.user.id;
  const { node, error } = await loadPlayableNode(userId, req.params.lessonId, language);
  if (error) return res.status(error[0]).json({ message: error[1] });

  // All or nothing: the attempt, progress, words and XP are saved together.
  const outcome = await withTransaction(async (conn) => {
    const attempt = await lockAttempt(conn, { id: attemptId, userId, lessonId: node.id, language });
    if (!attempt || (attempt.expired && !attempt.completed)) return { status: 404, body: { message: ATTEMPT_GONE } };
    // Already saved (a retry after a lost response): same answer, no new XP.
    if (attempt.completed) return { status: 200, body: attempt.result };
    if (answers.length !== attempt.exercises.length) {
      return { status: 400, body: { message: "This result doesn't match the lesson" } };
    }

    const right = gradeAnswers(attempt.exercises, answers, language).filter(Boolean).length;
    const score = Math.round((right / answers.length) * 100);
    const stars = starsFor(score);
    const firstCompletion = await saveLessonResult(userId, language, node.id, score, stars, conn);
    const xp = xpFor({ type: node.type, firstCompletion, score });
    await recordWordResults(
      userId,
      language,
      getNodeCards(node, language).map((card) => ({ word: card.term, correct: true })),
      conn,
    );
    const { firstToday } = await addXp(userId, xp, req.today, conn);

    const next = nextNodeAfter(node.id);
    const result = {
      score,
      stars,
      xp,
      firstCompletion,
      levelCompleted: firstCompletion && (!next || next.level !== node.level),
      nextLessonId: next?.id || null,
      // The streak, only when this lesson is the first activity of the day
      // (the streak just grew): the results screen celebrates it once.
      newStreak: firstToday ? await getStreak(userId, req.today, conn) : null,
      // Badges this lesson earned. Speed Run and Night Owl look at the lesson
      // itself: how long since it was opened, and the learner's local hour.
      newBadges: await awardNewBadges(conn, userId, {
        lesson: { seconds: attempt.seconds, score, hour: hourIn(req.timeZone) },
      }),
    };
    await finishAttempt(conn, attemptId, result);
    return { status: 200, body: result };
  });

  res.status(outcome.status).json(outcome.body);
};
