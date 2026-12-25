import React, { useEffect, useRef, useState } from "react";
import { Icon } from "./Icons.jsx";
import { canMarkPaid, orderKey } from "./customer/customerData.js";
import { AddOrder, orderMoney } from "./AddOrder.jsx";
import "./LiveOrders.css";

const stages = [
  { key: "new", label: "New", next: "preparing", action: "Accept", example: ["Table 04", 4500, "1× Jollof rice", "2× Chapman"] },
  { key: "preparing", label: "Preparing", next: "ready", action: "Mark ready", example: ["Table 07", 5900, "2× Grilled chicken", "1× Plantain"] },
  { key: "ready", label: "Ready", next: "done", action: "Mark done", example: ["Table 09", 3400, "1× Fried rice", "1× Zobo"] },
  { key: "done", label: "Done", example: ["Table 02", 1800, "2× Puff puff", "1× Chapman"] },
];

function sampleOrders() {
  const now = Date.now();
  return stages.map(({ key, example: [loc, total, ...items] }, index) => ({
    id: `DEMO-${String(index + 1).padStart(3, "0")}`, kind: "order", sample: true, status: key, loc, items, station: "Table",
    total, t: now - index * 600_000, pay: "unpaid", paymentSource: "offline", method: "Pay later",
  }));
}

export function LiveOrderSearch({ value, onChange }) {
  return (
    <div className="bd-order-search" role="search">
      <Icon name="search" size={16} />
      <input type="search" aria-label="Search orders and requests" placeholder="Search orders…"
        value={value} onChange={event => onChange(event.target.value)} />
    </div>
  );
}

function playOrderSound() {
  try {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    const audio = new Audio();
    const gain = audio.createGain();
    const tone = audio.createOscillator();
    gain.connect(audio.destination);
    tone.connect(gain);
    tone.frequency.value = 720;
    gain.gain.setValueAtTime(0.13, audio.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.22);
    tone.onended = () => void audio.close().catch(() => {});
    tone.start();
    tone.stop(audio.currentTime + 0.22);
  } catch {
    // Browsers may require the user to interact with the page before playing audio.
  }
}

