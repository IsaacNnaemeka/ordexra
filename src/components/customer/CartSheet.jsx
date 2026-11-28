import React, { useEffect } from "react";

const money = (amount) => `₦${Number(amount || 0).toLocaleString("en-NG")}`;

export default function CartSheet({
  open,
  items,
  total,
  count,
  isOpen,
  processing,
  onClose,
  onRemove,
  onQuantity,
  onAction,
  actionLabel,
}) {
  useEffect(() => {
    if (!open) return undefined;
    const closeOnEscape = (event) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="cs-overlay" onMouseDown={onClose}>
      <section
        className="cs-sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby="cs-cart-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="cs-sheet__handle" aria-hidden="true" />
        <header className="cs-sheet__header">
          <div>
            <h2 id="cs-cart-title">Your order</h2>
            <p>{count} {count === 1 ? "item" : "items"}</p>
          </div>
          <button type="button" className="cs-icon-button" onClick={onClose} aria-label="Close order">
            ×
          </button>
        </header>

        {items.length === 0 ? (
          <p className="cs-empty">Your cart is empty.</p>
        ) : (
          <ul className="cs-cart-list">
            {items.map((item) => (
              <li className="cs-cart-item" key={item.key}>
                <div className="cs-cart-item__copy">
                  <strong>{item.name}</strong>
                  {item.variant && <small>{item.variant}</small>}
                  {item.options.length > 0 && <small>{item.options.join(", ")}</small>}
                  {item.note && <small>Note: {item.note}</small>}
                  <span>{money(item.price * item.quantity)}</span>
                </div>
                <div className="cs-quantity" aria-label={`${item.name} quantity`}>
                  <button type="button" onClick={() => onQuantity(item.key, item.quantity - 1)} aria-label={`Remove one ${item.name}`}>−</button>
                  <span>{item.quantity}</span>
                  <button type="button" onClick={() => onQuantity(item.key, item.quantity + 1)} aria-label={`Add one ${item.name}`}>+</button>
                </div>
                <button type="button" className="cs-text-button" onClick={() => onRemove(item.key)}>
                  Remove
                </button>
              </li>
            ))}
          </ul>
        )}

        <div className="cs-sheet__footer">
          <div className="cs-total"><span>Total</span><strong>{money(total)}</strong></div>
          {!isOpen && <p className="cs-inline-alert">This business is currently closed.</p>}
          <button
            type="button"
            className="cs-primary"
            disabled={!items.length || !isOpen || processing}
            onClick={onAction}
          >
            {processing ? "Sending…" : actionLabel}
          </button>
        </div>
      </section>
    </div>
  );
}
