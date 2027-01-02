import { describe, it, expect } from "vitest";
import {
  buildExercises,
  checkTyped,
  gradeAnswers,
  wordsAsked,
} from "../../src/services/exerciseService.js";
import {
  getLevelCards,
  getNode,
  getNodeCards,
  getNodeOrder,
} from "../../src/services/curriculumService.js";

const makeCards = (count, prefix = "") =>
  Array.from({ length: count }, (_, i) => ({
    term: `${prefix}term${i}`,
    meaning: `${prefix}meaning${i}`,
  }));

// The same cases as client/src/lib/exercises.test.js: both must agree, or
// the lesson would say "Correct!" and the server would count it wrong.
describe("checkTyped", () => {
  it.each([
    ["perro", "el perro", "es"],
    ["El Perro", "el perro", "es"],
    ["Hund", "der Hund", "de"],
    ["eau", "l'eau", "fr"],
    ["l’eau", "l'eau", "fr"],
    ["eat", "to eat", "en"],
  ])("accepts %j for %j (%s)", (input, expected, language) => {
    expect(checkTyped(input, expected, language)).toEqual({ correct: true });
  });

  // Many keyboards make accents and ¿ ? hard to type: only the letters count.
  it.each([
    ["cafe", "el café", "es"],
    ["como estas", "¿cómo estás?", "es"],
    ["Como estas?", "¿cómo estás?", "es"],
    ["nino", "el niño", "es"],
    ["uber", "über", "de"],
  ])("accepts %j for %j without accents or question marks", (input, expected, language) => {
    expect(checkTyped(input, expected, language)).toEqual({ correct: true });
  });

  it.each([
    ["im fine", "I'm fine", "en"],
    ["I´m fine", "I'm fine", "en"],
    ["i dont understand", "I don't understand", "en"],
    ["its hot", "it's hot", "en"],
    ["leau", "l'eau", "fr"],
  ])("accepts %j for %j without the apostrophe", (input, expected, language) => {
    expect(checkTyped(input, expected, language)).toEqual({ correct: true });
  });

  it.each([
    ["carro", "el coche", "es", ["carro", "auto"]],
    ["El auto", "el coche", "es", ["carro", "auto"]],
    ["the store", "shop", "en", ["store"]],
    ["start", "to begin", "en", ["to start"]],
  ])("accepts the synonym %j for %j (%s)", (input, expected, language, synonyms) => {
    expect(checkTyped(input, expected, language, synonyms)).toEqual({ correct: true });
  });

  it("still accepts the word itself, and rejects others, when there are synonyms", () => {
    expect(checkTyped("coche", "el coche", "es", ["carro"]).correct).toBe(true);
    expect(checkTyped("casa", "el coche", "es", ["carro"]).correct).toBe(false);
    expect(checkTyped("carro", "el coche", "es").correct).toBe(false);
  });

  it("still needs the right letters", () => {
    expect(checkTyped("como esta", "¿cómo estás?", "es").correct).toBe(false);
    expect(checkTyped("cafa", "el café", "es").correct).toBe(false);
    expect(checkTyped("i am fine", "I'm fine", "en").correct).toBe(false);
  });

  it("rejects a different word, or one that only starts like the answer", () => {
    expect(checkTyped("gato", "el perro", "es").correct).toBe(false);
    expect(checkTyped("per", "el perro", "es").correct).toBe(false);
    expect(checkTyped("", "el perro", "es").correct).toBe(false);
  });

  it("only strips articles of the lesson's language", () => {
    expect(checkTyped("der perro", "el perro", "es").correct).toBe(false);
  });
});