function OrderCard({ order, stage, onPatch }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const time = new Date(order.t);
  const payment = { paid: "Paid", unpaid: "Unpaid", pending: "Pending", failed: "Failed" }[order.pay];
  async function update(patch) {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await onPatch(order, patch);
    } catch (error) {
      setError(error.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <article className={`lo-card${order.sample ? " lo-example" : ""}`}
      aria-label={`${order.kind === "request" ? "Request" : "Order"} #${order.id}`}>
      <div className="lo-card-heading">
        {order.sample ? <span className="lo-example-label">Order #{order.id}</span> : (
          <>
            <strong>{order.kind === "request" ? "Request" : "Order"} #{order.id}</strong>
            <time dateTime={time.toISOString()}>{time.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</time>
          </>
        )}
      </div>
      <div className="lo-location"><Icon name="pin" size={15} />{order.loc}{order.station && ` · ${order.station}`}</div>
      {order.customerName && <p className="lo-customer">{order.customerName}</p>}
      {order.customerEmail && <p className="lo-note">{order.customerEmail}</p>}
      {order.fulfilment && order.customerPhone && <p className="lo-note">{order.customerPhone}</p>}
      {order.deliveryAddress && <p className="lo-note">{order.deliveryAddress}</p>}
      <ul className="lo-items">{order.items.map((item, index) => <li key={index}>{item}</li>)}</ul>
      {order.kind !== "request" && order.details && <p className="lo-note">{order.details}</p>}
      <div className="lo-card-summary">
        {payment && <span className={`lo-payment lo-payment--${order.pay}`} title={order.method}>{payment}</span>}
        <strong className="lo-total" aria-label={`Total ${orderMoney(order.total)}`}>{orderMoney(order.total)}</strong>
      </div>
      {(stage.next || canMarkPaid(order)) && (
        <div className="lo-actions">
          {stage.next && <button type="button" className="lo-button lo-button--primary" disabled={busy}
            onClick={() => update({ status: stage.next })}>{stage.action}</button>}
          {stage.key === "new" && <button type="button" className="lo-button lo-button--quiet" disabled={busy}
            onClick={() => update({ status: "cancelled" })}>Decline</button>}
          {canMarkPaid(order) && <button type="button" className="lo-button lo-button--quiet" disabled={busy}
            onClick={() => update({ paymentStatus: "paid" })}>Mark paid</button>}
        </div>
      )}
      {error && <p className="lo-error" role="alert">{error}</p>}
    </article>
  );
}

export default function LiveOrders({ dark, business, orders, items, query = "", onPatch, onAdd, onCatalogue }) {
  const [station, setStation] = useState("");
  const [sort, setSort] = useState("newest");
  const [active, setActive] = useState("new");
  const [sound, setSound] = useState(true);
  const [adding, setAdding] = useState(false);
  const [notice, setNotice] = useState("");
  const [samples, setSamples] = useState(sampleOrders);
  const known = useRef(null);
  const showingSamples = Boolean(business && orders.length === 0);
  const boardOrders = showingSamples ? samples : orders;
  const stations = [...new Set([...(business?.stations ?? []), ...boardOrders.map(order => order.station).filter(Boolean)])];
  const terms = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
  const visibleOrders = boardOrders
    .filter(order => !station || order.station === station)
    .filter(order => {
      if (!terms.length) return true;
      const description = [order.kind, order.sample && "sample", order.id, `#${order.id}`,
        order.loc, order.station, order.customerName, ...order.items].filter(Boolean).join(" ").toLowerCase();
      return terms.every(term => description.includes(term));
    })
    .sort((a, b) => sort === "newest" ? b.t - a.t : a.t - b.t);
  const lanes = stages.map(stage => ({
    ...stage,
    cards: visibleOrders.filter(order => order.status === stage.key),
  }));

  useEffect(() => {
    if (!business) return;
    const fresh = orders.filter(order => order.status === "new").map(orderKey);
    if (sound && known.current?.businessId === business.id && fresh.some(key => !known.current.fresh.has(key))) playOrderSound();
    known.current = { businessId: business.id, fresh: new Set(fresh) };
  }, [business, orders, sound]);

  function orderAdded(order) {
    onAdd(order);
    setStation("");
    setActive("new");
    setAdding(false);
    setNotice(`Order #${order.id} added to New.`);
  }

  async function updateOrder(order, patch) {
    if (order.sample) {
      setSamples(current => current.map(item => item.id === order.id ? {
        ...item, status: patch.status ?? item.status, pay: patch.paymentStatus ?? item.pay,
      } : item));
    } else {
      await onPatch(order, patch);
    }
    if (patch.status && patch.status !== "cancelled") setActive(patch.status);
  }

  return (
    <section className="lo" data-theme={dark ? "dark" : "light"} aria-label="Live orders">
      <div className="lo-toolbar">
        <div className="lo-toolbar-group">
          <label>Station
            <select value={station} onChange={event => setStation(event.target.value)}>
              <option value="">All stations</option>
              {stations.map(name => <option key={name}>{name}</option>)}
            </select>
          </label>
          <label>Sort by
            <select value={sort} onChange={event => setSort(event.target.value)}>
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
            </select>
          </label>
        </div>
        <div className="lo-toolbar-group">
          <button type="button" className="lo-button lo-button--quiet" aria-pressed={sound} onClick={() => setSound(!sound)}>
            <Icon name={sound ? "bell" : "bellOff"} size={17} /> Sound {sound ? "on" : "off"}
          </button>
          <button type="button" className="lo-button lo-button--primary lo-add" disabled={!business} onClick={() => setAdding(true)}>
            <span aria-hidden="true">+</span> Add order
          </button>
        </div>
      </div>
      {notice && <p className="lo-notice" role="status">{notice}</p>}
      <div className="lo-status-switch" aria-label="Order status">
        {lanes.map(stage => (
          <button key={stage.key} type="button" className={`lo-status--${stage.key}`}
            aria-pressed={active === stage.key} onClick={() => setActive(stage.key)}>
            {stage.label} <span>{stage.cards.length}</span>
          </button>
        ))}
      </div>
      <div className="lo-board">
        {lanes.map(stage => (
            <section className={`lo-lane lo-status--${stage.key}${active === stage.key ? " lo-lane--active" : ""}`}
              key={stage.key} aria-labelledby={`lo-stage-${stage.key}`}>
              <h2 id={`lo-stage-${stage.key}`}><i aria-hidden="true" />{stage.label}<span>{stage.cards.length}</span></h2>
              {stage.cards.map(order => <OrderCard key={order.sample ? `sample-${order.id}` : orderKey(order)}
                order={order} stage={stage} onPatch={updateOrder} />)}
              {!stage.cards.length && <p className="lo-empty">{business ? `No ${stage.label.toLowerCase()} ${terms.length || station ? "orders match." : "orders."}` : "Waiting for orders…"}</p>}
            </section>
        ))}
      </div>
      {adding && <AddOrder business={business} catalogue={items} onCancel={() => setAdding(false)}
        onSave={orderAdded} onCatalogue={onCatalogue} />}
    </section>
  );
}
