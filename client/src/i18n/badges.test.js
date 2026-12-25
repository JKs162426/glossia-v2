import { describe, it, expect } from "vitest";
import { BADGES } from "../../../server/src/services/badgeService.js";
import en from "./messages/en";
import es from "./messages/es";
import { translate } from "./translate";
import { badgeText } from "../lib/badges";

// The dictionaries have every badge by the server's id; English matches the
// server's own text, so the two can't drift apart.
describe("badge texts", () => {
  it.each(BADGES.map((badge) => [badge.id, badge]))(
    "%s matches the server in English",
    (id, badge) => {
      expect(en[`badge.${id}.name`]).toBe(badge.name);
      expect(en[`badge.${id}.description`]).toBe(badge.description);
    },
  );

  it("have no badge the server doesn't have", () => {
    const ids = new Set(BADGES.map((badge) => badge.id));
    const inDictionary = Object.keys(es)
      .filter((key) => key.startsWith("badge."))
      .map((key) => key.split(".")[1]);
    expect(inDictionary.filter((id) => !ids.has(id))).toEqual([]);
  });

  it("are shown in the interface language, and a new badge keeps the server's text", () => {
    const t = (key) => translate("es", key);
    expect(badgeText(t, { id: "on-fire", name: "On Fire" }, "name")).toBe("En racha");
    expect(badgeText(t, { id: "brand-new", name: "Brand New" }, "name")).toBe("Brand New");
  });
});
