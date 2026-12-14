import React, { useState } from "react";
import AuthMobileNav from "./AuthMobileNav.jsx";
import BrandLogo from "./BrandLogo.jsx";
import loginImage from "./assets/hero/login-people.png";

function Login() {
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");

  const handleLogin = (event) => {
    event.preventDefault();
  };

  return (
    <>
      <AuthMobileNav />
      <div className="su">
        <aside className="su-side su-side--image">
          <img
            className="su-side__image"
            src={loginImage}
            alt="Two friends smiling as they use their phones outdoors"
          />
        </aside>

        <main className="su-main">
          <div className="su-top">
            <a className="su-top__back" href="/" aria-label="Ordexra homepage">
              <BrandLogo />
            </a>
            <div className="su-top__account">
              <span>New to Ordexra?</span>
              <a href="/signup">Create an account</a>
            </div>
          </div>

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
        </main>
      </div>
    </>
  );
}

export default Login;
