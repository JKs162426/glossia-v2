const dateFormat = new Intl.DateTimeFormat("en", {
  month: "short",
  day: "numeric",
  year: "numeric",
});

// When a badge was earned, as "Dec 3, 2026" in the learner's own calendar.
export const earnedOn = (earnedAt) => dateFormat.format(new Date(earnedAt));

// The earned badges, newest first.
export const earnedBadges = (badges) =>
  badges
    .filter((badge) => badge.earnedAt)
    .sort((a, b) => new Date(b.earnedAt) - new Date(a.earnedAt));

// How long the badge toast stays up, unless the pointer or focus is on it.
export const TOAST_MS = 8000;
