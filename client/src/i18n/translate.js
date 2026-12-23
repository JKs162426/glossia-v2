import { createElement, Fragment } from "react";
import en from "./messages/en";
import es from "./messages/es";

// The interface languages: the same two a learner can learn from ("I speak").
export const MESSAGES = { en, es };
export const LOCALES = Object.keys(MESSAGES);
export const DEFAULT_LOCALE = "en";

export const isLocale = (code) => LOCALES.includes(code);

// The browser's language, for pages shown before signing in.
export const browserLocale = () =>
  navigator.language?.toLowerCase().startsWith("es") ? "es" : DEFAULT_LOCALE;

// A message is a string, or for counts an object of plural forms
// ({ one, other }) picked with Intl.PluralRules by `vars.count`. A key missing
// in Spanish falls back to English (a test checks none is missing).
const lookup = (locale, key, vars) => {
  const message = MESSAGES[locale]?.[key] ?? en[key];
  if (message === undefined) return key;
  if (typeof message === "string") return message;
  const form = new Intl.PluralRules(locale).select(vars.count ?? 0);
  return message[form] ?? message.other;
};

// Numbers in placeholders are written the locale's way.
const show = (value, locale) => (typeof value === "number" ? value.toLocaleString(locale) : value);

// translate("es", "base.note", { base: "Inglés", learning: "Español" }). Placeholders look like
// {name}; one without a value is left as it is, so it shows up in tests.
export function translate(locale, key, vars = {}) {
  return lookup(locale, key, vars).replace(/\{(\w+)\}/g, (match, name) =>
    name in vars ? String(show(vars[name], locale)) : match,
  );
}

// Like translate, but placeholders can be elements:
// rich("es", "register.sentTo", { email: <strong>ana@…</strong> }).
export function translateRich(locale, key, vars = {}) {
  const parts = lookup(locale, key, vars).split(/\{(\w+)\}/);
  return parts.map((part, i) => {
    const value = i % 2 === 1 ? (part in vars ? show(vars[part], locale) : `{${part}}`) : part;
    return createElement(Fragment, { key: i }, value);
  });
}

// "French" in English, "Francés" in Spanish: the browser knows every
// language's name in every language.
export function languageName(code, locale) {
  const name = new Intl.DisplayNames([locale], { type: "language" }).of(code);
  return name.charAt(0).toLocaleUpperCase(locale) + name.slice(1);
}
