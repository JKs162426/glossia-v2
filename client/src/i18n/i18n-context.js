import { createContext, useContext } from "react";
import { DEFAULT_LOCALE, languageName, serverText, translate, translateRich } from "./translate";

export const forLocale = (locale) => ({
  locale,
  t: (key, vars) => translate(locale, key, vars),
  rich: (key, vars) => translateRich(locale, key, vars),
  languageName: (code, options) => languageName(code, locale, options),
  // The text of an API answer, and of a failed request's answer.
  serverText: (data, fallback) => serverText(locale, data, fallback),
  errorText: (error, fallback) => serverText(locale, error?.response?.data, fallback),
});

// Without a provider (most component tests) the interface is in English.
export const I18nContext = createContext(forLocale(DEFAULT_LOCALE));

export const useI18n = () => useContext(I18nContext);
