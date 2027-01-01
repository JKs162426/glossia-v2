import {
  getCounts,
  getActivityDays,
  getRecentFavorites,
  getRecentSessions,
} from "../models/statsModel.js";
import { getLessonProgress } from "../models/progressModel.js";
import { buildPath, findCurrentNode, inBase } from "../services/curriculumService.js";
import { baseLanguageFor } from "../config/languages.js";
import { computeStreak, lastSevenDays } from "../services/activityService.js";

export const getOverview = async (req, res) => {
  const userId = req.user.id;
  const { language } = req.query;
  const preferred = req.user.baseLanguage;

  const [counts, activity, recentFavorites, recentSessions, progress] =
    await Promise.all([
      getCounts(userId, language, req.today),
      getActivityDays(userId, req.today),
      getRecentFavorites(userId),
      getRecentSessions(userId, baseLanguageFor(language, preferred)),
      getLessonProgress(userId, language),
    ]);

  const levels = buildPath(progress, language, preferred);
  const current = findCurrentNode(new Set(progress.keys()));

  res.json({
    ...counts,
    streak: computeStreak(activity.rows, activity.today),
    week: lastSevenDays(activity.rows, activity.today),
    recentFavorites,
    recentSessions,
    // Only levels with lessons: the dashboard shows progress bars.
    levels: levels
      .filter((level) => level.status !== "coming_soon")
      .map(({ id, title, completed, total }) => ({ id, title, completed, total })),
    nextLesson: current && {
      id: current.id,
      type: current.type,
      title: inBase(current.title, language, preferred),
      level: current.level,
      unitTitle: inBase(current.unitTitle, language, preferred),
      unitIcon: current.unitIcon,
    },
  });
};
