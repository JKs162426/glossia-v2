import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../services/api";
import { AuthShell, PasswordInput, PasswordRules } from "../components/AuthShell";
import { errorMessage } from "../lib/utils";
import { meetsPasswordRules } from "../lib/passwordRules";
import { reloadAt } from "../lib/navigation";
import { useI18n } from "../i18n/i18n-context";

// The emailed link is /reset-password#token=…
const tokenFromHash = () => new URLSearchParams(window.location.hash.slice(1)).get("token") || "";

function ResetPassword() {
  const { t } = useI18n();
  const [token] = useState(tokenFromHash);
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(() => (token ? "" : t("reset.incomplete")));

  // Out of the address bar and the history once read.
  useEffect(() => {
    if (window.location.hash) {
      window.history.replaceState(window.history.state, "", window.location.pathname);
    }
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await api.post("/auth/reset-password", { token, password });
      // A fresh page: every session, this browser's included, just ended.
      reloadAt("/login?reset=1");
    } catch (err) {
      setError(errorMessage(err, t("errors.network")));
      setSubmitting(false);
    }
  };

  return (
    <AuthShell subtitle={t("reset.subtitle")}>
      {error && (
        <div className="alert alert-error" role="alert">
          <p>{error}</p>
          {/* The button waits for a valid password, so errors are about the link. */}
          <p>
            <Link to="/forgot-password">{t("reset.newLink")}</Link>
          </p>
        </div>
      )}

      {token && (
        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          <div className="field">
            <label htmlFor="password">{t("reset.newPassword")}</label>
            <PasswordInput
              id="password"
              name="password"
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              maxLength={72}
              aria-describedby="password-rules"
              show={showPassword}
              onToggle={() => setShowPassword((s) => !s)}
              autoFocus
            />
            <PasswordRules id="password-rules" password={password} />
          </div>
          <p className="auth-intro">{t("reset.note")}</p>
          <button
            className="btn btn-primary btn-block"
            type="submit"
            disabled={submitting || !meetsPasswordRules(password)}
          >
            {submitting ? t("common.saving") : t("reset.submit")}
          </button>
        </form>
      )}

      <p className="auth-link">
        <Link to="/login">{t("auth.backToLogIn")}</Link>
      </p>
    </AuthShell>
  );
}

export default ResetPassword;
