import { useEffect, useRef, useState } from "react";
import api, { API_URL } from "../services/api";
import { useAuth } from "../context/auth-context";
import { useLanguage } from "../context/language-context";
import { PasswordInput } from "../components/AuthShell";
import { BadgeShelf } from "../components/Badge";
import BaseLanguagePicker from "../components/BaseLanguagePicker";
import AvatarPicker from "../components/AvatarPicker";
import { UserAvatar } from "../components/Avatar";
import { useI18n } from "../i18n/i18n-context";
import { reloadAt } from "../lib/navigation";
import "./Account.css";

// How long the avatar picker waits after a pick before saving it.
export const AVATAR_SAVE_DELAY = 300;

function Account() {
  const { user, setUser } = useAuth();
  const { errorText } = useI18n();
  const { targetLanguage, shownBase, changeBaseLanguage } = useLanguage();
  const [confirming, setConfirming] = useState(false);
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [needsGoogle, setNeedsGoogle] = useState(false);
  // The avatar just picked, shown at once and saved once the learner stops
  // for a moment (arrow keys pick each avatar they pass). undefined: nothing
  // waiting. Only the latest request's answer counts.
  const [picked, setPicked] = useState(undefined);
  const [avatarError, setAvatarError] = useState(null); // the failed request
  const latestSave = useRef(0);

  useEffect(() => {
    if (picked === undefined) return;
    const timer = setTimeout(async () => {
      const request = ++latestSave.current;
      try {
        const res = await api.patch("/users/me", { avatar: picked });
        if (request !== latestSave.current) return;
        setUser((u) => (u ? { ...u, avatar: res.data.user.avatar } : u));
      } catch (err) {
        if (request !== latestSave.current) return;
        setAvatarError(err);
      }
      setPicked((p) => (p === picked ? undefined : p));
    }, AVATAR_SAVE_DELAY);
    return () => clearTimeout(timer);
  }, [picked, setUser]);

  const pickAvatar = (avatar) => {
    setAvatarError(null);
    setPicked(avatar);
  };

  const cancel = () => {
    setConfirming(false);
    setPassword("");
    setError("");
    setNeedsGoogle(false);
  };

  const deleteAccount = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await api.delete("/users/me", { data: user.has_password ? { password } : {} });
      // A fresh page rather than navigate() + setUser(null): with no user, the
      // protected layout redirects to a plain /login first, and the notice is lost.
      reloadAt("/login?deleted=1");
    } catch (err) {
      setNeedsGoogle(Boolean(err.response?.data?.reauth));
      setError(errorText(err, "Couldn't delete your account. Try again."));
      setSubmitting(false);
    }
  };

  return (
    <div className="page page-narrow account">
      <header className="page-header">
        <div>
          <h1>Account</h1>
          <p>Your profile and how you sign in.</p>
        </div>
      </header>

      <section className="card account-profile" aria-label="Profile">
        <UserAvatar user={user} size="lg" />
        <div className="account-profile-info">
          <p className="account-username">{user.username}</p>
          <p className="account-email">{user.email}</p>
          <p className="account-method">
            {user.has_password ? "Signs in with email and password" : "Signs in with Google"}
          </p>
        </div>
      </section>

      <section className="card account-avatar" aria-labelledby="avatar-title">
        <h2 id="avatar-title">Avatar</h2>
        <p className="account-hint">Shown in the menu and on this page.</p>
        <AvatarPicker
          value={picked !== undefined ? picked : (user.avatar ?? null)}
          onChange={pickAvatar}
          username={user.username}
        />
        {avatarError && (
          <p className="alert alert-error account-avatar-error" role="alert">
            {errorText(avatarError, "Couldn't save your avatar. Try again.")}
          </p>
        )}
      </section>

      <section className="card account-learning" aria-labelledby="learning-title">
        <h2 id="learning-title">Learning</h2>
        <p className="account-hint">
          Meanings in lessons and flashcards, and Iris's explanations, are in this language.
        </p>
        <BaseLanguagePicker
          value={shownBase}
          onChange={changeBaseLanguage}
          learning={targetLanguage}
        />
      </section>

      <BadgeShelf headingLevel={2} />

      <section className="card danger-zone" aria-labelledby="delete-title">
        <h2 id="delete-title">Delete account</h2>
        <p className="danger-text">
          Your lessons, stars, XP, streak, flashcard history and favorites are deleted for good.
          There's no undo.
        </p>

        {!confirming ? (
          <button className="btn btn-error" type="button" onClick={() => setConfirming(true)}>
            Delete account…
          </button>
        ) : (
          <form className="danger-form" onSubmit={deleteAccount} noValidate>
            {user.has_password ? (
              <div className="field">
                <label htmlFor="delete-password">Enter your password to confirm</label>
                <PasswordInput
                  id="delete-password"
                  name="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  show={showPassword}
                  onToggle={() => setShowPassword((s) => !s)}
                  autoFocus
                />
              </div>
            ) : (
              <p className="danger-text">
                You signed in with Google, so there's no password to enter. If it's been more
                than 10 minutes, we'll ask you to sign in with Google again first.
              </p>
            )}

            {error && (
              <div className="alert alert-error" role="alert">
                <p>{error}</p>
                {needsGoogle && (
                  <p>
                    <a href={`${API_URL}/auth/google`}>Sign in with Google</a>, then come back to
                    this page.
                  </p>
                )}
              </div>
            )}

            <div className="danger-actions">
              <button className="btn btn-ghost" type="button" onClick={cancel}>
                Keep my account
              </button>
              <button
                className="btn btn-error"
                type="submit"
                disabled={submitting || (user.has_password && !password)}
              >
                {submitting ? "Deleting…" : "Delete my account forever"}
              </button>
            </div>
          </form>
        )}
      </section>
    </div>
  );
}

export default Account;
