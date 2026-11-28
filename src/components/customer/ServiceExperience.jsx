import React, { useState } from "react";
import RetailExperience from "./RetailExperience";
import { readCustomerProfile, saveCustomerProfile } from "../../customer/customerHistory";

const money = (amount) => `₦${Number(amount || 0).toLocaleString("en-NG")}`;

export default function ServiceExperience({
  business,
  catalogue,
  cart,
  checkout,
  setCheckout,
  onRequest,
  onPlaceOrder,
}) {
  const [tab, setTab] = useState("services");
  const [selectedService, setSelectedService] = useState(null);
  const [walkIn, setWalkIn] = useState(false);
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [profile] = useState(readCustomerProfile);
  const [customerName, setCustomerName] = useState(profile.name || "");
  const [phone, setPhone] = useState(profile.phone || "");
  const minDate = new Date().toISOString().slice(0, 10);

  const submitBooking = async (event) => {
    event.preventDefault();
    saveCustomerProfile({ ...profile, name: customerName.trim(), phone: phone.trim() });
    await onRequest({
      title: selectedService.name,
      station: "Counter",
      items: [
        { name: selectedService.name, quantity: 1 },
        ...cart.items,
      ],
      total: cart.total,
      customer: { name: customerName.trim(), phone: phone.trim() },
      details: walkIn ? "Walk-in now" : `Requested ${date} at ${time}`,
    });
  };

  if (tab === "products") {
    return (
      <>
        <div className="cs-experience-tabs" role="tablist" aria-label="Services or products">
          <button type="button" role="tab" aria-selected={false} onClick={() => { setTab("services"); setCheckout(false); }}>
            Services
          </button>
          <button type="button" role="tab" aria-selected={!checkout} className={!checkout ? "is-active" : ""} onClick={() => setCheckout(false)}>
            Products
          </button>
        </div>
        <RetailExperience
          business={business}
          catalogue={catalogue}
          cart={cart}
          checkout={checkout}
          setCheckout={setCheckout}
          onPlaceOrder={onPlaceOrder}
        />
      </>
    );
  }

  if (selectedService) {
    return (
      <div className="cs-experience">
        <div className="cs-experience-tabs" role="tablist" aria-label="Services or products">
          <button type="button" role="tab" aria-selected className="is-active" onClick={() => setSelectedService(null)}>Services</button>
          <button type="button" role="tab" aria-selected={false} onClick={() => { setTab("products"); setSelectedService(null); }}>
            Products
          </button>
        </div>
        <button type="button" className="cs-back-button" onClick={() => setSelectedService(null)}>← Services</button>
        <header className="cs-page-heading">
          <p className="cs-eyebrow">Booking request</p>
          <h1>{selectedService.name}</h1>
          <p>{selectedService.duration} · {selectedService.price == null ? "Price on request" : money(selectedService.price)}</p>
        </header>
        <form className="cs-form" onSubmit={submitBooking}>
          <label className="cs-choice cs-choice--single">
            <input type="checkbox" checked={walkIn} onChange={(event) => setWalkIn(event.target.checked)} />
            <span>Walk-in now</span>
          </label>
          {!walkIn && (
            <div className="cs-form-row">
              <label className="cs-field">
                Date
                <input type="date" min={minDate} value={date} onChange={(event) => setDate(event.target.value)} required />
              </label>
              <label className="cs-field">
                Time
                <input type="time" value={time} onChange={(event) => setTime(event.target.value)} required />
              </label>
            </div>
          )}
          <label className="cs-field">
            Name
            <input autoComplete="name" value={customerName} onChange={(event) => setCustomerName(event.target.value)} required />
          </label>
          <label className="cs-field">
            Phone number
            <input type="tel" autoComplete="tel" value={phone} onChange={(event) => setPhone(event.target.value)} required />
          </label>
          {cart.count > 0 && (
            <div className="cs-inline-summary">
              <strong>Products added</strong>
              <span>{cart.count} {cart.count === 1 ? "item" : "items"} · {money(cart.total)}</span>
            </div>
          )}
          <button type="submit" className="cs-primary" disabled={!business.isOpen}>
            Send booking request
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="cs-experience">
      <div className="cs-experience-tabs" role="tablist" aria-label="Services or products">
        <button type="button" role="tab" aria-selected={true} className="is-active" onClick={() => setTab("services")}>Services</button>
        <button type="button" role="tab" aria-selected={false} onClick={() => setTab("products")}>Products</button>
      </div>
      <header className="cs-page-heading">
        <p className="cs-eyebrow">{business.name}</p>
        <h1>Choose a service</h1>
      </header>
      {business.services?.length ? (
        <ul className="cs-service-list">
          {business.services.map((service) => (
            <li className="cs-service-row" key={service.id}>
              <div>
                <strong>{service.name}</strong>
                <span>{service.duration} · {service.price == null ? "Price on request" : money(service.price)}</span>
              </div>
              <button type="button" className="cs-secondary" disabled={!business.isOpen} onClick={() => setSelectedService(service)}>
                Choose
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="cs-empty">Services are not available yet.</p>
      )}
    </div>
  );
}
