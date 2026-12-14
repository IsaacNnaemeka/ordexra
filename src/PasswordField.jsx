import React, { useState } from "react";
import { Icon } from "./Icons.jsx";

export default function PasswordField({ id, label, placeholder, value, onChange, minLength, autoComplete = "new-password" }) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="su-field">
      <label htmlFor={id}>{label}</label>
      <div className="su-password">
        <input id={id} name={id} type={visible ? "text" : "password"} autoComplete={autoComplete}
          value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder}
          minLength={minLength} maxLength={128} required />
        <button type="button" aria-label={`${visible ? "Hide" : "Show"} ${label.toLowerCase()}`} aria-controls={id}
          onClick={() => setVisible(!visible)}>
          <Icon name={visible ? "eyeOff" : "eye"} />
        </button>
      </div>
    </div>
  );
}
