import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/auth-context";
import Loader from "../components/Loader";
import { useI18n } from "../i18n/i18n-context";

// Google sign-in lands here after the API has set the session cookie.
function AuthCallback() {
  const { refreshUser } = useAuth();
  const navigate = useNavigate();
  const { t } = useI18n();

  useEffect(() => {
    refreshUser().then((user) =>
      navigate(user ? "/" : "/login?error=google", { replace: true }),
    );
  }, [refreshUser, navigate]);

  return <Loader label={t("auth.signingIn")} fullscreen />;
}

export default AuthCallback;
