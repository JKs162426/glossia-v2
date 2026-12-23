import { createContext, useContext } from "react";
import { DEFAULT_LOCALE, languageName, translate, translateRich } from "./translate";

export const forLocale = (locale) => ({
  locale,
  t: (key, vars) => translate(locale, key, vars),
  rich: (key, vars) => translateRich(locale, key, vars),
  languageName: (code) => languageName(code, locale),
});

// Without a provider (most component tests) the interface is in English.
export const I18nContext = createContext(forLocale(DEFAULT_LOCALE));

export const useI18n = () => useContext(I18nContext);
