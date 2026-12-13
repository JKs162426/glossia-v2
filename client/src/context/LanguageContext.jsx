import { useCallback, useMemo, useState } from "react";
import api from "../services/api";
import { useAuth } from "./auth-context";
import { LanguageContext } from "./language-context";
import { DEFAULT_LANGUAGE, baseLanguageFor } from "../lib/languages";

// The target language is part of the user profile, so it comes straight from
// the auth context (no second request on load). So is the language they learn
// from: `baseLanguage` is the one in effect, their choice unless it's the
// language they're learning (then the other one).
export function LanguageProvider({ children }) {
  const { user, setUser } = useAuth();
  const targetLanguage = user?.target_language || DEFAULT_LANGUAGE;
  const baseLanguage = baseLanguageFor(targetLanguage, user?.base_language);

  const changeLanguage = useCallback(
    async (code) => {
      const previous = targetLanguage;
      setUser((u) => (u ? { ...u, target_language: code } : u));
      try {
        await api.put("/users/language", { language: code });
      } catch {
        setUser((u) => (u ? { ...u, target_language: previous } : u));
      }
    },
    [targetLanguage, setUser],
  );

  // Not optimistic, unlike the target language: the server reads the base
  // language from the account, so pages that load meanings when it changes
  // (Flashcards) must only do it once it's saved. Meanwhile `shownBase` is
  // what the picker shows: the choice being saved. If saving fails, nothing
  // changes.
  const [saving, setSaving] = useState(null);
  const changeBaseLanguage = useCallback(
    async (code) => {
      setSaving(code);
      try {
        const res = await api.patch("/users/me", { baseLanguage: code });
        setUser((u) => (u ? { ...u, base_language: res.data.user.base_language } : u));
      } catch {
        // The picker goes back to the language still in use.
      } finally {
        setSaving(null);
      }
    },
    [setUser],
  );
  const shownBase = saving ?? baseLanguage;

  const value = useMemo(
    () => ({ targetLanguage, changeLanguage, baseLanguage, shownBase, changeBaseLanguage }),
    [targetLanguage, changeLanguage, baseLanguage, shownBase, changeBaseLanguage],
  );

  return (
    <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
  );
}
