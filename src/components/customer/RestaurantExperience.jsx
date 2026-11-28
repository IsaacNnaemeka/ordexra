import React from "react";
import RestaurantMenu from "./RestaurantMenu";

export default function RestaurantExperience({
  business,
  catalogue,
  cart,
  onRequest,
}) {
  return (
    <div className="cs-experience">
      <header className="cs-page-heading">
        <p className="cs-eyebrow">Menu</p>
        <h1>What would you like?</h1>
      </header>
      <div className="cs-quick-actions">
        <button type="button" className="cs-quick-action" disabled={!business.isOpen} onClick={() => onRequest("Call waiter", "Counter")}>
          Call waiter
        </button>
        <button type="button" className="cs-quick-action" disabled={!business.isOpen} onClick={() => onRequest("Request bill", "Counter")}>
          Request bill
        </button>
      </div>
      <RestaurantMenu
        items={catalogue}
        isOpen={business.isOpen}
        addItem={cart.addItem}
      />
    </div>
  );
}
