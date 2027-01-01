import {
  getAllCategories,
  getCategoryById,
  getWordsByCategory,
} from "../models/categoryModel.js";
import { baseLanguageFor } from "../config/languages.js";
import { apiMessage } from "../config/messages.js";

export const listCategories = async (req, res) => {
  const { language } = req.query;
  res.json(await getAllCategories(language, baseLanguageFor(language, req.user.baseLanguage)));
};

// Where a card stands for the learner today: never reviewed, due, or
// scheduled for later.
const statusOf = (nextReviewDate, today) =>
  nextReviewDate === null ? "new" : nextReviewDate <= today ? "due" : "later";

// Returns the deck as flashcards: `term` is in the language being learned,
// `meaning` in the learner's base language, and `status` is the learner's own.
export const getCategoryDeck = async (req, res) => {
  const { language } = req.query;
  const base = baseLanguageFor(language, req.user.baseLanguage);
  const category = await getCategoryById(req.params.id, base);
  if (!category) {
    return res.status(404).json(apiMessage("category_not_found"));
  }

  const words = await getWordsByCategory(req.params.id, language, req.user.id, base);
  res.json({
    category,
    baseLanguage: base,
    cards: words.map((w) => ({
      id: w.id,
      term: w.term,
      meaning: w.meaning,
      status: statusOf(w.next_review_date, req.today),
    })),
  });
};
