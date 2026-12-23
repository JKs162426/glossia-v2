import { saveFlashcardSession, addXp } from "../models/progressModel.js";
import { getCategoryById, getCategoryTerms } from "../models/categoryModel.js";
import { getFavoriteTerms } from "../models/favoritesModel.js";
import {
  countDue,
  getDueCards,
  getReviewableTerms,
  recordReviews,
} from "../models/reviewModel.js";
import { withTransaction } from "../config/db.js";
import { getStreak } from "../models/statsModel.js";
import { awardNewBadges } from "../models/badgeModel.js";
import { baseLanguageFor } from "../config/languages.js";
import { apiMessage } from "../config/messages.js";

// At most this many cards in one "due for review" session.
const REVIEW_SESSION_SIZE = 50;

// The cards due today in the learner's calendar, and how many there are in all.
export const listDue = async (req, res) => {
  const { language } = req.query;
  const base = baseLanguageFor(language, req.user.baseLanguage);
  const [total, cards] = await Promise.all([
    countDue(req.user.id, language, req.today),
    getDueCards(req.user.id, language, req.today, REVIEW_SESSION_SIZE, base),
  ]);
  res.json({ total, baseLanguage: base, cards });
};

export const createSession = async (req, res) => {
  const { language, categoryId = null, results } = req.body;
  const userId = req.user.id;
  const deck = req.body.deck === "review" ? "review" : categoryId ? "category" : "favorites";

  if (categoryId && !(await getCategoryById(categoryId))) {
    return res.status(404).json(apiMessage("category_not_found"));
  }

  // Each answered card must be in the deck, once: XP is one per card, so
  // made-up or repeated words would inflate it. The review deck can hold any
  // card the learner has, from any topic or their favorites.
  const terms =
    deck === "category"
      ? await getCategoryTerms(categoryId, language)
      : deck === "favorites"
        ? await getFavoriteTerms(userId, language)
        : await getReviewableTerms(userId, language);
  const words = results.map((r) => r.word);
  if (new Set(words).size !== words.length || !words.every((word) => terms.has(word))) {
    return res.status(400).json(apiMessage("cards_not_in_deck"));
  }

  // The learner grades the cards themselves, so the server can't check the
  // grades. XP is per card reviewed, known or not, so grading everything as
  // known isn't worth more.
  const reviews = results.map((r) => ({
    word: r.word,
    quality: r.quality ?? (r.correct ? 5 : 0),
  }));
  const correct = reviews.filter((r) => r.quality >= 3).length;
  const xp = reviews.length;

  // xp is never 0: a session has at least one card.
  const { newStreak, newBadges } = await withTransaction(async (conn) => {
    await saveFlashcardSession(userId, { deck, categoryId }, language, correct, reviews.length, conn);
    await recordReviews(userId, language, reviews, req.today, conn);
    const { firstToday } = await addXp(userId, xp, req.today, conn);
    return {
      newStreak: firstToday ? await getStreak(userId, req.today, conn) : null,
      newBadges: await awardNewBadges(conn, userId),
    };
  });

  // newStreak: as for lessons, only on the day's first activity.
  res.status(201).json({ correct, total: reviews.length, xp, newStreak, newBadges });
};
