import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import api, { setUnauthorizedHandler } from "../services/api";
import { AuthContext } from "./auth-context";

export function AuthProvider({ children }) {
  const [user, setStoredUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Every sign-in, log-out or edit goes through setUser, which marks the
  // session as changed. The session check sent when the app opens can answer
  // after such a change (the email link signs the learner in while it's still
  // out, without the cookie yet), and its answer is then out of date.
  const changed = useRef(false);
  const setUser = useCallback((next) => {
    changed.current = true;
    setStoredUser(next);
  }, []);

  // The server is the source of truth: ask it who we are instead of trusting
  // a user object cached in localStorage. /auth/session answers user: null
  // (not a 401) when nobody is signed in.
  const refreshUser = useCallback(async () => {
    try {
      const res = await api.get("/auth/session");
      setUser(res.data.user);
      return res.data.user;
    } catch {
      setUser(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, [setUser]);

  useEffect(() => {
    // Clean up data stored by the previous localStorage-based auth.
    localStorage.removeItem("token");
    localStorage.removeItem("user");

    setUnauthorizedHandler(() => setUser(null));
    api
      .get("/auth/session")
      .then((res) => !changed.current && setStoredUser(res.data.user))
      .catch(() => !changed.current && setStoredUser(null))
      .finally(() => setLoading(false));
  }, [setUser]);

  const login = useCallback(
    async (email, password) => {
      const res = await api.post("/auth/login", { email, password });
      setUser(res.data.user);
    },
    [setUser],
  );

  // Signing up starts no session: the account is created when the emailed
  // link is opened (VerifyEmail). Returns the server's "check your email".
  const register = useCallback(async (username, email, password, baseLanguage) => {
    const res = await api.post("/auth/register", { username, email, password, baseLanguage });
    return res.data.message;
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.post("/auth/logout");
    } finally {
      setUser(null);
    }
  }, [setUser]);

  const value = useMemo(
    () => ({ user, loading, login, register, logout, refreshUser, setUser }),
    [user, loading, login, register, logout, refreshUser, setUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
