import { describe, it, expect } from "vitest";
import { LEVELS } from "../../src/data/curriculum.js";
import {
  buildPath,
  checkContent,
  checkSynonyms,
  computeStatuses,
  getLanguages,
  languagesWithContent,
  findCurrentNode,
  getLevelCards,
  getNode,
  getNodeCards,
  getNodeOrder,
  nextNodeAfter,
} from "../../src/services/curriculumService.js";
import { LANGUAGE_CODES, baseLanguageFor } from "../../src/config/languages.js";

const order = getNodeOrder();
const a1 = order.filter((id) => id.startsWith("a1-"));
const a2 = order.filter((id) => id.startsWith("a2-"));

// Progress rows as getLessonProgress returns them: Map(lesson_id -> row).
const progressFor = (ids, stars = 3) =>
  new Map(ids.map((id) => [id, { lesson_id: id, best_score: 100, stars, attempts: 1 }]));

describe("path order", () => {
  it("has ids the lesson routes accept, A1 before A2", () => {
    // Same pattern as lessonParamValidators: a node with another id could
    // never be opened or completed.
    for (const id of order) expect(id).toMatch(/^a[12]-u\d+-(l\d+|test)$/);
    expect(a1.length).toBeGreaterThan(0);
    expect(a2.length).toBeGreaterThan(0);
    expect(order).toEqual([...a1, ...a2]);
  });

  it("ends every unit with its checkpoint, which reviews all the unit's words", () => {
    const checkpoints = order.filter((id) => id.endsWith("-test"));
    for (const id of checkpoints) {
      const checkpoint = getNode(id);
      const lessons = order
        .map(getNode)
        .filter((node) => node.unitId === checkpoint.unitId && node.type === "lesson");
      expect(nextNodeAfter(lessons.at(-1).id).id).toBe(id);
      expect(checkpoint.items).toEqual(lessons.flatMap((lesson) => lesson.items));
    }
  });
});

describe("computeStatuses (sequential unlocking)", () => {
  it("opens only the first node for a new user", () => {
    const statuses = computeStatuses(new Set());
    expect(statuses.get(order[0])).toBe("current");
    for (const id of order.slice(1)) expect(statuses.get(id)).toBe("locked");
  });

  it("unlocks exactly the node after the completed ones", () => {
    const statuses = computeStatuses(new Set(order.slice(0, 3)));
    expect(order.slice(0, 3).map((id) => statuses.get(id))).toEqual([
      "completed",
      "completed",
      "completed",
    ]);
    expect(statuses.get(order[3])).toBe("current");
    expect(order.slice(4).every((id) => statuses.get(id) === "locked")).toBe(true);
  });

  it("keeps A2 locked until the last A1 checkpoint is done", () => {
    const almost = computeStatuses(new Set(a1.slice(0, -1)));
    expect(almost.get(a1.at(-1))).toBe("current");
    expect(almost.get(a2[0])).toBe("locked");

    const done = computeStatuses(new Set(a1));
    expect(done.get(a2[0])).toBe("current");
  });

  // As if the lessons after the second one of each A1 unit were added later.
  const newLessons = a1.filter((id) => /-l[3-6]$/.test(id));
  const old = a1.filter((id) => !newLessons.includes(id));

  it("keeps everything open for a learner who had passed A1 when lessons were added to it", () => {
    for (const done of [old, [...old, ...a2.slice(0, 2)]]) {
      const statuses = computeStatuses(new Set(done));
      const next = a2[done.length - old.length];
      expect(findCurrentNode(new Set(done)).id).toBe(next);
      expect(statuses.get(next)).toBe("current");
      expect(newLessons.every((id) => statuses.get(id) === "available")).toBe(true);
      expect(statuses.get(a2.at(-1))).toBe("locked");
    }
  });

  it("sends a learner with nothing left ahead to the lessons added behind", () => {
    const done = new Set([...old, ...a2]);
    expect(findCurrentNode(done).id).toBe(newLessons[0]);
    const statuses = computeStatuses(done);
    expect(statuses.get(newLessons[0])).toBe("current");
    expect(statuses.get(newLessons[1])).toBe("available");
  });

  it("marks everything completed when the whole path is done", () => {
    const statuses = computeStatuses(new Set(order));
    expect([...statuses.values()].every((s) => s === "completed")).toBe(true);
  });
});

