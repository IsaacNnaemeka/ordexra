import React, { useState } from "react";
import RestaurantMenu from "./RestaurantMenu";

export default function HotelExperience({ business, catalogue, cart, onRequest }) {
  const [activeTile, setActiveTile] = useState(null);
  const [choice, setChoice] = useState("");
  const [note, setNote] = useState("");
  const [preferredTime, setPreferredTime] = useState("");
  const tiles = business.services || [];

  const roomServiceItems = catalogue.filter((item) =>
    ["food", "drinks", "meals"].includes((item.cat || "").toLowerCase()),
  );
  const closeRequest = () => {
    setActiveTile(null);
    setChoice("");
    setNote("");
    setPreferredTime("");
  };
  const submitRequest = async (event) => {
    event.preventDefault();
    if (!activeTile || !choice) return;
    const submitted = await onRequest({
      title: activeTile.title,
      station: activeTile.station,
      items: [choice],
      details: [note.trim(), preferredTime && `Preferred time: ${preferredTime}`]
        .filter(Boolean)
        .join(" · "),
    });
    if (submitted) closeRequest();
  };

  if (activeTile?.id === "room-service") {
    return (
      <div className="cs-experience">
        <button type="button" className="cs-back-button" onClick={closeRequest}>← All services</button>
        <header className="cs-page-heading">
          <p className="cs-eyebrow">Room service</p>
          <h1>Food and drinks</h1>
        </header>
        <RestaurantMenu items={roomServiceItems} isOpen={business.isOpen} addItem={cart.addItem} />
      </div>
    );
  }

  if (activeTile?.id === "facilities") {
    return (
      <div className="cs-experience">
        <button type="button" className="cs-back-button" onClick={closeRequest}>← All services</button>
        <header className="cs-page-heading">
          <p className="cs-eyebrow">Hotel information</p>
          <h1>Spa, gym & pool</h1>
          <p>Ask the front desk about opening hours and availability.</p>
        </header>
        <button type="button" className="cs-primary" disabled={!business.isOpen} onClick={() => setActiveTile({ ...activeTile, id: "facility-request" })}>
          Ask the front desk
        </button>
      </div>
    );
  }

  if (activeTile) {
    return (
      <div className="cs-experience">
        <button type="button" className="cs-back-button" onClick={closeRequest}>← All services</button>
        <header className="cs-page-heading">
          <p className="cs-eyebrow">Hotel service</p>
          <h1>{activeTile.title}</h1>
          <p>{activeTile.copy}</p>
        </header>
        <form className="cs-form" onSubmit={submitRequest}>
          <label className="cs-field">
            What do you need?
            <select value={choice} onChange={(event) => setChoice(event.target.value)} required>
              <option value="">Choose a request</option>
              {activeTile.options.map((option) => <option key={option}>{option}</option>)}
            </select>
          </label>
          <label className="cs-field">
            Preferred time <span>(optional)</span>
            <input type="time" value={preferredTime} onChange={(event) => setPreferredTime(event.target.value)} />
          </label>
          <label className="cs-field">
            Note <span>(optional)</span>
            <textarea rows={3} value={note} onChange={(event) => setNote(event.target.value)} placeholder="Add any useful details" />
          </label>
          <button type="submit" className="cs-primary" disabled={!business.isOpen || !choice}>
            Send request
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="cs-experience">
      <header className="cs-page-heading">
        <p className="cs-eyebrow">Guest services</p>
        <h1>How can we help?</h1>
      </header>
      <div className="cs-service-grid">
        {tiles.map((tile) => (
          <button
            type="button"
            className="cs-service-tile"
            key={tile.id}
            onClick={() => setActiveTile(tile)}
          >
            <strong>{tile.title}</strong>
            <span>{tile.copy}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
