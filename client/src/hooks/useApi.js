import { useCallback, useEffect, useState } from "react";
import api from "../services/api";
import { useI18n } from "../i18n/i18n-context";

// Responses kept for the rest of the visit, by path (see `cache` below).
const kept = new Map();

// GET `path` whenever it changes. `loading` is derived (the stored result
// belongs to another path) so the effect never sets state synchronously.
//
// `cache: true` keeps the response until the page reloads and reuses it
// instead of asking again. Only for content that is the same for every user
// and doesn't change during a visit, like the decks and their words.
//
// `base`: the learner's base language, for responses with text in it: asks
// again when it changes.
export function useApi(path, { cache = false, base } = {}) {
  const { errorText } = useI18n();
  const id = path && base ? `${path}#${base}` : path;
  const [result, setResult] = useState({ id: null, data: null, error: null });
  const [reloadKey, setReloadKey] = useState(0);
  const cached = cache ? kept.get(id) : undefined;

  useEffect(() => {
    if (!path || cached !== undefined) return;
    let cancelled = false;
    api.get(path).then(
      (res) => {
        if (cache) kept.set(id, res.data);
        if (!cancelled) setResult({ id, data: res.data, error: null });
      },
      (err) => !cancelled && setResult({ id, data: null, error: err }),
    );
    return () => {
      cancelled = true;
    };
  }, [path, id, reloadKey, cache, cached]);

  const reload = useCallback(() => setReloadKey((k) => k + 1), []);
  const setData = useCallback(
    (update) =>
      setResult((r) => ({
        ...r,
        data: typeof update === "function" ? update(r.data) : update,
      })),
    [],
  );

  if (cached !== undefined) {
    return { data: cached, error: null, loading: false, reload, setData };
  }
  const loading = Boolean(path) && result.id !== id;
  return {
    data: loading ? null : result.data,
    // Translated here, so changing the language doesn't ask again.
    error: !loading && result.error ? errorText(result.error, "Couldn't load data") : null,
    loading,
    reload,
    setData,
  };
}