describe("buildPath", () => {
  it("returns A1, A2, B1 and B2 with their progress counts", () => {
    const levels = buildPath(progressFor(a1.slice(0, 2)), "fr", "en");
    expect(levels.map((level) => level.id)).toEqual(["A1", "A2", "B1", "B2"]);
    expect(levels[0]).toMatchObject({ completed: 2, total: a1.length });
    expect(levels[1]).toMatchObject({ completed: 0, total: a2.length });
  });

  it("gives each node its status, best stars and word count", () => {
    const [first, second, third] = buildPath(progressFor(order.slice(0, 2), 2), "fr", "en")[0]
      .units[0].nodes;
    expect(first).toMatchObject({ id: order[0], status: "completed", stars: 2 });
    expect(second).toMatchObject({ status: "completed", stars: 2 });
    expect(third).toMatchObject({ status: "current", stars: 0 });
    expect(first.wordCount).toBe(getNode(order[0]).items.length);
  });

  it("doesn't send the words of an open level (they are loaded per lesson)", () => {
    const nodes = buildPath(new Map(), "fr", "en")[0].units.flatMap((unit) => unit.nodes);
    for (const node of nodes) {
      expect(node).not.toHaveProperty("items");
      expect(node).not.toHaveProperty("words");
    }
  });
});

describe("buildPath level status and previews", () => {
  const lessonsOf = (level) =>
    level.units.flatMap((unit) => unit.nodes).filter((node) => node.type === "lesson");

  it("marks B1 and B2 as coming soon, with no units", () => {
    const [, , b1, b2] = buildPath(new Map(), "fr", "en");
    for (const level of [b1, b2]) {
      expect(level).toMatchObject({ status: "coming_soon", completed: 0, total: 0, units: [] });
    }
  });

  it("opens A1 and locks A2 for a new learner", () => {
    const [a1Level, a2Level] = buildPath(new Map(), "fr", "en");
    expect(a1Level.status).toBe("open");
    expect(a2Level.status).toBe("locked");
  });

  it("keeps A2 locked until the last A1 checkpoint is done", () => {
    const [, almost] = buildPath(progressFor(a1.slice(0, -1)), "fr", "en");
    expect(almost.status).toBe("locked");
    const [, opened] = buildPath(progressFor(a1), "fr", "en");
    expect(opened.status).toBe("open");
    expect(lessonsOf(opened)[0]).not.toHaveProperty("words");
  });

  it("previews a locked level's words: term in the target, meaning in the base language", () => {
    const a2Level = buildPath(new Map(), "fr", "es")[1];
    const lessons = lessonsOf(a2Level);
    expect(lessons.length).toBeGreaterThan(0);
    for (const lesson of lessons) {
      expect(lesson.status).toBe("locked");
      expect(lesson.words).toEqual(getNodeCards(getNode(lesson.id), "fr", "es"));
      expect(lesson.words).toHaveLength(lesson.wordCount);
    }
    const first = getNode(lessons[0].id).items[0];
    expect(lessons[0].words[0]).toMatchObject({ term: first.fr, meaning: first.es });
  });

  it("gives meanings in English when the learner is learning Spanish", () => {
    const lesson = lessonsOf(buildPath(new Map(), "es", "es")[1])[0];
    const first = getNode(lesson.id).items[0];
    expect(lesson.words[0]).toMatchObject({ term: first.es, meaning: first.en });
  });

  it("adds a reading hint for Japanese and Chinese previews", () => {
    const lesson = lessonsOf(buildPath(new Map(), "ja", "en")[1])[0];
    const first = getNode(lesson.id).items[0];
    expect(lesson.words[0]).toEqual({ term: first.ja, meaning: first.en, hint: first.romaji });
  });

  it("doesn't repeat the words on checkpoints", () => {
    const a2Level = buildPath(new Map(), "fr", "en")[1];
    const checkpoints = a2Level.units
      .flatMap((unit) => unit.nodes)
      .filter((n) => n.type === "checkpoint");
    expect(checkpoints.length).toBeGreaterThan(0);
    for (const node of checkpoints) expect(node).not.toHaveProperty("words");
  });
});

describe("findCurrentNode / nextNodeAfter", () => {
  it("points a new user to the first lesson and a finished one to nothing", () => {
    expect(findCurrentNode(new Set()).id).toBe(order[0]);
    expect(findCurrentNode(new Set(order))).toBeNull();
  });

  it("goes from the last A1 node to the first A2 node, then ends", () => {
    // completeLesson relies on this to report levelCompleted.
    expect(nextNodeAfter(a1.at(-1))).toMatchObject({ id: a2[0], level: "A2" });
    expect(nextNodeAfter(order.at(-1))).toBeNull();
  });
});

