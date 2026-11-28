export const XP_PER_LEVEL = 100;

// Every 100 XP is a level: 0-99 XP is level 1, 100-199 is level 2, and so on.
export const xpLevel = (totalXp) => Math.floor(Math.max(0, totalXp) / XP_PER_LEVEL) + 1;
