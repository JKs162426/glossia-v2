import { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/auth-context";
import { AuthShell, GoogleButton, PasswordInput, PasswordRules } from "../components/AuthShell";
import BaseLanguagePicker from "../components/BaseLanguagePicker";
import { errorMessage } from "../lib/utils";
import { meetsPasswordRules } from "../lib/passwordRules";

const USERNAME_PATTERN = /^[a-zA-Z0-9_]{3,30}$/;

// A first guess for "I speak": the browser's language, if it's Spanish.
const browserBase = () => (navigator.language?.toLowerCase().startsWith("es") ? "es" : "en");

function Register() {
  const { register } = useAuth();
  const [form, setForm] = useState({ username: "", email: "", password: "" });
  const [baseLanguage, setBaseLanguage] = useState(browserBase);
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
      setSent(
        await register(form.username.trim(), form.email.trim(), form.password, baseLanguage),
      );
    } catch (err) {
      setError(errorMessage(err, "Couldn't reach the server. Try again."));
    } finally {
      setSubmitting(false);
    }
  };

  if (sent) {
    return (
      <AuthShell subtitle="Check your email">
        <div className="alert alert-success" role="status">
          <p>{sent}</p>
          <p>
            We sent it to <strong>{form.email.trim()}</strong>. The link works for 24 hours. If it
            doesn't arrive, check your spam folder.
          </p>
        </div>
        <p className="auth-link">
          Already confirmed? <Link to="/login">Log in</Link>
        </p>
      </AuthShell>
    );
  }

  return (
    <AuthShell subtitle="Start your language journey">
      {error && (
        <p className="alert alert-error" role="alert">
          {error}
        </p>
      )}

      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        <div className="field">
          <label htmlFor="username">Username</label>
          <input
            id="username"
            name="username"
            className="input"
            autoComplete="username"
            placeholder="e.g. maria_92"
            value={form.username}
            onChange={handleChange}
            aria-invalid={usernameInvalid}
            aria-describedby="username-hint"
            maxLength={30}
            autoFocus
          />
          <small id="username-hint" className="password-rules">
            3–30 letters, numbers or underscores
          </small>
        </div>
        <div className="field">
          <label htmlFor="email">Email</label>
          <input
            id="email"
            name="email"
            type="email"
            className="input"
            autoComplete="email"
            placeholder="you@example.com"
            value={form.email}
            onChange={handleChange}
          />
        </div>
        <div className="field">
          <label htmlFor="password">Password</label>
          <PasswordInput
            id="password"
            name="password"
            autoComplete="new-password"
            placeholder="Create a password"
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
          {submitting ? "Creating account…" : "Create account"}
        </button>
      </form>

      <GoogleButton />

      <p className="auth-link">
        Already have an account? <Link to="/login">Log in</Link>
      </p>
    </AuthShell>
  );
}

export default Register;
