import { describe, it, expect, afterEach, vi } from "vitest";
import { render } from "@testing-library/react";
import en from "./messages/en";
import es from "./messages/es";
import { browserLocale, languageName, translate, translateRich } from "./translate";

const placeholders = (message) =>
  [typeof message === "string" ? message : Object.values(message).join(" ")]
    .join(" ")
    .match(/\{\w+\}/g)
    ?.sort() ?? [];

describe("the dictionaries", () => {
  it("have the same keys in English and Spanish", () => {
    expect(Object.keys(es).sort()).toEqual(Object.keys(en).sort());
  });

  it.each(Object.keys(en))("%s has the same placeholders in both", (key) => {
    expect(placeholders(es[key])).toEqual(placeholders(en[key]));
  });

  it("have no empty messages", () => {
    for (const messages of [en, es]) {
      for (const [key, message] of Object.entries(messages)) {
        const forms = typeof message === "string" ? [message] : Object.values(message);
        for (const form of forms) expect(form.trim(), key).not.toBe("");
      }
    }
  });

  it("give every count message the forms both languages need", () => {
    for (const messages of [en, es]) {
      for (const message of Object.values(messages)) {
        if (typeof message === "object")
          expect(Object.keys(message).sort()).toEqual(["one", "other"]);
      }
    }
  });
});

describe("buttons whose accessible name differs from their text", () => {
  // Voice control users say what they see, so the name must contain it.
  it.each([
    ["auth.show", "auth.showPassword"],
    ["auth.hide", "auth.hidePassword"],
  ])("%s is part of %s", (text, name) => {
    for (const messages of [en, es]) expect(messages[name]).toContain(messages[text]);
  });
});

describe("translate", () => {
  it("returns the message in the locale", () => {
    expect(translate("en", "nav.dashboard")).toBe("Dashboard");
    expect(translate("es", "nav.dashboard")).toBe("Inicio");
  });

  it("fills placeholders, and leaves one without a value visible", () => {
    expect(translate("es", "base.note", { base: "Inglés", learning: "Español" })).toBe(
      "Los significados están en Inglés mientras aprendes Español.",
    );
    expect(translate("en", "base.note", { base: "English" })).toBe(
      "Meanings are in English while you learn {learning}.",
    );
  });

  it("falls back to English, then to the key", () => {
    expect(translate("fr", "nav.learn")).toBe("Learn");
    expect(translate("es", "no.such.key")).toBe("no.such.key");
  });
});

describe("plural forms", () => {
  // A message as the dictionaries write counts.
  const days = { one: "{count} día", other: "{count} días" };
  const withDays = (fn) => {
    es["test.days"] = days;
    try {
      return fn();
    } finally {
      delete es["test.days"];
    }
  };

  it("picks the form for the count and writes the number the locale's way", () => {
    withDays(() => {
      expect(translate("es", "test.days", { count: 1 })).toBe("1 día");
      expect(translate("es", "test.days", { count: 0 })).toBe("0 días");
      expect(translate("es", "test.days", { count: 12500 })).toBe("12.500 días");
    });
  });
});

describe("translateRich", () => {
  it("puts elements in placeholders", () => {
    const { container } = render(
      <p>{translateRich("en", "register.sentTo", { email: <strong>ana@example.com</strong> })}</p>,
    );
    expect(container.querySelector("strong")).toHaveTextContent("ana@example.com");
    expect(container).toHaveTextContent(/^We sent it to ana@example\.com\. The link works/);
  });
});

describe("languageName", () => {
  it("names languages in the interface language, with a capital", () => {
    expect(languageName("fr", "en")).toBe("French");
    expect(languageName("fr", "es")).toBe("Francés");
    expect(languageName("ja", "es")).toBe("Japonés");
    expect(languageName("es", "es")).toBe("Español");
  });
});

describe("browserLocale", () => {
  afterEach(() => vi.unstubAllGlobals());

  it.each([
    ["es-MX", "es"],
    ["es", "es"],
    ["en-US", "en"],
    ["fr-FR", "en"],
  ])("%s → %s", (language, locale) => {
    vi.stubGlobal("navigator", { language });
    expect(browserLocale()).toBe(locale);
  });
});
