import { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/auth-context";
import { AuthShell, GoogleButton, PasswordInput, PasswordRules } from "../components/AuthShell";
import BaseLanguagePicker from "../components/BaseLanguagePicker";
import { meetsPasswordRules } from "../lib/passwordRules";
import { useI18n } from "../i18n/i18n-context";
import { browserLocale } from "../i18n/translate";

const USERNAME_PATTERN = /^[a-zA-Z0-9_]{3,30}$/;

function Register() {
  const { register } = useAuth();
  const { t, rich, errorText, serverText } = useI18n();
  const [form, setForm] = useState({ username: "", email: "", password: "" });
  // A first guess for "I speak": the browser's language, if it's Spanish.
  const [baseLanguage, setBaseLanguage] = useState(browserLocale);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  // The server's "check your email", once the sign-up is sent.
  const [sent, setSent] = useState("");

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const passwordOk = meetsPasswordRules(form.password);
  const usernameOk = USERNAME_PATTERN.test(form.username);
  const usernameInvalid = form.username.length > 0 && !usernameOk;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const data = await register(
        form.username.trim(),
        form.email.trim(),
        form.password,
        baseLanguage,
      );
      setSent(serverText(data));
    } catch (err) {
      setError(errorText(err, t("errors.network")));
    } finally {
      setSubmitting(false);
    }
  };

  if (sent) {
    return (
      <AuthShell subtitle={t("register.sentSubtitle")}>
        <div className="alert alert-success" role="status">
          <p>{sent}</p>
          <p>{rich("register.sentTo", { email: <strong>{form.email.trim()}</strong> })}</p>
        </div>
        <p className="auth-link">
          {t("register.alreadyConfirmed")} <Link to="/login">{t("auth.logIn")}</Link>
        </p>
      </AuthShell>
    );
  }

  return (
    <AuthShell subtitle={t("register.subtitle")}>
      {error && (
        <p className="alert alert-error" role="alert">
          {error}
        </p>
      )}

      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        <div className="field">
          <label htmlFor="username">{t("register.username")}</label>
          <input
            id="username"
            name="username"
            className="input"
            autoComplete="username"
            placeholder={t("register.usernamePlaceholder")}
            value={form.username}
            onChange={handleChange}
            aria-invalid={usernameInvalid}
            aria-describedby="username-hint"
            maxLength={30}
            autoFocus
          />
          <small id="username-hint" className="password-rules">
            {t("register.usernameHint")}
          </small>
        </div>
        <div className="field">
          <label htmlFor="email">{t("auth.email")}</label>
          <input
            id="email"
            name="email"
            type="email"
            className="input"
            autoComplete="email"
            placeholder={t("auth.emailPlaceholder")}
            value={form.email}
            onChange={handleChange}
          />
        </div>
        <div className="field">
          <label htmlFor="password">{t("auth.password")}</label>
          <PasswordInput
            id="password"
            name="password"
            autoComplete="new-password"
            placeholder={t("register.passwordPlaceholder")}
            value={form.password}
            onChange={handleChange}
            maxLength={72}
            aria-describedby="password-rules"
            show={showPassword}
            onToggle={() => setShowPassword((s) => !s)}
          />
          <PasswordRules id="password-rules" password={form.password} />
        </div>
        <BaseLanguagePicker className="field" value={baseLanguage} onChange={setBaseLanguage} />
        <button
          className="btn btn-primary btn-block"
          type="submit"
          disabled={submitting || !usernameOk || !form.email || !passwordOk}
        >
          {submitting ? t("register.submitting") : t("register.submit")}
        </button>
      </form>

      <GoogleButton />

      <p className="auth-link">
        {t("register.haveAccount")} <Link to="/login">{t("auth.logIn")}</Link>
      </p>
    </AuthShell>
  );
}

export default Register;
