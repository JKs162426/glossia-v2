import { describe, it, expect } from "vitest";
import { xpLevel } from "./xpLevel";

describe("xpLevel", () => {
  it("starts at level 1 with no XP", () => {
    expect(xpLevel(0)).toBe(1);
  });

  it("goes up a level every 100 XP", () => {
    expect(xpLevel(99)).toBe(1);
    expect(xpLevel(100)).toBe(2);
    expect(xpLevel(199)).toBe(2);
    expect(xpLevel(250)).toBe(3);
  });
});