describe("buildExercises", () => {
  // What a lesson uses: its 6 words, plus every word of the level as
  // distractors (so the lesson's own words appear in both lists).
  const lessonCards = makeCards(6);
  const levelCards = [...lessonCards, ...makeCards(30, "other-")];
  const lesson = (language = "es", canSpeak = false) =>
    buildExercises({ type: "lesson", cards: lessonCards, distractors: levelCards, language, canSpeak });
  const checkpoint = (language = "es", canSpeak = false) =>
    buildExercises({ type: "checkpoint", cards: makeCards(12), distractors: levelCards, language, canSpeak });

  it.each([
    ["es", 16, 13],
    ["ru", 12, 11],
  ])(
    "in %s, builds %i exercises for every lesson and %i for every checkpoint",
    (language, perLesson, perCheckpoint) => {
      for (const id of getNodeOrder()) {
        const node = getNode(id);
        const exercises = buildExercises({
          type: node.type,
          cards: getNodeCards(node, language),
          distractors: getLevelCards(node.level, language),
          language,
          canSpeak: true,
        });
        expect(exercises, id).toHaveLength(node.type === "checkpoint" ? perCheckpoint : perLesson);
      }
    },
  );

  it("gives every exercise its position as id", () => {
    expect(lesson().map((e) => e.id)).toEqual([...Array(16).keys()]);
  });

  it("starts a lesson by showing every word once (recognition before recall)", () => {
    const exercises = lesson();
    expect(exercises.slice(0, 3).every((e) => e.type === "choice")).toBe(true);
    expect(exercises[3]).toMatchObject({ type: "match" });
    expect(exercises[3].pairs).toHaveLength(5);

    const shown = exercises.filter((e) => e.type === "choice").map((e) => e.card.term);
    expect(shown.sort()).toEqual(lessonCards.map((c) => c.term).sort());
  });

  it("offers 4 different options that include the answer exactly once", () => {
    for (const build of [lesson, checkpoint]) {
      for (const exercise of build().filter((e) => e.options)) {
        expect(exercise.options).toHaveLength(4);
        expect(new Set(exercise.options).size).toBe(4);
        expect(exercise.options.filter((o) => o === exercise.answer)).toHaveLength(1);
      }
    }
  });

  it("asks the meaning in choice exercises and the word in reverse ones", () => {
    for (const exercise of checkpoint()) {
      if (exercise.type === "choice") expect(exercise.answer).toBe(exercise.card.meaning);
      if (exercise.type === "reverse") expect(exercise.answer).toBe(exercise.card.term);
    }
  });

  it("asks to type the word in languages with a Latin keyboard", () => {
    for (const build of [lesson, checkpoint]) {
      const types = build("es", true).map((e) => e.type);
      expect(types.filter((t) => t === "type")).toHaveLength(6);
      expect(types).not.toContain("listen");
    }
  });

  it("has every word of a lesson written once, after seeing them all", () => {
    for (const canSpeak of [true, false]) {
      const exercises = lesson("es", canSpeak);
      const written = exercises.filter((e) => e.type === "type");
      expect(written.map((e) => e.answer).sort()).toEqual(lessonCards.map((c) => c.term).sort());
      const firstWritten = exercises.findIndex((e) => e.type === "type");
      expect(exercises.findLastIndex((e) => e.type === "choice")).toBeLessThan(firstWritten);
    }
  });

  it("asks 12 different words in a checkpoint, however many the unit has", () => {
    for (const language of ["es", "ru"]) {
      const cards = makeCards(36);
      const big = buildExercises({
        type: "checkpoint",
        cards,
        distractors: cards,
        language,
        canSpeak: true,
      });
      const words = big.filter((e) => e.card).map((e) => e.card.term);
      expect(words, language).toHaveLength(language === "es" ? 12 : 10);
      expect(new Set(words).size, language).toBe(words.length);
    }
  });

  it("knows the words an attempt asks: a lesson's 6, and only those picked in a checkpoint", () => {
    expect(wordsAsked(lesson()).sort()).toEqual(lessonCards.map((c) => c.term).sort());
    const cards = makeCards(36);
    const words = wordsAsked(
      buildExercises({ type: "checkpoint", cards, distractors: cards, language: "es" }),
    );
    expect(new Set(words).size).toBe(words.length);
    expect(words.length).toBeGreaterThanOrEqual(12);
    expect(words.length).toBeLessThanOrEqual(17); // 12, and up to 5 more in the match
  });

  it("asks every word of a 12-word checkpoint once on its own", () => {
    const asked = checkpoint("es", true).filter((e) => e.card);
    expect(new Set(asked.map((e) => e.card.term)).size).toBe(12);
    expect(asked).toHaveLength(12);
  });

  it("dictates 2 of the written words, only when the browser can speak", () => {
    for (const build of [lesson, checkpoint]) {
      expect(build("es", true).filter((e) => e.dictation)).toHaveLength(2);
      expect(build("es", false).filter((e) => e.dictation)).toHaveLength(0);
      expect(build("ru", true).filter((e) => e.dictation)).toHaveLength(0);
    }
  });

  it("takes only the word that was said as the answer to a dictation", () => {
    const cards = getNodeCards(getNode("a2-u6-l1"), "es"); // "cansado", "enfadado"…
    const exercises = buildExercises({
      type: "lesson",
      cards,
      distractors: cards,
      language: "es",
      canSpeak: true,
    });
    expect(exercises.filter((e) => e.dictation).map((e) => e.synonyms)).toEqual([[], []]);
  });

  it("sends the synonyms with a typing exercise, and grades them as right", () => {
    const cards = getNodeCards(getNode("a2-u6-l1"), "es"); // every word has synonyms but "triste"
    const exercises = buildExercises({ type: "lesson", cards, distractors: cards, language: "es" });
    const at = exercises.findIndex((e) => e.type === "type" && e.synonyms.length > 0);
    expect(at).toBeGreaterThan(-1);
    const answers = rightAnswers(exercises);
    answers[at] = exercises[at].synonyms[0];
    expect(gradeAnswers(exercises, answers, "es").every(Boolean)).toBe(true);
  });

  it("grades a typing exercise saved before synonyms existed", () => {
    const old = [{ type: "type", answer: "el coche" }];
    expect(gradeAnswers(old, ["coche"], "es")).toEqual([true]);
    expect(gradeAnswers(old, ["carro"], "es")).toEqual([false]);
  });

  it("uses listening instead of typing for Russian and Chinese when the browser can speak", () => {
    for (const language of ["ru", "zh"]) {
      const types = lesson(language, true).map((e) => e.type);
      expect(types).not.toContain("type");
      expect(types.filter((t) => t === "listen")).toHaveLength(2);
    }
  });

  it("falls back to reverse exercises when the browser can't speak", () => {
    const types = checkpoint("ru", false).map((e) => e.type);
    expect(types).not.toContain("type");
    expect(types).not.toContain("listen");
    expect(types.filter((t) => t === "reverse")).toHaveLength(7);
  });
});

