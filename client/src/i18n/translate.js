import { createElement, Fragment } from "react";
import en from "./messages/en";
import es from "./messages/es";
import apiEs from "./messages/api-es";

// The interface languages: the same two a learner can learn from ("I speak").
export const MESSAGES = { en, es };
export const LOCALES = Object.keys(MESSAGES);
export const DEFAULT_LOCALE = "en";

// The API's messages by code, for interface languages other than English
// (in English the server's own text is shown).
export const API_MESSAGES = { es: apiEs };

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
const fill = (text, vars, locale) =>
  text.replace(/\{(\w+)\}/g, (match, name) =>
    name in vars ? String(show(vars[name], locale)) : match,
  );

export function translate(locale, key, vars = {}) {
  return fill(lookup(locale, key, vars), vars, locale);
}

// The text of an API answer ({ code, message, params }) in the interface
// language: the translation of its code, or the server's own message (English,
// or a code without a translation), or `fallback` when the answer has no
// message (no answer at all, or an error page from a proxy).
export function serverText(locale, data, fallback) {
  const text = data?.code && API_MESSAGES[locale]?.[data.code];
  if (text) return fill(text, data.params ?? {}, locale);
  return (typeof data?.message === "string" && data.message) || fallback;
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
// language's name in every language. `inSentence` keeps the language's own
// case for the middle of a sentence ("palabras de francés").
export function languageName(code, locale, { inSentence = false } = {}) {
  const name = new Intl.DisplayNames([locale], { type: "language" }).of(code);
  if (inSentence) return name;
  return name.charAt(0).toLocaleUpperCase(locale) + name.slice(1);
}
