import React, { useState } from "react";
import BrandLogo from "./BrandLogo.jsx";

export default function AuthMobileNav() {
  const [open, setOpen] = useState(false);

  return (
    <header className="nav-wrap auth-mobile-nav">
      <nav className="nav" aria-label="Main navigation">
        <a href="/" className="logo">
          <BrandLogo />
        </a>
        <div
          id="auth-mobile-nav-links"
          className={`nav__links ${open ? "is-open" : ""}`}
        >
          <a href="/#how" onClick={() => setOpen(false)}>
            How it works
          </a>
          <a href="/#platform" onClick={() => setOpen(false)}>
            Features
          </a>
          <a href="/#solutions" onClick={() => setOpen(false)}>
            Solutions
          </a>
          <a href="/#resources" onClick={() => setOpen(false)}>
            FAQ
          </a>
          <a href="/login" onClick={() => setOpen(false)}>
            Log in
          </a>
        </div>
        <a href="/signup" className="btn btn--dark">
          Get started
        </a>
        <button
          type="button"
          className="burger"
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
          aria-controls="auth-mobile-nav-links"
          onClick={() => setOpen((value) => !value)}
        >
          ☰
        </button>
      </nav>
    </header>
  );
}
