import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../services/api";
import { useAuth } from "../context/auth-context";
import { AuthShell } from "../components/AuthShell";
import Loader from "../components/Loader";
import { errorMessage } from "../lib/utils";
import { useI18n } from "../i18n/i18n-context";

// The emailed link is /verify-email#token=…
const tokenFromHash = () => new URLSearchParams(window.location.hash.slice(1)).get("token") || "";

// One request per link, even when React runs the effect twice (StrictMode in
// development): a link works once, so a second request would always fail.
const requests = new Map();
const confirmOnce = (token) => {
  if (!requests.has(token)) requests.set(token, api.post("/auth/verify-email", { token }));
  return requests.get(token);
};

// Opens the account of the sign-up and goes to the dashboard, signed in.
function VerifyEmail() {
  const { setUser } = useAuth();
  const navigate = useNavigate();
  const { t } = useI18n();
  const [token] = useState(tokenFromHash);
  const [error, setError] = useState(() => (token ? "" : t("verify.incomplete")));

  useEffect(() => {
    // Out of the address bar and the history once read.
    if (window.location.hash) {
      window.history.replaceState(window.history.state, "", window.location.pathname);
    }
    if (!token) return;

    let cancelled = false;
    confirmOnce(token).then(
      (res) => {
        if (cancelled) return;
        setUser(res.data.user);
        navigate("/", { replace: true });
      },
      (err) => !cancelled && setError(errorMessage(err, t("errors.network"))),
    );
    return () => {
      cancelled = true;
    };
  }, [token, setUser, navigate, t]);

  if (!error) return <Loader label={t("verify.confirming")} fullscreen />;

  return (
    <AuthShell subtitle={t("verify.subtitle")}>
      <div className="alert alert-error" role="alert">
        <p>{error}</p>
      </div>
      <p className="auth-link">
        <Link to="/register">{t("verify.signUpAgain")}</Link> ·{" "}
        <Link to="/login">{t("auth.logIn")}</Link>
      </p>
    </AuthShell>
  );
}

export default VerifyEmail;
