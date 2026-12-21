import { describe, it, expect } from "vitest";
import { capitalize } from "./words";

describe("capitalize", () => {
  it.each([
    ["el hombre", "El hombre"],
    ["to eat", "To eat"],
    ["¿cómo estás?", "¿Cómo estás?"],
    ["¡hola!", "¡Hola!"],
    ["él", "Él"],
    ["привет", "Привет"],
    ["… zài nǎr?", "… Zài nǎr?"],
    ["l'eau", "L'eau"],
  ])("shows %j as %j", (input, expected) => {
    expect(capitalize(input)).toBe(expected);
  });

  it("leaves words that are already capitalized, or have no case, as they are", () => {
    expect(capitalize("der Hund")).toBe("Der Hund");
    expect(capitalize("Monday")).toBe("Monday");
    expect(capitalize("你好")).toBe("你好");
    expect(capitalize("こんにちは")).toBe("こんにちは");
  });

  it("only changes the first letter", () => {
    expect(capitalize("the bill, please")).toBe("The bill, please");
  });

  it("passes through what isn't text", () => {
    expect(capitalize(undefined)).toBeUndefined();
    expect(capitalize("")).toBe("");
  });
});
