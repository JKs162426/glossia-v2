import { useEffect, useMemo } from "react";
import { useAuth } from "../context/auth-context";
import { useLanguage } from "../context/language-context";
import { I18nContext, forLocale } from "./i18n-context";
import { browserLocale, isLocale } from "./translate";

// The interface follows "I speak": signed in, the choice shown in the picker
// (so it switches as soon as it's clicked, and it's English while learning
// Spanish, like the meanings); signed out, the browser's language.
export function I18nProvider({ children }) {
  const { user } = useAuth();
  const { shownBase } = useLanguage();
  const locale = user && isLocale(shownBase) ? shownBase : browserLocale();

  // Screen readers, spell checkers and hyphenation read the page language.
  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  const value = useMemo(() => forLocale(locale), [locale]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}
