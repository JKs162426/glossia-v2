import { describe, it, expect } from "vitest";
import {
  NEW_CARD,
  addDays,
  nextEasiness,
  scheduleReview,
} from "../../src/services/spacedRepetition.js";

// Reviews a card on each of `days` in turn with the same grade.
const reviewOn = (days, quality, card = NEW_CARD) =>
  days.reduce((c, day) => scheduleReview(c, quality, day), card);

describe("addDays", () => {
  it("adds calendar days across months, years and leap days", () => {
    expect(addDays("2026-11-29", 1)).toBe("2026-11-30");
    expect(addDays("2026-11-29", 6)).toBe("2026-12-05");
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2028-02-28", 1)).toBe("2028-02-29");
  });
});

describe("nextEasiness", () => {
  it("goes up 0.1 for Got it, down for Hard and Missed", () => {
    expect(nextEasiness(2.5, 5)).toBe(2.6);
    expect(nextEasiness(2.5, 3)).toBe(2.36);
    expect(nextEasiness(2.5, 0)).toBe(1.7);
  });

  it("never goes below 1.3", () => {
    expect(nextEasiness(1.3, 0)).toBe(1.3);
    expect(nextEasiness(1.4, 3)).toBe(1.3);
  });
});

describe("scheduleReview", () => {
  it("brings a missed card back tomorrow and starts it over", () => {
    const learned = reviewOn(["2026-11-01", "2026-11-02"], 5);
    const missed = scheduleReview(learned, 0, learned.nextReviewDate);
    expect(missed).toMatchObject({
      repetitions: 0,
      intervalDays: 1,
      nextReviewDate: addDays(learned.nextReviewDate, 1),
    });
    expect(missed.easiness).toBeLessThan(learned.easiness);
  });

  it("spaces a card 1 day, then 6, then 2+ weeks when it's known each time", () => {
    const first = scheduleReview(NEW_CARD, 5, "2026-11-01");
    expect(first).toMatchObject({ repetitions: 1, intervalDays: 1, nextReviewDate: "2026-11-02" });

    const second = scheduleReview(first, 5, first.nextReviewDate);
    expect(second).toMatchObject({ repetitions: 2, intervalDays: 6, nextReviewDate: "2026-11-08" });

    const third = scheduleReview(second, 5, second.nextReviewDate);
    expect(third.repetitions).toBe(3);
    expect(third.intervalDays).toBeGreaterThanOrEqual(14);
    expect(third.nextReviewDate).toBe(addDays("2026-11-08", third.intervalDays));
  });

  it("grows the interval more slowly for Hard than for Got it", () => {
    const days = ["2026-11-01", "2026-11-02", "2026-11-08"];
    const hard = reviewOn(days, 3);
    const easy = reviewOn(days, 5);
    expect(hard.intervalDays).toBeLessThan(easy.intervalDays);
    expect(hard.intervalDays).toBeGreaterThan(6);
  });

  it("keeps the schedule when a card is known before it's due", () => {
    const card = scheduleReview(scheduleReview(NEW_CARD, 5, "2026-11-01"), 5, "2026-11-02");
    expect(card.nextReviewDate).toBe("2026-11-08");
    expect(scheduleReview(card, 5, "2026-11-03")).toEqual(card);
  });

  it("still starts over a card missed before it's due", () => {
    const card = scheduleReview(scheduleReview(NEW_CARD, 5, "2026-11-01"), 5, "2026-11-02");
    expect(scheduleReview(card, 0, "2026-11-03")).toMatchObject({
      repetitions: 0,
      nextReviewDate: "2026-11-04",
    });
  });

  it("treats a card due in the past (an overdue one) as due", () => {
    const first = scheduleReview(NEW_CARD, 5, "2026-11-01");
    const late = scheduleReview(first, 5, "2026-11-20");
    expect(late).toMatchObject({ repetitions: 2, nextReviewDate: "2026-11-26" });
  });
});
