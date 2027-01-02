import { LEVELS } from "../data/curriculum.js";
import { SYNONYMS } from "../data/synonyms.js";
import { checkTyped } from "./exerciseService.js";
import { BASE_LANGUAGES, LANGUAGE_CODES, baseLanguageFor } from "../config/languages.js";

// How a word is read, for scripts a beginner can't sound out yet. Lessons
// show it under the word.
const READING = { zh: "pinyin", ja: "romaji" };

// Path order: each unit's lessons, then the unit checkpoint ("test").
// Ids look like "a1-u2-l1" / "a1-u2-test" and are what progress rows store.
const nodes = [];

const levels = LEVELS.map((level) => ({
  ...level,
  units: level.units.map((unit, u) => {
    const unitId = `${level.id.toLowerCase()}-u${u + 1}`;
    const lessons = unit.lessons.map((lesson, l) => ({
      id: `${unitId}-l${l + 1}`,
      type: "lesson",
      title: lesson.title,
      items: lesson.items,
    }));
    const checkpoint = {
      id: `${unitId}-test`,
      type: "checkpoint",
      title: { en: `${unit.title.en} Checkpoint`, es: `Prueba: ${unit.title.es}` },
      items: lessons.flatMap((lesson) => lesson.items),
    };

    const unitNodes = [...lessons, checkpoint].map((node) => ({
      ...node,
      level: level.id,
      unitId,
      unitTitle: unit.title,
      unitIcon: unit.icon,
    }));
    nodes.push(...unitNodes);

    return { id: unitId, title: unit.title, icon: unit.icon, nodes: unitNodes };
  }),
}));

// A title or description ({ en, es }) in the language the learner reads the
// app in: the one their meanings are in (baseLanguageFor).
export const inBase = (text, language, preferred) => text[baseLanguageFor(language, preferred)];

const nodeIndex = new Map(nodes.map((node, i) => [node.id, i]));

export const getNode = (id) => nodes[nodeIndex.get(id)];

export const getNodeOrder = () => nodes.map((node) => node.id);

// `preferred` is the language the learner chose to learn from
// (users.base_language): the meaning is in it, or in the other one when it's
// the language being learned (baseLanguageFor).
const toCard = (item, language, preferred) => ({
  term: item[language],
  meaning: item[baseLanguageFor(language, preferred)],
  hint: READING[language] ? item[READING[language]] : undefined,
});

export const getNodeCards = (node, language, preferred) =>
  node.items.map((item) => toCard(item, language, preferred));

// Every word of the node's level, used as wrong-answer options.
export const getLevelCards = (levelId, language, preferred) =>
  nodes
    .filter((node) => node.level === levelId && node.type === "lesson")
    .flatMap((node) => getNodeCards(node, language, preferred));

// Sequential unlocking, counted from the furthest node completed: the one
// after it is "current" and the rest is locked. A node skipped on the way is
// "available": that only happens when a lesson is added to a part the learner
// had already passed, and it never locks what was open. Once nothing is left
// ahead, the first available node is the current one.
export const findCurrentNode = (completedIds) => {
  const furthest = nodes.findLastIndex((node) => completedIds.has(node.id));
  return nodes[furthest + 1] ?? nodes.find((node) => !completedIds.has(node.id)) ?? null;
};

export const computeStatuses = (completedIds) => {
  const current = findCurrentNode(completedIds);
  const furthest = nodes.findLastIndex((node) => completedIds.has(node.id));
  const statusOf = (node, i) => {
    if (completedIds.has(node.id)) return "completed";
    if (node === current) return "current";
    return i < furthest ? "available" : "locked";
  };
  return new Map(nodes.map((node, i) => [node.id, statusOf(node, i)]));
};

// A level is "coming_soon" with no lessons, "locked" while every node in it
// is locked, otherwise "open". Locked levels add each lesson's words, so the
// learner can see what's ahead; they come from the same curriculum file the
// lessons use, and the lessons themselves still answer 403 until unlocked.
const levelStatus = (level, statuses) => {
  const ids = level.units.flatMap((unit) => unit.nodes.map((node) => node.id));
  if (ids.length === 0) return "coming_soon";
  return ids.every((id) => statuses.get(id) === "locked") ? "locked" : "open";
};

