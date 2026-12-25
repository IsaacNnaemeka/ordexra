import React from "react";
import { Icon } from "./Icons";

export default function DashboardTheme({ dark, onToggle }) {
  return (
    <div className="bd-theme" role="group" aria-label="Dashboard theme">
      <span className="bd-theme-title">Appearance</span>
      <div className="bd-theme-options">
        <span className="bd-theme-mode" data-current={!dark} aria-hidden="true">Light <Icon name="sun" size={15} /></span>
        <button type="button" className="bd-theme-switch" role="switch" aria-label="Dark mode"
          aria-checked={dark} onClick={onToggle} title={dark ? "Switch to light mode" : "Switch to dark mode"}>
          <span className="bd-theme-track" aria-hidden="true" />
          <span className="bd-theme-icon"><Icon name={dark ? "moon" : "sun"} size={18} /></span>
        </button>
        <span className="bd-theme-mode" data-current={dark} aria-hidden="true"><Icon name="moon" size={15} /> Dark</span>
      </div>
    </div>
  );
}
