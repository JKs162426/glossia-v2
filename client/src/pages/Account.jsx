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
  const { t, rich, errorText } = useI18n();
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
      setError(errorText(err, t("account.deleteError")));
      setSubmitting(false);
    }
  };

  return (
    <div className="page page-narrow account">
      <header className="page-header">
        <div>
          <h1>{t("account.title")}</h1>
          <p>{t("account.intro")}</p>
        </div>
      </header>

      <section className="card account-profile" aria-label={t("account.profile")}>
        <UserAvatar user={user} size="lg" />
        <div className="account-profile-info">
          <p className="account-username">{user.username}</p>
          <p className="account-email">{user.email}</p>
          <p className="account-method">
            {user.has_password ? t("account.withPassword") : t("account.withGoogle")}
          </p>
        </div>
      </section>

      <section className="card account-avatar" aria-labelledby="avatar-title">
        <h2 id="avatar-title">{t("account.avatar")}</h2>
        <p className="account-hint">{t("account.avatarHint")}</p>
        <AvatarPicker
          value={picked !== undefined ? picked : (user.avatar ?? null)}
          onChange={pickAvatar}
          username={user.username}
        />
        {avatarError && (
          <p className="alert alert-error account-avatar-error" role="alert">
            {errorText(avatarError, t("account.avatarError"))}
          </p>
        )}
      </section>

      <section className="card account-learning" aria-labelledby="learning-title">
        <h2 id="learning-title">{t("account.learning")}</h2>
        <p className="account-hint">{t("account.learningHint")}</p>
        <BaseLanguagePicker
          value={shownBase}
          onChange={changeBaseLanguage}
          learning={targetLanguage}
        />
      </section>

      <BadgeShelf headingLevel={2} />

      <section className="card danger-zone" aria-labelledby="delete-title">
        <h2 id="delete-title">{t("account.delete")}</h2>
        <p className="danger-text">{t("account.deleteWarning")}</p>

        {!confirming ? (
          <button className="btn btn-error" type="button" onClick={() => setConfirming(true)}>
            {t("account.deleteStart")}
          </button>
        ) : (
          <form className="danger-form" onSubmit={deleteAccount} noValidate>
            {user.has_password ? (
              <div className="field">
                <label htmlFor="delete-password">{t("account.deletePassword")}</label>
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
              <p className="danger-text">{t("account.deleteGoogle")}</p>
            )}

            {error && (
              <div className="alert alert-error" role="alert">
                <p>{error}</p>
                {needsGoogle && (
                  <p>
                    {rich("account.googleAgain", {
                      link: <a href={`${API_URL}/auth/google`}>{t("account.googleLink")}</a>,
                    })}
                  </p>
                )}
              </div>
            )}

            <div className="danger-actions">
              <button className="btn btn-ghost" type="button" onClick={cancel}>
                {t("account.keep")}
              </button>
              <button
                className="btn btn-error"
                type="submit"
                disabled={submitting || (user.has_password && !password)}
              >
                {submitting ? t("account.deleting") : t("account.deleteForever")}
              </button>
            </div>
          </form>
        )}
      </section>
    </div>
  );
}

export default Account;
