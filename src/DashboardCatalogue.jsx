import React, { useRef, useState } from "react";
import CatalogueItemDialog, { cataloguePhotoTypes } from "./CreateCatalogueItem.jsx";
import { updateMenuItem } from "./customer/customerData.js";
import { Icon } from "./Icons.jsx";

export default function DashboardCatalogue({ businessId, items, setItems, Toggle, type }) {
  const [category, setCategory] = useState(null);
  const [editor, setEditor] = useState(null);
  const [error, setError] = useState("");
  const [pending, setPending] = useState([]);
  const picker = useRef(null);
  const categories = [...new Set(items.map(item => item.cat))];
  const selectedCategory = categories.includes(category) ? category : null;

  function remember(saved) {
    setItems(current => current.some(item => item.id === saved.id)
      ? current.map(item => item.id === saved.id ? saved : item)
      : [...current, saved]);
  }

  async function update(item, fields) {
    setError("");
    setPending(current => [...current, item.id]);
    try {
      remember(await updateMenuItem(item.id, fields));
    } catch (failure) {
      setError(failure.message);
    } finally {
      setPending(current => current.filter(id => id !== item.id));
    }
  }

  return (
    <>
      {type && <p className="bd-muted-copy">Customers see these after scanning a QR code.</p>}
      <div className="bd-toolbar">
        <div className="bd-chips" aria-label="Catalogue categories">
          {[null, ...categories].map(name => (
            <button type="button" key={name ?? ""} aria-pressed={selectedCategory === name}
              className={`bd-chip${selectedCategory === name ? " is-on" : ""}`} onClick={() => setCategory(name)}>
              {name ?? "All"}
            </button>
          ))}
        </div>
        <div className="bd-toolbar-actions bd-catalogue-actions">
          <button className="bd-ghost" type="button" disabled={!businessId} onClick={() => picker.current.click()}>
            <Icon name="image" size={16} /> Import from photo
          </button>
          <input hidden ref={picker} type="file" accept={cataloguePhotoTypes} onChange={event => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (file) setEditor({ file });
          }} />
          <button className="bd-button" type="button" disabled={!businessId} onClick={() => setEditor({})}>
            Add catalogue item
          </button>
        </div>
      </div>
      {error && <p className="bd-note" role="alert">{error}</p>}
      <div className="bd-list">
        {items.filter(item => selectedCategory === null || item.cat === selectedCategory).map(item => {
          const saving = pending.includes(item.id);
          return (
            <div key={item.id} className={`bd-item${item.sold ? " is-sold" : ""}`}>
              <div className="bd-product-icon">
                {item.image ? <img src={item.image} alt="" loading="lazy" /> : <Icon name={type === "hotel" ? "bell" : "catalogue"} />}
              </div>
              <div className="bd-grow">
                <b>{item.name}</b>
                <small>{item.cat}{item.stock != null && ` · ${item.stock} in stock`}
                  {item.addons?.length > 0 && ` · Add-ons: ${item.addons.join(", ")}`}</small>
                <label className="bd-price-label">Price
                  <input key={item.price} className="bd-price" type="number" min="0" max="100000000" step="1" required
                    defaultValue={item.price} readOnly={saving} onKeyDown={event => {
                      if (event.key === "Enter") event.currentTarget.blur();
                    }} onBlur={event => {
                      const input = event.currentTarget;
                      const price = input.valueAsNumber;
                      if (!input.checkValidity() || saving || price === item.price) {
                        input.value = item.price;
                        return;
                      }
                      input.value = item.price;
                      void update(item, { price });
                    }} />
                </label>
              </div>
              <button type="button" className="bd-ghost" disabled={saving} aria-label={`Edit ${item.name}`}
                onClick={() => setEditor({ item })}><Icon name="edit" size={16} /> Edit</button>
              <div className="bd-switch-row">
                <span>{item.sold ? (type ? "Unavailable" : "Sold out") : "Available"}</span>
                <Toggle on={!item.sold} onChange={value => { if (!saving) void update(item, { sold: !value }); }}
                  label={`Availability of ${item.name}`} disabled={saving} />
              </div>
            </div>
          );
        })}
      </div>
      {editor && <CatalogueItemDialog businessId={businessId} {...editor} onClose={() => setEditor(null)}
        onSave={saved => { remember(saved); setCategory(saved.cat); setEditor(null); }} />}
    </>
  );
}
