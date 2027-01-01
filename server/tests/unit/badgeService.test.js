import { describe, it, expect } from "vitest";
import {
  A1_NODE_IDS,
  BADGES,
  earnedBadgeIds,
  isNightHour,
  longestStreak,
} from "../../src/services/badgeService.js";

// A learner who has earned nothing; each test changes one fact.
const none = { longestStreak: 1, wordsLearned: 0, languages: 1, a1Graduate: false, lesson: null };
const lesson = { seconds: 300, score: 100, hour: 12 };
const earns = (facts) => earnedBadgeIds({ ...none, ...facts });

describe("the badges", () => {
  it("are six, each with a unique id, a name, a description and an icon", () => {
    expect(BADGES).toHaveLength(6);
    expect(new Set(BADGES.map((b) => b.id)).size).toBe(6);
    for (const badge of BADGES) {
      expect(badge).toEqual({
        id: expect.stringMatching(/^[a-z0-9-]{1,32}$/),
        name: expect.any(String),
        description: expect.any(String),
        icon: expect.any(String),
      });
    }
  });

  it("need every A1 lesson and checkpoint for A1 Graduate", () => {
    expect(A1_NODE_IDS[0]).toBe("a1-u1-l1");
    expect(A1_NODE_IDS.every((id) => id.startsWith("a1-"))).toBe(true);
    expect(A1_NODE_IDS.at(-1)).toMatch(/-test$/);
  });
});

describe("longestStreak", () => {
  it("is the longest run of consecutive days, in any order", () => {
    expect(longestStreak([])).toBe(0);
    expect(longestStreak(["2026-12-01"])).toBe(1);
    expect(longestStreak(["2026-12-03", "2026-12-01", "2026-12-02", "2026-12-05"])).toBe(3);
    expect(longestStreak(["2026-12-01", "2026-12-01", "2026-12-02"])).toBe(2);
  });

  it("crosses months, years and daylight saving time", () => {
    expect(longestStreak(["2026-12-31", "2027-01-01", "2027-01-02"])).toBe(3);
    expect(longestStreak(["2026-03-07", "2026-03-08", "2026-03-09"])).toBe(3);
  });
});

describe("isNightHour", () => {
  it("is 11 PM to 3:59 AM", () => {
    expect([22, 23, 0, 3, 4].map(isNightHour)).toEqual([false, true, true, true, false]);
  });
});

describe("earnedBadgeIds", () => {
  it("is empty for a learner who has done little", () => {
    expect(earns({})).toEqual([]);
    expect(earns({ lesson })).toEqual([]);
  });

  it("gives On Fire from 7 days in a row", () => {
    expect(earns({ longestStreak: 6 })).toEqual([]);
    expect(earns({ longestStreak: 7 })).toEqual(["on-fire"]);
  });

  it("gives First Hundred from 100 words", () => {
    expect(earns({ wordsLearned: 99 })).toEqual([]);
    expect(earns({ wordsLearned: 100 })).toEqual(["first-hundred"]);
  });

  it("gives Speed Run to a lesson under 2 minutes with 80% or more", () => {
    expect(earns({ lesson: { ...lesson, seconds: 119, score: 80 } })).toEqual(["speed-run"]);
    expect(earns({ lesson: { ...lesson, seconds: 120 } })).toEqual([]);
    expect(earns({ lesson: { ...lesson, seconds: 10, score: 79 } })).toEqual([]);
  });

  it("gives Explorer from 3 languages", () => {
    expect(earns({ languages: 2 })).toEqual([]);
    expect(earns({ languages: 3 })).toEqual(["explorer"]);
  });

  it("gives A1 Graduate when the facts say so", () => {
    expect(earns({ a1Graduate: true })).toEqual(["a1-graduate"]);
  });

  it("gives Night Owl to a lesson finished at night", () => {
    expect(earns({ lesson: { ...lesson, hour: 23 } })).toEqual(["night-owl"]);
    expect(earns({ lesson: { ...lesson, hour: 4 } })).toEqual([]);
    // An unknown hour earns nothing.
    expect(earns({ lesson: { ...lesson, hour: null } })).toEqual([]);
  });

  it("never gives Speed Run or Night Owl without a lesson", () => {
    expect(earns({ lesson: null })).toEqual([]);
  });

  it("gives every badge earned at once, in their order", () => {
    expect(
      earns({
        longestStreak: 30,
        wordsLearned: 500,
        languages: 4,
        a1Graduate: true,
        lesson: { seconds: 45, score: 100, hour: 0 },
      }),
    ).toEqual(BADGES.map((b) => b.id));
  });
});
