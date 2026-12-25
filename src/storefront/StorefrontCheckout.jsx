import React, { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { api, apiRequest } from "../services/api";
import { cartLines } from "./browse";
import { CartLines, ShopDialog, money } from "./StorefrontShop";

function post(path, body, signal) {
  return apiRequest(path, { method: "POST", body: JSON.stringify(body), signal });
}

export const quoteCart = (page, items, fulfilment, signal) => post(
  "/storefronts/" + encodeURIComponent(page.slug) + "/quote",
  { items: cartLines(items), ...(fulfilment ? { fulfilment } : {}) },
  signal,
);
const keyForOrder = () => [...crypto.getRandomValues(new Uint8Array(32))].map(byte => byte.toString(16).padStart(2, "0")).join("");
const receiptHref = order => "/order-status#" + order.id + "/" + order.trackingToken;
const labels = { new: "Order received", preparing: "Processing", ready: "Ready", done: "Completed", cancelled: "Cancelled" };

export function OrderStatus({ order }) {
  return <>
    <p>Order #{order.id} · {labels[order.status] || order.status}</p>
    <p>{order.pay === "paid" ? "Paid" : "Pay on fulfilment"} · {money.format(order.total)}</p>
    {order.items?.length > 0 && <ul>{order.items.map((item, index) => <li key={index}>{item}</li>)}</ul>}
  </>;
}

export default function StorefrontCheckout({ page, cart, close }) {
  const [step, setStep] = useState("cart");
  const methods = page.fulfilment?.methods || [];
  const [method, setMethod] = useState(methods[0]?.id || "");
  const [quote, setQuote] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [attempt, retry] = useState(0);
  const [order, setOrder] = useState(null);
  const submission = useRef(null);
  const working = useRef(false);

  useEffect(() => {
    if (step !== "checkout") return;
    const controller = new AbortController();
    quoteCart(page, cart.items, method, controller.signal).then(next => {
      if (!controller.signal.aborted) setQuote(next);
    }, err => { if (!controller.signal.aborted) setError(err.message); });
    return () => controller.abort();
  }, [step, page, cart.items, method, attempt]);

  function reviewAgain() {
    setError(""); setQuote(null); retry(value => value + 1);
  }

  async function changeQuantity(key, quantity) {
    if (working.current) return;
    if (quantity <= 0) { cart.removeItem(key); return; }
    if (quantity < cart.items.find(line => line.key === key)?.quantity) { cart.setQuantity(key, quantity); return; }
    working.current = true;
    setBusy(true); setError("");
    try {
      await quoteCart(page, cart.items.map(line => line.key === key ? { ...line, quantity } : line));
      cart.setQuantity(key, quantity);
    } catch (err) { setError(err.message); } finally { working.current = false; setBusy(false); }
  }

  async function place(event) {
    event.preventDefault();
    if (working.current || !quote || quote.fulfilment !== method) return;
    const values = Object.fromEntries(new FormData(event.currentTarget));
    const body = { ...values, fulfilment: method, expectedTotal: quote.total, items: cartLines(cart.items) };
    const fingerprint = JSON.stringify(body);
    if (submission.current?.fingerprint !== fingerprint) submission.current = { fingerprint, key: keyForOrder() };
    working.current = true;
    setBusy(true); setError("");
    try {
      const result = await post("/storefronts/" + encodeURIComponent(page.slug) + "/orders", { ...body, submissionKey: submission.current.key });
      cart.clearCart();
      setOrder(result); setStep("receipt");
    } catch (err) {
      setError(err.message);
      if (err.status === 409) setQuote(null);
    } finally { working.current = false; setBusy(false); }
  }

  const title = { cart: "Your cart", checkout: "Checkout", receipt: "Order received" }[step];
  return <ShopDialog {...{ title, close, busy }}>
    {step === "cart" && <>
      <CartLines cart={cart} setQuantity={changeQuantity} busy={busy} />
      {cart.items.length > 0 && <p>Estimated subtotal <strong>{money.format(cart.total)}</strong></p>}
      {cart.error && <p role="alert">{cart.error} <button type="button" onClick={cart.clearCart}>Clear cart</button></p>}
      {!page.isOpen && <p>This business is currently closed.</p>}
      <div className="os-actions">
        <button type="button" onClick={close} disabled={busy}>Continue shopping</button>
        {methods.length > 0 && <button type="button" disabled={busy || !cart.items.length || !page.isOpen}
          onClick={() => { setError(""); setQuote(null); setStep("checkout"); }}>Review checkout</button>}
      </div>
    </>}
    {step === "checkout" && <>
      <button type="button" disabled={busy} onClick={() => { setError(""); setStep("cart"); }}>Back to cart</button>
      <form className="os-shop-form" onSubmit={place}>
        <label>Name<input name="customerName" autoComplete="name" required maxLength={120} /></label>
        <label>Phone<input type="tel" name="customerPhone" autoComplete="tel" required maxLength={35} /></label>
        <label>Email<input type="email" name="customerEmail" autoComplete="email" required maxLength={254} /></label>
        <label>Fulfilment<select value={method} onChange={event => { setMethod(event.target.value); setQuote(null); setError(""); }} disabled={busy}>
          {methods.map(value => <option key={value.id} value={value.id}>{value.label}</option>)}
        </select></label>
        {method === "delivery" && <label>Delivery address<textarea name="address" autoComplete="street-address" required maxLength={500} /></label>}
        {method === "dine-in" && <label>Table<select name="table" required defaultValue=""><option value="" disabled>Choose your table</option>
          {page.fulfilment.tables.map(value => <option key={value}>{value}</option>)}
        </select></label>}
        <label>Order instructions<textarea name="notes" maxLength={2000} /></label>
        {quote ? <dl className="os-totals"><div><dt>Subtotal</dt><dd>{money.format(quote.subtotal)}</dd></div>
          {quote.fulfilment === "delivery" && <div><dt>Delivery fee</dt><dd>{money.format(quote.fee)}</dd></div>}
          <div><dt>Total due on fulfilment</dt><dd>{money.format(quote.total)}</dd></div>
        </dl> : !error && <p role="status">Checking current prices and availability…</p>}
        {!quote && error && <button type="button" onClick={reviewAgain}>Refresh quote</button>}
        <button type="submit" disabled={busy || !quote}>{busy ? "Placing order…" : "Place order"}</button>
      </form>
    </>}
    {step === "receipt" && <><OrderStatus order={order} /><Link to={receiptHref(order)} onClick={close}>Track this order</Link></>}
    {error && <p role="alert">{error}</p>}
  </ShopDialog>;
}

export function StorefrontOrderStatus() {
  const { hash } = useLocation();
  const match = /^#([1-9]\d{0,9})\/([0-9a-f]{64})$/.exec(hash);
  const id = match?.[1];
  const trackingToken = match?.[2];
  const [result, setResult] = useState(null);
  const [attempt, retry] = useState(0);
  useEffect(() => {
    if (!trackingToken) return;
    let current = true;
    api.record({ id, trackingToken, kind: "order" }).then(order => {
      if (current) setResult({ hash, attempt, order });
    }, error => { if (current) setResult({ hash, attempt, error }); });
    return () => { current = false; };
  }, [hash, id, trackingToken, attempt]);
  const active = result?.hash === hash && result.attempt === attempt ? result : null;
  return <main className="os-public-state">
    <h1>Order status</h1>
    {!trackingToken ? <p>Open the tracking link from your order confirmation.</p> : !active
      ? <p role="status">Checking order status…</p> : active.order ? <OrderStatus order={active.order} /> : <p role="alert">{active.error.message}</p>}
    {active && <button type="button" onClick={() => retry(value => value + 1)}>Refresh status</button>}
    <Link to="/">Ordexra home</Link>
  </main>;
}
