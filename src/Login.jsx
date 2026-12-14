import React, { useState } from "react";

import AuthLayout from "./AuthLayout.jsx";
import loginImage from "./assets/hero/ordexra-login.webp";

function Login() {
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");

  const handleLogin = (event) => {
    event.preventDefault();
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
        <p className="su-stepline">BUSINESS OWNER OR STAFF</p>
        <h1>Log in to Ordexra.</h1>
        <p className="su-sub">
          Enter your email or staff ID and password to continue.
        </p>

        <div className="su-field">
          <label htmlFor="login-identifier">Email or staff ID</label>
          <input
            id="login-identifier"
            type="text"
            autoComplete="username"
            value={identifier}
            onChange={(event) => setIdentifier(event.target.value)}
            placeholder="Enter your email or staff ID"
            required
          />
        </div>
        <div className="su-field">
          <label htmlFor="login-password">Password</label>
          <input
            id="login-password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Enter your password"
            required
          />
        </div>

        <div className="login-options">
          <button type="button" className="login-forgot">
            Forgot password?
          </button>
        </div>

        <div className="su-actions">
          <button className="su-btn su-btn--primary" type="submit">
            Log in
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
