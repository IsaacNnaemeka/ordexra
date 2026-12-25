import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import AuthLayout from "./AuthLayout.jsx";
import PasswordField from "./PasswordField.jsx";
import { businessDashboardUrl } from "./customer/customerData.js";
import { api } from "./services/api.js";
import loginImage from "./assets/hero/ordexra-login.webp";

function Login() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleLogin = async (event) => {
    event.preventDefault();
    if (submitting) return;
    setError("");
    setSubmitting(true);
    try {
      const business = await api.login({ email, password });
      navigate(businessDashboardUrl(business), { replace: true });
    } catch (error) {
      setError(error.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      image={loginImage}
      imageAlt="A green shop door halfway open onto a warmly lit interior"
      accountPrompt="New to Ordexra?"
      accountHref="/signup"
      accountAction="Create an account"
    >
      <form className="su-card login-card" onSubmit={handleLogin}>
        <p className="su-stepline">BUSINESS OWNER</p>
        <h1>Log in to Ordexra.</h1>
        <p className="su-sub">
          Enter the email and password you used to register your business.
        </p>

        <div className="su-field">
          <label htmlFor="login-identifier">Email address</label>
          <input
            id="login-identifier"
            type="email"
            autoComplete="username"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="Enter your email address"
            maxLength={254}
            required
          />
        </div>
        <PasswordField id="login-password" label="Password" placeholder="Enter your password"
          autoComplete="current-password" value={password} onChange={setPassword} />

        <div className="login-options">
          <Link to="/forgot-password" state={{ email }} className="login-forgot">
            Forgot password?
          </Link>
        </div>

        {error && <p className="su-error--box" role="alert">{error}</p>}
        <div className="su-actions">
          <button className="su-btn su-btn--primary" type="submit" disabled={submitting}>
            {submitting ? "Logging in…" : "Log in"}
          </button>
        </div>
        <p className="login-signup">
          Don’t have an account? <a href="/signup">Get started</a>
        </p>
      </form>
    </AuthLayout>
  );
}

export default Login;
