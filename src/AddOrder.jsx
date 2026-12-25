import React, { useEffect, useRef, useState } from "react";
import { api } from "./services/api.js";

const currency = new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", maximumFractionDigits: 0 });
export const orderMoney = amount => currency.format(amount ?? 0);

export function AddOrder({ business, catalogue, onCancel, onSave, onCatalogue }) {
  const dialog = useRef(null);
  const submission = useRef(null);
  const saving = useRef(false);
  const [selected, setSelected] = useState("");
  const [lines, setLines] = useState([]);
  const [customerName, setCustomerName] = useState("");
  const [locationLabel, setLocation] = useState("");
  const [station, setStation] = useState("");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const available = catalogue.filter(item => item.id && !item.sold && item.stock !== 0 && !item.review);
  const byId = new Map(catalogue.map(item => [item.id, item]));
  const total = lines.reduce((sum, line) => sum + (byId.get(line.id)?.price ?? 0) * Number(line.quantity), 0);

  useEffect(() => {
    const modal = dialog.current;
    modal.showModal();
    return () => modal.close();
  }, []);

  function addLine() {
    const item = byId.get(Number(selected));
    if (!item || lines.some(line => line.id === item.id) || lines.length >= 50) return;
    setLines(current => [...current, { id: item.id, quantity: 1, options: [] }]);
    setSelected("");
    setError("");
  }

  function updateLine(id, fields) {
    setLines(current => current.map(line => line.id === id ? { ...line, ...fields } : line));
  }

  async function save(event) {
    event.preventDefault();
    if (saving.current || !lines.length) return;
    saving.current = true;
    setBusy(true);
    setError("");
    try {
      const body = {
        businessId: business.id, customerName, locationLabel, station, notes,
        items: lines.map(line => ({ ...line, quantity: Number(line.quantity) })),
      };
      const fingerprint = JSON.stringify(body);
      if (submission.current?.fingerprint !== fingerprint) {
        const key = Array.from(crypto.getRandomValues(new Uint8Array(32)), byte => byte.toString(16).padStart(2, "0")).join("");
        submission.current = { key, fingerprint };
      }
      onSave(await api.createManualOrder({ ...body, submissionKey: submission.current.key }));
    } catch (error) {
      setError(error.message);
    } finally {
      saving.current = false;
      setBusy(false);
    }
  }

  return (
    <dialog ref={dialog} className="lo-dialog" aria-labelledby="lo-add-title" onCancel={event => {
      event.preventDefault();
      if (!saving.current) onCancel();
    }}>
      <form onSubmit={save}>
        <header><h2 id="lo-add-title">Add order</h2><p>Choose items from your catalogue and save the order to New.</p></header>
        <div className="lo-dialog-body">
          <fieldset disabled={busy}>
            <div className="lo-pick">
              <label>Catalogue item
                <select value={selected} onChange={event => setSelected(event.target.value)}>
                  <option value="">{available.length ? "Choose an item" : "No available catalogue items"}</option>
                  {available.map(item => <option key={item.id} value={item.id} disabled={lines.some(line => line.id === item.id)}>
                    {item.name} · {orderMoney(item.price)}
                  </option>)}
                </select>
              </label>
              <button type="button" className="lo-button lo-button--quiet" onClick={addLine} disabled={!selected || lines.length >= 50}>Add item</button>
            </div>
            {!available.length && (
              <p className="lo-catalogue-hint">Add an available item to your catalogue to start this order.{" "}
                <button type="button" onClick={onCatalogue}>Open catalogue</button>
              </p>
            )}
            {lines.map(line => {
              const item = byId.get(line.id);
              return (
                <div className="lo-line" key={line.id}>
                  <div><strong>{item?.name ?? "Unavailable item"}</strong><small>{orderMoney(item?.price)} each</small></div>
                  <label>Quantity
                    <input type="number" min="1" max={Math.min(100, item?.stock ?? 100)} required
                      value={line.quantity} onChange={event => updateLine(line.id, { quantity: event.target.value })} />
                  </label>
                  <button className="lo-button lo-button--quiet" type="button" aria-label={`Remove ${item?.name ?? "item"}`}
                    onClick={() => setLines(current => current.filter(other => other.id !== line.id))}>Remove</button>
                  {!!item?.addons?.length && (
                    <div className="lo-addons" role="group" aria-label={`Add-ons for ${item.name}`}>
                      {item.addons.map(option => <label key={option}>
                        <input type="checkbox" checked={line.options.includes(option)} onChange={event => updateLine(line.id, {
                          options: event.target.checked ? [...line.options, option] : line.options.filter(value => value !== option),
                        })} /> {option}
                      </label>)}
                    </div>
                  )}
                </div>
              );
            })}
            <div className="lo-fields">
              <label>Customer name <span>(optional)</span><input value={customerName} maxLength={120} onChange={event => setCustomerName(event.target.value)} /></label>
              <label>Table or location <span>(optional)</span><input value={locationLabel} maxLength={120} placeholder="e.g. Table 4" onChange={event => setLocation(event.target.value)} /></label>
              {!!business.stations?.length && <label>Station<select value={station} onChange={event => setStation(event.target.value)}>
                <option value="">Default station</option>
                {business.stations.map(name => <option key={name}>{name}</option>)}
              </select></label>}
              <label className="lo-notes-label">Order notes <span>(optional)</span><textarea value={notes} rows={2} maxLength={2000} onChange={event => setNotes(event.target.value)} /></label>
            </div>
          </fieldset>
          {error && <p className="lo-error" role="alert">{error}</p>}
        </div>
        <footer>
          <div className="lo-total"><span>Estimated total</span><strong>{orderMoney(total)}</strong></div>
          <button className="lo-button lo-button--quiet" type="button" disabled={busy} onClick={onCancel}>Cancel</button>
          <button className="lo-button lo-button--primary" type="submit" disabled={busy || !lines.length}>{busy ? "Saving…" : "Save order"}</button>
        </footer>
      </form>
    </dialog>
  );
}