describe("curriculum content", () => {
  it("has 216 words in A1 and 72 in A2, in lessons of 6", () => {
    expect(getLevelCards("A1", "es")).toHaveLength(216);
    expect(getLevelCards("A2", "es")).toHaveLength(72);
    const lessons = order.map(getNode).filter((node) => node.type === "lesson");
    expect(lessons.every((node) => node.items.length === 6)).toBe(true);
  });

  it("keeps the first lessons where they were: progress is stored by their position", () => {
    const words = (id) => getNode(id).items.map((item) => item.en);
    expect(words("a1-u1-l1")).toContain("hello");
    expect(words("a1-u1-l2")).toContain("nice to meet you");
    expect(words("a1-u4-l2")).toContain("delicious");
    expect(words("a1-u6-l2")).toContain("where is…?");
  });

  it.each(["A1", "A2"])("has no repeated word in %s for any language", (levelId) => {
    // A repeated word would make two options of a question correct.
    for (const language of LANGUAGE_CODES) {
      const terms = getLevelCards(levelId, language).map((card) => card.term.toLowerCase());
      expect(terms.every(Boolean)).toBe(true);
      expect(new Set(terms).size).toBe(terms.length);
    }
  });

  it("gives Chinese cards their pinyin, Japanese their romaji, and other languages no hint", () => {
    const [zh] = getLevelCards("A1", "zh");
    const [ja] = getLevelCards("A1", "ja");
    const [es] = getLevelCards("A1", "es");
    expect(zh).toMatchObject({ term: "你好", hint: "nǐ hǎo" });
    expect(ja).toMatchObject({ term: "こんにちは", meaning: "hello", hint: "konnichiwa" });
    expect(es.hint).toBeUndefined();
  });

  it("passes the startup content check", () => {
    expect(() => checkContent(LEVELS)).not.toThrow();
  });

  it("has every word of the path in Japanese with its romaji", () => {
    for (const level of ["A1", "A2"]) {
      const cards = getLevelCards(level, "ja");
      expect(cards.every((c) => c.term && c.hint && /^[\x20-\x7e…āīūēō]+$/.test(c.hint)), level).toBe(true);
    }
  });
});

describe("checkSynonyms (run at startup)", () => {
  const items = [
    { en: "job", es: "el trabajo" },
    { en: "to work", es: "trabajar" },
  ];
  const levels = [{ id: "A2", units: [{ title: "Unit", lessons: [{ title: "Lesson", items }] }] }];

  it("accepts a synonym that is no other word", () => {
    expect(() => checkSynonyms(levels, { es: { "el trabajo": ["empleo"] } })).not.toThrow();
  });

  it("rejects synonyms of a word no lesson teaches", () => {
    expect(() => checkSynonyms(levels, { es: { empleo: ["trabajo"] } })).toThrow(
      'Synonyms for "empleo" (es)',
    );
  });

  it("rejects a synonym that would be graded as another word of the level", () => {
    // "to" is dropped like an article, so "work" is also "to work".
    expect(() => checkSynonyms(levels, { en: { job: ["work"] } })).toThrow(
      'Synonym "work" of "job" is another en word in A2',
    );
  });
});

describe("titles", () => {
  const titlesOf = (language, preferred) =>
    buildPath(new Map(), language, preferred).flatMap((level) => [
      level.title,
      level.description,
      ...level.units.flatMap((unit) => [unit.title, ...unit.nodes.map((node) => node.title)]),
    ]);

  it("are all in Spanish for a learner who speaks Spanish, and none is left in English", () => {
    const english = titlesOf("fr", "en");
    const spanish = titlesOf("fr", "es");
    expect(spanish).toContain("Primeras palabras");
    expect(spanish).toContain("Prueba: Primeras palabras");
    spanish.forEach((title, i) => {
      expect(title, english[i]).toEqual(expect.any(String));
      expect(title).not.toBe(english[i]);
    });
  });

  it("are in English while learning Spanish, and in Spanish while learning English", () => {
    expect(titlesOf("es", "es")).toEqual(titlesOf("fr", "en"));
    expect(titlesOf("en", "en")).toEqual(titlesOf("fr", "es"));
  });
});

