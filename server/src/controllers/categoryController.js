import {
  getAllCategories,
  getCategoryById,
  getWordsByCategory,
} from "../models/categoryModel.js";

export const listCategories = async (req, res) => {
  res.json(await getAllCategories(req.query.language));
};

// Where a card stands for the learner today: never reviewed, due, or
// scheduled for later.
const statusOf = (nextReviewDate, today) =>
  nextReviewDate === null ? "new" : nextReviewDate <= today ? "due" : "later";

// Returns the deck as flashcards: `term` is in the language being learned,
// `meaning` in the reference language (category_words stores them as
// translation/word respectively), and `status` is the learner's own.
export const getCategoryDeck = async (req, res) => {
  const category = await getCategoryById(req.params.id);
  if (!category) {
    return res.status(404).json({ message: "Category not found" });
  }

  const words = await getWordsByCategory(req.params.id, req.query.language, req.user.id);
  res.json({
    category,
    cards: words.map((w) => ({
      id: w.id,
      term: w.translation,
      meaning: w.word,
      status: statusOf(w.next_review_date, req.today),
    })),
  });
};
