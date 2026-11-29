// SM-2 (SuperMemo 2) spaced repetition for flashcards.
// After a review the learner grades the card; the grade sets when it's due again.

// The three flashcard buttons: Missed, Hard, Got it.
export const QUALITIES = [0, 3, 5];

export const DEFAULT_EASINESS = 2.5;
const MIN_EASINESS = 1.3;

// A card that was never reviewed.
export const NEW_CARD = {
  easiness: DEFAULT_EASINESS,
  intervalDays: 0,
  repetitions: 0,
  nextReviewDate: null,
};

// "YYYY-MM-DD" plus `days` days. Plain calendar math in UTC, so no time zone
// or daylight-saving change can move the date.
export const addDays = (day, days) => {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
};

// SM-2's easiness update: +0.1 for a perfect answer, less for a hard one,
// a big drop for a miss. Never below 1.3.
export const nextEasiness = (easiness, quality) => {
  const miss = 5 - quality;
  const next = easiness + (0.1 - miss * (0.08 + miss * 0.02));
  return Math.max(MIN_EASINESS, Math.round(next * 100) / 100);
};

const isDue = (card, today) => card.nextReviewDate === null || card.nextReviewDate <= today;

// The card's schedule after a review graded `quality` (0, 3 or 5) on `today`
// (the learner's local date):
// - Missed: starts over and comes back tomorrow.
// - Remembered when due: 1 day, then 6 days, then the last interval × easiness.
// - Remembered before it was due (practicing a whole deck): the schedule
//   stays, so reviewing early can't push a card weeks further away.
export const scheduleReview = (card, quality, today) => {
  if (quality < 3) {
    return {
      easiness: nextEasiness(card.easiness, quality),
      intervalDays: 1,
      repetitions: 0,
      nextReviewDate: addDays(today, 1),
    };
  }
  if (!isDue(card, today)) return card;

  const repetitions = card.repetitions + 1;
  const intervalDays =
    repetitions === 1 ? 1 : repetitions === 2 ? 6 : Math.round(card.intervalDays * card.easiness);
  return {
    easiness: nextEasiness(card.easiness, quality),
    intervalDays,
    repetitions,
    nextReviewDate: addDays(today, intervalDays),
  };
};
