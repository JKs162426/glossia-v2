import { useCallback, useEffect, useMemo, useState } from "react";
import api, { setUnauthorizedHandler } from "../services/api";
import { AuthContext } from "./auth-context";

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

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
  }, []);

  useEffect(() => {
    // Clean up data stored by the previous localStorage-based auth.
    localStorage.removeItem("token");
    localStorage.removeItem("user");

    setUnauthorizedHandler(() => setUser(null));
    api
      .get("/auth/session")
      .then((res) => setUser(res.data.user))
      .catch(() => setUser(null))
      .finally(() => setLoading(false));
  }, []);

  const login = useCallback(async (email, password) => {
    const res = await api.post("/auth/login", { email, password });
    setUser(res.data.user);
  }, []);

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
  }, []);

  const value = useMemo(
    () => ({ user, loading, login, register, logout, refreshUser, setUser }),
    [user, loading, login, register, logout, refreshUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
