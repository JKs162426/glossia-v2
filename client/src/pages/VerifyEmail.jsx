import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../services/api";
import { useAuth } from "../context/auth-context";
import { AuthShell } from "../components/AuthShell";
import Loader from "../components/Loader";
import { errorMessage } from "../lib/utils";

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
  const [token] = useState(tokenFromHash);
  const [error, setError] = useState(
    token ? "" : "This link is incomplete. Sign up again to get a new one.",
  );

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
      (err) => !cancelled && setError(errorMessage(err, "Couldn't reach the server. Try again.")),
    );
    return () => {
      cancelled = true;
    };
  }, [token, setUser, navigate]);

  if (!error) return <Loader label="Confirming your email…" fullscreen />;

  return (
    <AuthShell subtitle="Confirm your email">
      <div className="alert alert-error" role="alert">
        <p>{error}</p>
      </div>
      <p className="auth-link">
        <Link to="/register">Sign up again</Link> · <Link to="/login">Log in</Link>
      </p>
    </AuthShell>
  );
}

export default VerifyEmail;