// The answers a learner who knows every word would send.
const rightAnswers = (exercises) =>
  exercises.map((e) => (e.type === "match" ? e.pairs.map((p) => [p.term, p.term]) : e.answer));

describe("gradeAnswers", () => {
  const exercises = buildExercises({
    type: "lesson",
    cards: makeCards(6),
    distractors: makeCards(30, "other-"),
    language: "es",
  });
  const matchAt = exercises.findIndex((e) => e.type === "match");
  const typeAt = exercises.findIndex((e) => e.type === "type");
  const choiceAt = exercises.findIndex((e) => e.type === "choice");
  const with_ = (index, answer) => rightAnswers(exercises).map((a, i) => (i === index ? answer : a));

  it("counts every right answer", () => {
    expect(gradeAnswers(exercises, rightAnswers(exercises), "es").every(Boolean)).toBe(true);
  });

  it("counts a wrong option, a missing answer or a wrong type of answer as wrong", () => {
    const wrongOption = exercises[choiceAt].options.find((o) => o !== exercises[choiceAt].answer);
    for (const answer of [wrongOption, undefined, null, 3, ["a", "b"]]) {
      const graded = gradeAnswers(exercises, with_(choiceAt, answer), "es");
      expect(graded[choiceAt], String(answer)).toBe(false);
      expect(graded.filter(Boolean)).toHaveLength(exercises.length - 1);
    }
  });

  it("grades typed answers leniently, like the lesson does", () => {
    const expected = exercises[typeAt].answer;
    expect(gradeAnswers(exercises, with_(typeAt, expected.toUpperCase()), "es")[typeAt]).toBe(true);
    expect(gradeAnswers(exercises, with_(typeAt, "something else"), "es")[typeAt]).toBe(false);
  });

  it("counts a match right only when every pair is matched with no wrong try", () => {
    const pairs = exercises[matchAt].pairs;
    const right = pairs.map((p) => [p.term, p.term]);
    const grade = (tries) => gradeAnswers(exercises, with_(matchAt, tries), "es")[matchAt];

    expect(grade(right)).toBe(true);
    expect(grade([[pairs[0].term, pairs[1].term], ...right])).toBe(false); // one mismatch
    expect(grade(right.slice(1))).toBe(false); // a pair left unmatched
    expect(grade([...right, ["made-up", "made-up"]])).toBe(false); // a word not in the match
    expect(grade("all right")).toBe(false);
  });
});
