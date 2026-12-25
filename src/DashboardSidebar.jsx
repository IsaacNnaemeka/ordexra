import React, { useId, useState } from "react";
import BrandLogo from "./BrandLogo.jsx";
import DashboardTheme from "./DashboardTheme.jsx";
import { Icon } from "./Icons";
import symbol from "./assets/ordexra-symbol.png";

const preferenceKey = "ordexra-sidebar-collapsed";

export default function DashboardSidebar({ children, help, dark, toggleTheme, logOut }) {
  const navigationId = useId();
  const [collapsed, setCollapsed] = useState(() => {
    try { return localStorage.getItem(preferenceKey) === "true"; }
    catch { return false; }
  });
  const toggleLabel = collapsed ? "Expand navigation" : "Collapse navigation";

  function toggleSidebar() {
    const next = !collapsed;
    setCollapsed(next);
    try { localStorage.setItem(preferenceKey, String(next)); }
    catch { /* The sidebar still works when storage is unavailable. */ }
  }

  return (
    <aside className="bd-sidebar" data-collapsed={collapsed} aria-label="Business dashboard navigation">
      <div className="bd-sidebar-heading">
        <a className="bd-logo" href="/" aria-label="Ordexra home" title="Ordexra home">
          {collapsed ? <img className="bd-sidebar-symbol" src={symbol} alt="" /> : <BrandLogo dark={dark} />}
        </a>
        <button type="button" className="bd-sidebar-toggle" onClick={toggleSidebar}
          aria-label={toggleLabel} title={toggleLabel} aria-controls={navigationId} aria-expanded={!collapsed}>
          <Icon name={collapsed ? "sidebarExpand" : "sidebarCollapse"} size={17} />
        </button>
      </div>
      <nav id={navigationId} aria-label="Workspace">{children}</nav>
      <div className="bd-sidebar-footer">
        <div className="bd-sidebar-help">
          {help}
          <a href="mailto:hello@chopfast.co">Get support</a>
        </div>
        <DashboardTheme dark={dark} onToggle={toggleTheme} />
        <button type="button" className="bd-nav-item bd-logout" onClick={logOut} aria-label="Log out" title="Log out">
          <span><Icon name="logout" /></span>
          <span className="bd-nav-text">Log out</span>
        </button>
      </div>
    </aside>
  );
}
