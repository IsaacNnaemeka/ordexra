import React, { useEffect, useState } from "react";

const money = (amount) => `₦${Number(amount || 0).toLocaleString("en-NG")}`;

export default function ItemSheet({ item, isOpen, onClose, onAdd }) {
  const [options, setOptions] = useState([]);
  const [note, setNote] = useState("");

  useEffect(() => {
    setOptions([]);
    setNote("");
  }, [item]);

  useEffect(() => {
    if (!item) return undefined;
    const closeOnEscape = (event) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [item, onClose]);

  if (!item) return null;

  return (
    <div className="cs-overlay" onMouseDown={onClose}>
      <section
        className="cs-sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby="cs-item-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="cs-sheet__handle" aria-hidden="true" />
        <header className="cs-sheet__header">
          <div>
            <h2 id="cs-item-title">{item.name}</h2>
            <strong>{money(item.price)}</strong>
          </div>
          <button type="button" className="cs-icon-button" onClick={onClose} aria-label="Close item details">
            ×
          </button>
        </header>
        {item.description && <p className="cs-item-description">{item.description}</p>}
        {item.addons?.length > 0 && (
          <fieldset className="cs-options">
            <legend>Add-ons</legend>
            {item.addons.map((option) => (
              <label key={option}>
                <input
                  type="checkbox"
                  checked={options.includes(option)}
                  onChange={() =>
                    setOptions((current) =>
                      current.includes(option)
                        ? current.filter((value) => value !== option)
                        : [...current, option],
                    )
                  }
                />
                <span>{option}</span>
              </label>
            ))}
          </fieldset>
        )}
        <label className="cs-field">
          Note for the kitchen
          <textarea
            value={note}
            onChange={(event) => setNote(event.target.value)}
            placeholder="For example, no pepper"
            rows={3}
          />
        </label>
        <button
          type="button"
          className="cs-primary"
          disabled={!isOpen || item.sold}
          onClick={() => {
            onAdd(item, { options, note });
            onClose();
          }}
        >
          Add to order · {money(item.price)}
        </button>
      </section>
    </div>
  );
}
