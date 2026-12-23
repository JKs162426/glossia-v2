import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import api from "../services/api";
import { AuthShell } from "../components/AuthShell";
import { errorMessage } from "../lib/utils";
import { useI18n } from "../i18n/i18n-context";

function ForgotPassword() {
  const location = useLocation();
  const { t } = useI18n();
  // The login page passes along whatever was typed in its email field.
  const [email, setEmail] = useState(location.state?.email || "");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const { data } = await api.post("/auth/forgot-password", { email: email.trim() });
      setSent(data.message);
    } catch (err) {
      setError(errorMessage(err, t("errors.network")));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell subtitle={t("forgot.subtitle")}>
      {sent ? (
        <div className="alert alert-success" role="status">
          <p>{sent}</p>
          <p>{t("forgot.linkLife")}</p>
        </div>
      ) : (
        <>
          <p className="auth-intro">{t("forgot.intro")}</p>
          {error && (
            <p className="alert alert-error" role="alert">
              {error}
            </p>
          )}
          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            <div className="field">
              <label htmlFor="email">{t("auth.email")}</label>
              <input
                id="email"
                name="email"
                type="email"
                className="input"
                autoComplete="email"
                placeholder={t("auth.emailPlaceholder")}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoFocus
              />
            </div>
            <button
              className="btn btn-primary btn-block"
              type="submit"
              disabled={submitting || !email.trim()}
            >
              {submitting ? t("common.sending") : t("forgot.submit")}
            </button>
          </form>
        </>
      )}

      <p className="auth-link">
        {t("forgot.remembered")} <Link to="/login">{t("auth.backToLogIn")}</Link>
      </p>
    </AuthShell>
  );
}

export default ForgotPassword;
