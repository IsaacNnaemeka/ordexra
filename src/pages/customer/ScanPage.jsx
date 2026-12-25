import React, { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import HotelExperience from "../../components/customer/HotelExperience";
import RetailExperience from "../../components/customer/RetailExperience";
import RestaurantExperience from "../../components/customer/RestaurantExperience";
import ServiceExperience from "../../components/customer/ServiceExperience";
import CustomerCheckout from "../../components/customer/CustomerCheckout";
import CustomerHistory from "../../components/customer/CustomerHistory";
import Shell from "../../components/customer/Shell";
import {
  createOrder,
  createRequest,
  getBusiness,
  getCatalogue,
  getOrderStatus,
  subscribeToCatalogue,
  subscribeToRecord,
} from "../../customer/customerData";
import useCustomerCart from "../../customer/useCustomerCart";
import { readCustomerHistory, saveCustomerRecord, updateCustomerRecord } from "../../customer/customerHistory";
import "../../customer/customer.css";

const money = (amount) => `₦${Number(amount || 0).toLocaleString("en-NG")}`;

function readQrLocation() {
  const params = new URLSearchParams(window.location.search);
  for (const type of ["table", "room", "counter"]) {
    const value = params.get(type)?.trim();
    if (!value) continue;
    const label =
      type === "table"
        ? `Table ${value}`
        : type === "room"
          ? `Room ${value}`
          : /^\d+$/.test(value)
            ? `Counter ${value}`
            : value;
    return { type, value, label };
  }
  return null;
}

function LoadingPage() {
  return (
    <main className="cs-page cs-loading" aria-label="Loading business page" aria-busy="true">
      <div className="cs-skeleton cs-skeleton--header" />
      <div className="cs-skeleton cs-skeleton--title" />
      <div className="cs-skeleton cs-skeleton--tabs" />
      {[0, 1, 2].map((item) => <div className="cs-skeleton cs-skeleton--item" key={item} />)}
    </main>
  );
}

function PageMessage({ title, children, onRetry }) {
  return (
    <main className="cs-page cs-state-page">
      <div className="cs-state-card">
        <h1>{title}</h1>
        <p>{children}</p>
        {onRetry && <button type="button" className="cs-primary" onClick={onRetry}>Try again</button>}
        <a href="/">Go to Ordexra</a>
      </div>
    </main>
  );
}

function OrderResult({ order, onTrack, onContinue }) {
  return (
    <section className="cs-result" aria-live="polite">
      <span className="cs-result__check" aria-hidden="true">✓</span>
      <p className="cs-eyebrow">{order.kind === "request" ? "Request received" : "Order received"}</p>
      <h1>Thank you</h1>
      <p>
        {order.kind === "request"
          ? "The business has received your request."
          : "The business has received your order."}
      </p>
      <div className="cs-result__summary">
        <span>Reference</span><strong>#{order.id}</strong>
        <span>{order.loc}</span><strong>{money(order.total)}</strong>
      </div>
      <button type="button" className="cs-primary" onClick={onTrack}>Track {order.kind === "request" ? "request" : "order"}</button>
      <button type="button" className="cs-secondary cs-secondary--wide" onClick={onContinue}>Back to business page</button>
    </section>
  );
}

function OrderStatus({ order, onBack }) {
  const statusSteps = [
    ["new", "Received"],
    ["preparing", "Preparing"],
    ["ready", "Ready / delivered"],
    ["done", "Complete"],
  ];
  const statusIndex = statusSteps.findIndex(([status]) => status === order.status);
  return (
    <section className="cs-status" aria-live="polite">
      <button type="button" className="cs-back-button" onClick={onBack}>← Back</button>
      <p className="cs-eyebrow">{order.kind === "request" ? "Request status" : "Order status"}</p>
      <h1>#{order.id}</h1>
      <p className="cs-status__location">{order.loc}</p>
      <ol className="cs-status-steps">
        {statusSteps.map(([status, label], index) => (
          <li className={index <= statusIndex ? "is-done" : ""} key={status}>
            <span className="cs-status-steps__dot">{index < statusIndex ? "✓" : index + 1}</span>
            <span>{label}</span>
          </li>
        ))}
      </ol>
      {order.details && <p className="cs-status__details">{order.details}</p>}
      <button type="button" className="cs-secondary cs-secondary--wide" onClick={onBack}>Back to business page</button>
    </section>
  );
}

function ScanPageContent({ businessSlug }) {
  const [qrLocation] = useState(readQrLocation);
  const [loadState, setLoadState] = useState("loading");
  const [business, setBusiness] = useState(null);
  const [catalogue, setCatalogue] = useState([]);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [processing, setProcessing] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [activeOrder, setActiveOrder] = useState(null);
  const [showStatus, setShowStatus] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [history, setHistory] = useState(() => readCustomerHistory(businessSlug));
  const cart = useCustomerCart(businessSlug);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const [loadedBusiness, loadedCatalogue] = await Promise.all([
          getBusiness(businessSlug),
          getCatalogue(businessSlug),
        ]);
        if (!active) return;
        if (!loadedBusiness) {
          setBusiness(null);
          setLoadState("not-found");
          return;
        }
        setBusiness(loadedBusiness);
        setCatalogue(loadedCatalogue);
        setLoadError("");
        setLoadState("ready");
      } catch (error) {
        if (!active) return;
        setLoadError(error.message);
        setLoadState("error");
      }
    };
    void load();
    const unsubscribe = subscribeToCatalogue(businessSlug, () => void load());
    return () => {
      active = false;
      unsubscribe();
    };
  }, [businessSlug]);

  useEffect(() => {
    if (!activeOrder?.trackingToken) return undefined;
    let active = true;
    const refreshStatus = async () => {
      try {
        const current = await getOrderStatus(activeOrder);
        if (active && current) {
          const updated = { ...activeOrder, ...current };
          setActiveOrder(updated);
          setHistory(updateCustomerRecord(businessSlug, updated));
        }
      } catch (error) {
        if (active) setActionError(error.message);
      }
    };
    const unsubscribe = subscribeToRecord(activeOrder, refreshStatus);
    void refreshStatus();
    const timer = window.setInterval(refreshStatus, 3000);
    return () => {
      active = false;
      unsubscribe();
      window.clearInterval(timer);
    };
  }, [businessSlug, activeOrder?.trackingToken]);

  useEffect(() => {
    if (!showHistory) return undefined;
    let active = true;
    const refreshHistory = async () => {
      const pending = readCustomerHistory(businessSlug).filter(
        (record) => record.trackingToken && !["done", "cancelled"].includes(record.status),
      );
      const refreshed = await Promise.all(
        pending.map(async (record) => {
          try {
            return { ...record, ...await getOrderStatus(record) };
          } catch {
            return record;
          }
        }),
      );
      if (!active) return;
      let next = readCustomerHistory(businessSlug);
      refreshed.forEach((record) => { next = updateCustomerRecord(businessSlug, record); });
      setHistory(next);
    };
    void refreshHistory();
    const timer = window.setInterval(refreshHistory, 3000);
    return () => { active = false; window.clearInterval(timer); };
  }, [businessSlug, showHistory]);

  const submitRecord = async (creator, input, clearCart = true) => {
    if (processing) return false;
    setProcessing(true);
    setActionError("");
    try {
      const record = await creator(businessSlug, {
        ...input,
        locationLabel:
          input.locationLabel ||
          qrLocation?.label ||
          (business.type === "hotel"
            ? "Guest services"
            : business.type === "retail"
              ? "Online"
              : business.type === "service"
                ? "Front desk"
                : "Counter"),
      });
      const savedRecord = { ...record, details:input.details || record.details, customer:input.customer || null };
      setActiveOrder(savedRecord);
      setHistory(saveCustomerRecord(businessSlug,savedRecord));
      setShowStatus(false);
      setCheckoutOpen(false);
      if (clearCart) cart.clearCart();
      return true;
    } catch (error) {
      setActionError(error.message);
      return false;
    } finally {
      setProcessing(false);
    }
  };

  const submitCartOrder = (orderDetails = {}) =>
    submitRecord(
      createOrder,
      {
        items: cart.items,
        total: cart.total,
        station: business.type === "retail" ? "Packing" : business.type === "hotel" ? "Kitchen" : "Counter",
        ...orderDetails,
      },
    );

  const submitRequest = (request) =>
    submitRecord(createRequest, request, business.type === "service");

  if (loadState === "loading") return <LoadingPage />;
  if (loadState === "not-found") {
    return <PageMessage title="Business not found">This QR code may be out of date. Check with the business for a current code.</PageMessage>;
  }
  if (loadState === "error") {
    return (
      <PageMessage
        title="This page couldn’t load"
        onRetry={() => window.location.reload()}
      >
        {loadError}<br />Please try again.
      </PageMessage>
    );
  }

  const isRetailFlow = business.type === "retail" || business.type === "service";
  const actionLabel =
    business.type === "hotel"
      ? "Send room order"
      : isRetailFlow
        ? "Continue to checkout"
        : "Place order";
  const onCartAction = () => setCheckoutOpen(true);
  let experience;
  switch (business.type) {
    case "restaurant":
    case "cafe":
    case "bar":
      experience = (
        <RestaurantExperience
          business={business}
          catalogue={catalogue}
          cart={cart}
          onRequest={(title, station) =>
            void submitRequest({ title, station })
          }
        />
      );
      break;
    case "hotel":
      experience = (
        <HotelExperience
          business={business}
          catalogue={catalogue}
          cart={cart}
          onRequest={submitRequest}
        />
      );
      break;
    case "retail":
      experience = (
        <RetailExperience
          business={business}
          catalogue={catalogue}
          cart={cart}
          checkout={checkoutOpen}
          setCheckout={setCheckoutOpen}
          onPlaceOrder={submitCartOrder}
        />
      );
      break;
    case "service":
      experience = (
        <ServiceExperience
          business={business}
          catalogue={catalogue}
          cart={cart}
          checkout={checkoutOpen}
          setCheckout={setCheckoutOpen}
          onRequest={submitRequest}
          onPlaceOrder={submitCartOrder}
        />
      );
      break;
    default:
      experience = <p className="cs-empty">This business page is not configured yet.</p>;
  }

  return (
    <Shell
      business={business}
      locationLabel={qrLocation?.label}
      cart={cart}
      isOpen={business.isOpen}
      processing={processing}
      actionLabel={actionLabel}
      onCartAction={onCartAction}
      onHistory={() => { setShowHistory(true); setActiveOrder(null); setCheckoutOpen(false); }}
      pendingCount={history.filter((record)=>!["done","cancelled"].includes(record.status)).length}
    >
      {actionError && <p className="cs-action-error" role="alert">{actionError}</p>}
      {showHistory ? (
        <CustomerHistory history={history} onBack={()=>setShowHistory(false)} onOpen={(record)=>{setActiveOrder(record);setShowStatus(true);setShowHistory(false);}} />
      ) : checkoutOpen && ["restaurant","hotel"].includes(business.type) ? (
        <CustomerCheckout business={business} cart={cart} locationLabel={qrLocation?.label} onBack={()=>setCheckoutOpen(false)} onSubmit={submitCartOrder} />
      ) : activeOrder ? (
        showStatus ? (
          <OrderStatus order={activeOrder} onBack={() => setShowStatus(false)} />
        ) : (
          <OrderResult
            order={activeOrder}
            onTrack={() => setShowStatus(true)}
            onContinue={() => setActiveOrder(null)}
          />
        )
      ) : business.type === "retail" ? (
        <RetailExperience
          business={business}
          catalogue={catalogue}
          cart={cart}
          checkout={checkoutOpen}
          setCheckout={setCheckoutOpen}
          onPlaceOrder={submitCartOrder}
        />
      ) : experience}
    </Shell>
  );
}

export default function ScanPage() {
  const { businessSlug } = useParams();
  return <ScanPageContent key={businessSlug} businessSlug={businessSlug} />;
}
