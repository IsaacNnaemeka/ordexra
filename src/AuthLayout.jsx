import React from "react";
import BrandLogo from "./BrandLogo.jsx";
import { useOrdexraTheme } from "./useOrdexraTheme.js";
import "./OrdexraAuth.css";

export default function AuthLayout({ image, imageAlt, accountPrompt, accountHref, accountAction, backHref = "/", backLabel = "Back to homepage", children }) {
  const [dark] = useOrdexraTheme();

  return (
    <div className="ordexra-auth" data-theme={dark ? "dark" : "light"}>
      <header className="ordexra-auth__header">
        <a href="/" aria-label="Ordexra homepage"><BrandLogo /></a>
        <div className="su-top__account">
          <span>{accountPrompt}</span>
          <a href={accountHref}>{accountAction}</a>
        </div>
      </header>
      <div className="ordexra-auth__layout">
        <main className="ordexra-auth__main">
          <a className="ordexra-auth__back" href={backHref}>
            <span aria-hidden="true">←</span> {backLabel}
          </a>
          {children}
        </main>
        <figure className="ordexra-auth__visual">
          <img src={image} alt={imageAlt} />
          <figcaption>Beyond every order.</figcaption>
        </figure>
      </div>
    </div>
  );
}
