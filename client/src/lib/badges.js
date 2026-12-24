// When a badge was earned, as "Dec 3, 2026" ("3 dic 2026" in Spanish) in the
// learner's own calendar.
export const earnedOn = (earnedAt, locale = "en") =>
  new Intl.DateTimeFormat(locale, { month: "short", day: "numeric", year: "numeric" }).format(
    new Date(earnedAt),
  );

// A badge's name or description in the interface language: the dictionary
// has them by the server's badge id; a badge it doesn't know keeps the
// server's (English) text.
export const badgeText = (t, badge, field) => {
  const key = `badge.${badge.id}.${field}`;
  const text = t(key);
  return text === key ? badge[field] : text;
};

// The earned badges, newest first.
export const earnedBadges = (badges) =>
  badges
    .filter((badge) => badge.earnedAt)
    .sort((a, b) => new Date(b.earnedAt) - new Date(a.earnedAt));

// How long the badge toast stays up, unless the pointer or focus is on it.
export const TOAST_MS = 8000;
