import React from "react";
import lightLogo from "./assets/ordexra-logo.png";
import darkLogo from "./assets/ordexra-logo-dark.png";

export default function BrandLogo({ dark = false }) {
  if (dark) return <img className="ordexra-logo" src={darkLogo} alt="Ordexra" />;
  return <>
    <img className="ordexra-logo ordexra-logo--light" src={lightLogo} alt="Ordexra" />
    <img className="ordexra-logo ordexra-logo--dark" src={darkLogo} alt="Ordexra" />
  </>;
}
