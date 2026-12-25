import React from "react";
import { Icon } from "./Icons.jsx";

export default function DashboardSearch({ label, placeholder, value, onChange }) {
  return (
    <div className="bd-dashboard-search" role="search">
      <Icon name="search" size={16} />
      <input type="search" aria-label={label} placeholder={placeholder}
        value={value} onChange={event => onChange(event.target.value)} />
    </div>
  );
}
