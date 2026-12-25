import React, { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import AuthLayout from "./AuthLayout.jsx";
import PasswordField from "./PasswordField.jsx";
import { api } from "./services/api.js";
import loginImage from "./assets/hero/ordexra-login.webp";

function RecoveryLayout({ children }) {
  return (
    <AuthLayout
      image={loginImage}
      imageAlt="A green shop door halfway open onto a warmly lit interior"
      accountPrompt="New to Ordexra?"
      accountHref="/signup"
      accountAction="Create an account"
      backHref="/login"
      backLabel="Back to log in"
    >
      {children}
    </AuthLayout>
  );
}

export function ForgotPassword() {
  const location = useLocation();
  const [email, setEmail] = useState(location.state?.email || "");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function requestLink(event) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await api.requestPasswordReset(email.trim());
      setSent(true);
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <RecoveryLayout>
      {sent ? (
        <div className="su-card login-card" role="status">
          <p className="su-stepline">Account recovery</p>
          <h1>Check your inbox.</h1>
          <p className="su-sub">If an Ordexra account uses that email address, you’ll receive a link to reset your password. Check your spam folder if it hasn’t arrived after a few minutes.</p>
          <div className="su-actions">
            <button type="button" className="su-btn su-btn--primary" onClick={() => setSent(false)}>Request another link</button>
          </div>
        </div>
      ) : (
        <form className="su-card login-card" onSubmit={requestLink}>
          <p className="su-stepline">Account recovery</p>
          <h1>Forgot your password?</h1>
          <p className="su-sub">Enter the email address you used to register your business. We’ll send you a link to choose a new password.</p>
          <div className="su-field">
            <label htmlFor="recovery-email">Email address</label>
            <input id="recovery-email" type="email" autoComplete="email" placeholder="Enter your email address"
              value={email} onChange={(event) => setEmail(event.target.value)} maxLength={254} required />
          </div>
          {error && <p className="su-error--box" role="alert">{error}</p>}
          <div className="su-actions">
            <button className="su-btn su-btn--primary" type="submit" disabled={busy}>{busy ? "Sending…" : "Send reset link"}</button>
          </div>
        </form>
      )}
    </RecoveryLayout>
  );
}

export function ResetPassword() {
  const { hash } = useLocation();
  const [token] = useState(() => new URLSearchParams(hash.slice(1)).get("token"));
  const [status, setStatus] = useState(token ? "checking" : "invalid");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!token) return;
    // Keep the secret in memory after reading it from the email link.
    if (window.location.hash) window.history.replaceState(window.history.state, "", "/reset-password");
    let active = true;
    api.checkResetToken(token).then(() => {
      if (active) setStatus("ready");
    }, (failure) => {
      if (active) setStatus(failure.status === 400 ? "invalid" : "unavailable");
    });
    return () => { active = false; };
  }, [token]);

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    setError("");
    if (password !== confirmation) {
      setError("The passwords don’t match.");
      return;
    }
    setBusy(true);
    try {
      await api.resetPassword(token, password);
      setPassword("");
      setConfirmation("");
      setStatus("complete");
    } catch (failure) {
      if (failure.status === 400) setStatus("invalid");
      else setError(failure.message);
    } finally {
      setBusy(false);
    }
  }

  const notices = {
    checking: ["Checking your reset link…", "This should only take a moment."],
    invalid: ["This reset link is invalid.", "It may have expired or already been used. Request a new link to continue."],
    unavailable: ["We couldn’t check your reset link.", "Reopen the link from your email in a moment, or request a new one."],
    complete: ["Password updated.", "You can now log in with your new password. We signed you out on your other devices."],
  };

  return (
    <RecoveryLayout>
      {status === "ready" ? (
        <form className="su-card login-card" onSubmit={submit}>
          <p className="su-stepline">Account recovery</p>
          <h1>Choose a new password.</h1>
          <p className="su-sub">Use at least 12 characters for your new Ordexra password.</p>
          <div className="su-details su-details--single">
            <PasswordField id="reset-password" label="New password" placeholder="Enter your new password"
              value={password} onChange={setPassword} minLength={12} />
            <PasswordField id="reset-confirmation" label="Confirm password" placeholder="Enter the password again"
              value={confirmation} onChange={setConfirmation} minLength={12} />
          </div>
          {error && <p className="su-error--box" role="alert">{error}</p>}
          <div className="su-actions">
            <button className="su-btn su-btn--primary" type="submit" disabled={busy}>{busy ? "Saving…" : "Reset password"}</button>
          </div>
        </form>
      ) : (
        <div className="su-card login-card" role="status">
          <p className="su-stepline">Account recovery</p>
          <h1>{notices[status][0]}</h1>
          <p className="su-sub">{notices[status][1]}</p>
          {status !== "checking" && (
            <div className="su-actions">
              <Link className="su-btn su-btn--primary" to={status === "complete" ? "/login" : "/forgot-password"}>
                {status === "complete" ? "Log in" : "Request a new link"}
              </Link>
            </div>
          )}
        </div>
      )}
    </RecoveryLayout>
  );
}