export const buildPath = (progressById, language, preferred) => {
  const statuses = computeStatuses(new Set(progressById.keys()));
  const shown = (text) => inBase(text, language, preferred);

  return levels.map((level) => {
    const status = levelStatus(level, statuses);

    const units = level.units.map((unit) => ({
      id: unit.id,
      title: shown(unit.title),
      icon: unit.icon,
      nodes: unit.nodes.map((node) => ({
        id: node.id,
        type: node.type,
        title: shown(node.title),
        wordCount: node.items.length,
        status: statuses.get(node.id),
        stars: progressById.get(node.id)?.stars || 0,
        ...(status === "locked" &&
          node.type === "lesson" && { words: getNodeCards(node, language, preferred) }),
      })),
    }));
    const all = units.flatMap((unit) => unit.nodes);

    return {
      id: level.id,
      title: shown(level.title),
      description: shown(level.description),
      status,
      completed: all.filter((node) => node.status === "completed").length,
      total: all.length,
      units,
    };
  });
};

export const nextNodeAfter = (id) => nodes[nodeIndex.get(id) + 1] || null;

const hasWord = (item, lang) => typeof item[lang] === "string" && item[lang].trim() !== "";

// Checked at startup, so bad content stops the deploy instead of a lesson:
// - every word has English and Spanish, the languages learners learn from
//   (BASE_LANGUAGES). The other languages are optional;
// - so do the titles of levels, units and lessons, and level descriptions;
// - a level never has the same word twice in one language, or a
//   multiple-choice question could have two right answers. Words without
//   that language don't count.
export const checkContent = (levels) => {
  for (const level of levels) {
    const lessons = level.units.flatMap((unit) => unit.lessons);
    const texts = [level.title, level.description, ...level.units.map((unit) => unit.title)];
    for (const text of [...texts, ...lessons.map((lesson) => lesson.title)]) {
      for (const lang of BASE_LANGUAGES) {
        if (!text || !hasWord(text, lang)) {
          throw new Error(
            `Missing ${lang} title for "${text?.en ?? text?.es ?? "?"}" in ${level.id}`,
          );
        }
      }
    }
    for (const lesson of lessons) {
      for (const item of lesson.items) {
        for (const lang of BASE_LANGUAGES) {
          if (!hasWord(item, lang)) {
            const word = item.en ?? item.es ?? "?";
            throw new Error(`Missing ${lang} for "${word}" in ${level.id}, "${lesson.title.en}"`);
          }
        }
      }
    }

    const items = lessons.flatMap((lesson) => lesson.items);
    for (const lang of LANGUAGE_CODES) {
      const seen = new Set();
      for (const item of items.filter((word) => hasWord(word, lang))) {
        const key = item[lang].toLowerCase();
        if (seen.has(key)) {
          throw new Error(`Duplicate ${lang} word "${item[lang]}" in ${level.id}`);
        }
        seen.add(key);
      }
    }
  }
};

checkContent(LEVELS);

// Also checked at startup:
// - every synonym belongs to a word of the lessons, so a word that is renamed
//   doesn't leave its synonyms behind;
// - a synonym is never another word of the same level, or typing that other
//   word by mistake would count as right.
export const checkSynonyms = (levels, synonyms) => {
  const levelItems = levels.map((level) => ({
    id: level.id,
    items: level.units.flatMap((unit) => unit.lessons.flatMap((lesson) => lesson.items)),
  }));
  for (const [lang, words] of Object.entries(synonyms)) {
    for (const [term, others] of Object.entries(words)) {
      const homes = levelItems.filter(({ items }) => items.some((item) => item[lang] === term));
      if (homes.length === 0) {
        throw new Error(`Synonyms for "${term}" (${lang}), which no lesson teaches`);
      }
      for (const { id, items } of homes) {
        for (const item of items.filter((word) => word[lang] !== term && hasWord(word, lang))) {
          const clash = others.find((other) => checkTyped(other, item[lang], lang).correct);
          if (clash) {
            throw new Error(`Synonym "${clash}" of "${term}" is another ${lang} word in ${id}`);
          }
        }
      }
    }
  }
};

checkSynonyms(LEVELS, SYNONYMS);

// The languages that can be learned: every word of every level has them.
// English and Spanish always do (checkContent); a language missing any word
// shows "Coming soon" instead, and its learners keep their progress.
export const languagesWithContent = (levels) => {
  const items = levels.flatMap((level) =>
    level.units.flatMap((unit) => unit.lessons.flatMap((lesson) => lesson.items)),
  );
  return new Set(LANGUAGE_CODES.filter((lang) => items.every((item) => hasWord(item, lang))));
};

const available = languagesWithContent(LEVELS);

export const isLanguageAvailable = (code) => available.has(code);

export const getLanguages = () =>
  LANGUAGE_CODES.map((code) => ({ code, available: isLanguageAvailable(code) }));