describe("checkContent (run at startup)", () => {
  const both = (text) => ({ en: text, es: `${text} (es)` });
  // One level with one lesson holding the given words.
  const level = (id, items) => ({
    id,
    title: both("Level"),
    description: both("About it"),
    units: [{ title: both("Unit"), lessons: [{ title: both("Lesson"), items }] }],
  });
  const word = (en, es, more = {}) => ({ en, es, ...more });

  it("requires English and Spanish on every word", () => {
    expect(() => checkContent([level("A1", [word("hello", undefined)])])).toThrow(
      'Missing es for "hello" in A1, "Lesson"',
    );
    expect(() => checkContent([level("B1", [word(undefined, "hola")])])).toThrow(
      'Missing en for "hola" in B1, "Lesson"',
    );
  });

  it("requires English and Spanish on every title and level description", () => {
    const ok = level("A1", [word("hello", "hola")]);
    expect(() => checkContent([ok])).not.toThrow();
    const unit = ok.units[0];
    for (const bad of [
      { ...ok, title: { en: "Level" } },
      { ...ok, description: undefined },
      { ...ok, units: [{ ...unit, title: "Unit" }] },
      { ...ok, units: [{ ...unit, lessons: [{ ...unit.lessons[0], title: { en: "Lesson" } }] }] },
    ]) {
      expect(() => checkContent([bad])).toThrow(/Missing (en|es) title/);
    }
  });

  it("counts a blank or non-text word as missing", () => {
    expect(() => checkContent([level("A1", [word("hello", "  ")])])).toThrow("Missing es");
    expect(() => checkContent([level("A1", [word(42, "hola")])])).toThrow("Missing en");
  });

  it("lets the other languages be missing", () => {
    const items = [word("hello", "hola", { fr: "bonjour" }), word("bye", "adiós")];
    expect(() => checkContent([level("B1", items)])).not.toThrow();
  });

  it("refuses the same word twice in a level, whatever its case", () => {
    const items = [word("hello", "hola"), word("hi", "Hola")];
    expect(() => checkContent([level("A1", items)])).toThrow('Duplicate es word "Hola" in A1');
  });

  it("allows the same word in different levels, and doesn't compare missing words", () => {
    const levels = [
      level("A1", [word("hello", "hola")]),
      level("A2", [word("hello", "hola"), word("bye", "adiós")]),
    ];
    expect(() => checkContent(levels)).not.toThrow();
  });
});

describe("languages with content", () => {
  const lesson = (items) => ({ id: "A1", units: [{ title: "U", lessons: [{ title: "L", items }] }] });

  it("counts a language only when every word has it", () => {
    const levels = [
      lesson([{ en: "hello", es: "hola", fr: "bonjour", de: "hallo" }]),
      { ...lesson([{ en: "bye", es: "adiós", fr: "au revoir", de: " " }]), id: "A2" },
    ];
    expect([...languagesWithContent(levels)]).toEqual(["en", "es", "fr"]);
  });

  it("ignores levels without lessons, like B1 and B2 for now", () => {
    const levels = [lesson([{ en: "hello", es: "hola", fr: "bonjour" }]), { id: "B1", units: [] }];
    expect(languagesWithContent(levels).has("fr")).toBe(true);
  });

  it("has all 9 languages available today, in the usual order", () => {
    expect(getLanguages()).toEqual(LANGUAGE_CODES.map((code) => ({ code, available: true })));
  });
});

describe("the base language (what meanings are in)", () => {
  it("is the learner's choice, unless it's the language being learned", () => {
    expect(baseLanguageFor("fr", "es")).toBe("es");
    expect(baseLanguageFor("fr", "en")).toBe("en");
    expect(baseLanguageFor("es", "es")).toBe("en");
    expect(baseLanguageFor("en", "en")).toBe("es");
    expect(baseLanguageFor("en", "es")).toBe("es");
  });

  it("is English without a choice, or Spanish for learners of English", () => {
    expect(baseLanguageFor("ja")).toBe("en");
    expect(baseLanguageFor("en")).toBe("es");
  });

  it("gives lesson cards their meaning in it", () => {
    const node = getNode("a1-u1-l1");
    const [first] = node.items;
    expect(getNodeCards(node, "fr", "es")[0]).toMatchObject({ term: first.fr, meaning: first.es });
    expect(getNodeCards(node, "fr", "en")[0]).toMatchObject({ term: first.fr, meaning: first.en });
    expect(getNodeCards(node, "es", "es")[0]).toMatchObject({ term: first.es, meaning: first.en });
    expect(getLevelCards("A1", "de", "es").every((card) => card.meaning)).toBe(true);
  });
});
