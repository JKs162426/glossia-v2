import { describe, it, expect } from "vitest";
import { checkTyped } from "./exercises";

// The same cases as server/tests/unit/exerciseService.test.js: both copies
// of checkTyped must agree, or the lesson would say "Correct!" and the
// server would count the answer wrong.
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

  it("rejects a different word", () => {
    expect(checkTyped("gato", "el perro", "es")).toEqual({ correct: false });
  });

  it("doesn't accept a word that only starts like the answer", () => {
    expect(checkTyped("per", "el perro", "es").correct).toBe(false);
    expect(checkTyped("", "el perro", "es").correct).toBe(false);
  });

  it("only strips articles of the lesson's language", () => {
    // "der" is German, so it isn't dropped from a Spanish answer.
    expect(checkTyped("der perro", "el perro", "es").correct).toBe(false);
  });
});
