import { getNode, getNodeOrder } from "./curriculumService.js";

// The badges and the rule to earn each one. Earned badges are stored in
// user_badges by id (models/badgeModel.js), so an id must never change.
// `icon` is a name from client/src/lib/icons.js.
export const BADGES = [
  {
    id: "on-fire",
    name: "On Fire",
    description: "Practice 7 days in a row.",
    icon: "flame",
  },
  {
    id: "first-hundred",
    name: "First Hundred",
    description: "Learn 100 words.",
    icon: "book",
  },
  {
    id: "speed-run",
    name: "Speed Run",
    description: "Finish a lesson in under 90 seconds with 80% or more.",
    icon: "bolt",
  },
  {
    id: "explorer",
    name: "Explorer",
    description: "Study 3 different languages.",
    icon: "globe",
  },
  {
    id: "a1-graduate",
    name: "A1 Graduate",
    description: "Score 90% or more on every A1 lesson and checkpoint in one language.",
    icon: "trophy",
  },
  {
    id: "night-owl",
    name: "Night Owl",
    description: "Finish a lesson between 11 PM and 4 AM.",
    icon: "moon",
  },
];

export const STREAK_DAYS = 7;
export const WORDS = 100;
export const SPEED_RUN_SECONDS = 90;
export const SPEED_RUN_MIN_SCORE = 80;
export const LANGUAGES = 3;
export const GRADUATE_MIN_SCORE = 90;

// Every A1 lesson and checkpoint, by id: what A1 Graduate needs.
export const A1_NODE_IDS = getNodeOrder().filter((id) => getNode(id).level === "A1");

// 11 PM to 3:59 AM in the learner's time zone.
export const isNightHour = (hour) => hour >= 23 || hour < 4;

const DAY_MS = 24 * 60 * 60 * 1000;

// The longest run of consecutive days among `days` ("YYYY-MM-DD", any order).
export const longestStreak = (days) => {
  const sorted = [...new Set(days)]
    .map((day) => Date.parse(`${day}T00:00:00Z`))
    .sort((a, b) => a - b);
  let longest = 0;
  let run = 0;
  sorted.forEach((day, i) => {
    run = i > 0 && day - sorted[i - 1] === DAY_MS ? run + 1 : 1;
    longest = Math.max(longest, run);
  });
  return longest;
};

// `facts` about the learner (badgeModel.getBadgeFacts), plus `lesson` when a
// lesson was just finished: { seconds, score, hour }. Speed Run and Night Owl
// can only be earned right as a lesson ends, so they need it.
const RULES = {
  "on-fire": (f) => f.longestStreak >= STREAK_DAYS,
  "first-hundred": (f) => f.wordsLearned >= WORDS,
  "speed-run": (f) =>
    Boolean(f.lesson) &&
    f.lesson.seconds < SPEED_RUN_SECONDS &&
    f.lesson.score >= SPEED_RUN_MIN_SCORE,
  explorer: (f) => f.languages >= LANGUAGES,
  "a1-graduate": (f) => f.a1Graduate,
  "night-owl": (f) => Boolean(f.lesson) && f.lesson.hour !== null && isNightHour(f.lesson.hour),
};

// The ids of the badges the facts earn, earned before or not.
export const earnedBadgeIds = (facts) =>
  BADGES.filter((badge) => RULES[badge.id](facts)).map((b) => b.id);

export const getBadge = (id) => BADGES.find((badge) => badge.id === id);
