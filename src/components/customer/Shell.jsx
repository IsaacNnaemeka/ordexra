import React, { useState } from "react";
import CartSheet from "./CartSheet";

const money = (amount) => `₦${Number(amount || 0).toLocaleString("en-NG")}`;

export default function Shell({
  business,
  locationLabel,
  cart,
  isOpen,
  processing,
  actionLabel,
  onCartAction,
  onHistory,
  pendingCount = 0,
  children,
}) {
  const [cartOpen, setCartOpen] = useState(false);
  const accent = business.accent || "#12372a";
  const handleCartAction = () => {
    setCartOpen(false);
    onCartAction();
  };

  return (
    <div className="cs-page" style={{ "--business-accent": accent }}>
      <header className="cs-header">
        <a className="cs-brand" href="/" aria-label={`${business.name} customer page`}>
          {business.logo ? (
            <img className="cs-brand__logo" src={business.logo} alt="" />
          ) : (
            <span className="cs-brand__fallback" aria-hidden="true">
              {business.name.slice(0, 1).toUpperCase()}
            </span>
          )}
          <span className="cs-brand__name">{business.name}</span>
        </a>
        <div className="cs-header__meta">
          <button type="button" className="cs-history-button" onClick={onHistory} aria-label="View orders and requests">
            Orders{pendingCount > 0 && <b>{pendingCount}</b>}
          </button>
          {locationLabel && <span className="cs-location">{locationLabel}</span>}
          <span className={`cs-open-pill${isOpen ? "" : " is-closed"}`}>
            <i aria-hidden="true" />
            {isOpen ? "Open" : "Closed"}
          </span>
        </div>
      </header>

      {!isOpen && (
        <div className="cs-closed-banner" role="status">
          <strong>Currently closed</strong>
          <span>You can browse, but new orders and requests are paused.</span>
        </div>
      )}

      <main className="cs-main">{children}</main>

      {cart.count > 0 && (
        <div className="cs-cart-bar">
          <div className="cs-cart-bar__summary">
            <span className="cs-cart-count">{cart.count}</span>
            <span>{money(cart.total)}</span>
          </div>
          <button type="button" className="cs-cart-bar__button" onClick={() => setCartOpen(true)}>
            View order
          </button>
        </div>
      )}

      {cart.error && (
        <div className="cs-cart-error" role="alert">
          <span>{cart.error}</span>
          <button type="button" onClick={cart.clearCart}>Clear saved cart</button>
        </div>
      )}

      <CartSheet
        open={cartOpen}
        items={cart.items}
        total={cart.total}
        count={cart.count}
        isOpen={isOpen}
        processing={processing}
        onClose={() => setCartOpen(false)}
        onRemove={cart.removeItem}
        onQuantity={cart.setQuantity}
        onAction={handleCartAction}
        actionLabel={actionLabel}
      />
    </div>
  );
}
