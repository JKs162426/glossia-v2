import { useCallback, useMemo, useRef, useState } from "react";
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
        // Unless another language was picked while this one was being saved.
        setUser((u) => (u?.target_language === code ? { ...u, target_language: previous } : u));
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

  // Languages missing content ("Coming soon", GET /api/learn/languages) can't
  // be picked. The selector asks the first time it opens, once per session,
  // so no other page load pays for it. Until the answer comes every language
  // counts as available; the server refuses the others anyway.
  const [unavailable, setUnavailable] = useState(() => new Set());
  const askedFor = useRef(null);
  const userId = user?.id;
  const loadAvailability = useCallback(() => {
    if (!userId || askedFor.current === userId) return;
    askedFor.current = userId;
    api
      .get("/learn/languages")
      .then((res) => {
        const codes = res.data.languages.filter((l) => !l.available).map((l) => l.code);
        setUnavailable(new Set(codes));
      })
      .catch(() => {
        askedFor.current = null; // the next opening asks again
      });
  }, [userId]);
  const isAvailable = useCallback((code) => !unavailable.has(code), [unavailable]);

  const value = useMemo(
    () => ({
      targetLanguage,
      changeLanguage,
      isAvailable,
      loadAvailability,
      baseLanguage,
      shownBase,
      changeBaseLanguage,
    }),
    [
      targetLanguage,
      changeLanguage,
      isAvailable,
      loadAvailability,
      baseLanguage,
      shownBase,
      changeBaseLanguage,
    ],
  );

  return (
    <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
  );
}
