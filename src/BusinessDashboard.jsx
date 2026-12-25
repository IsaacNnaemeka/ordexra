import React, { useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { useLocation, useNavigate, useOutlet } from "react-router-dom";
import { Icon } from "./Icons";
import {
  getBusinessRecord,
  logoutBusiness,
  makeCustomerUrl,
  saveBusiness,
  subscribeToBusiness,
  canMarkPaid,
  orderKey,
  updateOrderStatus,
} from "./customer/customerData";
import LiveOrders from "./LiveOrders.jsx";
import DashboardSearch from "./DashboardSearch.jsx";
import DashboardCatalogue from "./DashboardCatalogue.jsx";
import DashboardTheme from "./DashboardTheme.jsx";
import DashboardSidebar from "./DashboardSidebar.jsx";
import { StorefrontNavLink } from "./StorefrontOverview.jsx";
import { useOrdexraTheme } from "./useOrdexraTheme.js";
import "./BusinessDashboard.css";

const STATIONS = ["Kitchen", "Bar", "Counter", "Table"];
const NAV = [
  ["orders", "Live orders", "orders"],
  ["catalogue", "Catalogue", "catalogue"],
  ["qr", "QR codes", "qr"],
  ["payments", "Payments", "payments"],
  ["reports", "Reports", "reports"],
  ["team", "Team", "team"],
  ["settings", "Settings", "settings"],
];
const naira = (amount) => `\u20A6${amount.toLocaleString("en-NG")}`;
const seedStaff = [
  { id: 1, name: "Amaka Obi", role: "Owner", station: "All" },
  { id: 2, name: "Tunde Bello", role: "Manager", station: "All" },
  { id: 3, name: "Ife Daniels", role: "Staff", station: "Kitchen" },
];

function Toggle({ on, onChange, label, disabled }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      className={`bd-toggle${on ? " is-on" : ""}`}
      disabled={disabled} onClick={() => onChange(!on)}
    >
      <i />
    </button>
  );
}

function QRCodes({ codes, setCodes, businessSlug }) {
  const [label, setLabel] = useState("");
  const addCode = () => {
    if (label.trim()) {
      setCodes((current) => [
        ...current,
        { id: Date.now(), label: label.trim() },
      ]);
      setLabel("");
    }
  };
  return (
    <>
      <div className="bd-toolbar">
        <div className="bd-toolbar-row">
          <input
            value={label}
            onChange={(event) => setLabel(event.target.value)}
            onKeyDown={(event) => event.key === "Enter" && addCode()}
            placeholder="Label, for example Table 6 or Room 2"
          />
          <button type="button" className="bd-button" onClick={addCode}>
            Create code
          </button>
        </div>
        <button
          type="button"
          className="bd-ghost"
          onClick={() => window.print()}
        >
          Print QR codes
        </button>
      </div>
      <div className="bd-qr-grid">
        {codes.map((code) => (
          <figure key={code.id}>
            <QRCodeSVG
              value={makeCustomerUrl(businessSlug, code.label)}
              size={140}
            />
            <figcaption>{code.label}</figcaption>
            <div className="bd-order-actions">
              <button type="button" className="bd-ghost" onClick={(event) => downloadQr(event.currentTarget.closest("figure"), code.label)}>Download PNG</button>
              <a className="bd-button" href={makeCustomerUrl(businessSlug, code.label)} target="_blank" rel="noreferrer">Simulate scan</a>
            </div>
            <button
              type="button"
              className="bd-remove"
              onClick={() =>
                setCodes((current) =>
                  current.filter((item) => item.id !== code.id),
                )
              }
              aria-label={`Remove ${code.label}`}
            >
              Remove
            </button>
          </figure>
        ))}
      </div>
    </>
  );
}

function downloadQr(figure, label) {
  const svg = figure?.querySelector("svg"); if (!svg) return;
  const source = new XMLSerializer().serializeToString(svg); const image = new Image();
  image.onload = () => { const canvas=document.createElement("canvas"); canvas.width=600;canvas.height=600;const context=canvas.getContext("2d");context.fillStyle="#fff";context.fillRect(0,0,600,600);context.drawImage(image,30,30,540,540);const link=document.createElement("a");link.download=`${label.toLowerCase().replace(/[^a-z0-9]+/g,"-")}-qr.png`;link.href=canvas.toDataURL("image/png");link.click(); };
  image.src=`data:image/svg+xml;charset=utf-8,${encodeURIComponent(source)}`;
}

function Payments({ orders, onPatchOrder }) {
  const [providers, setProviders] = useState({
    Paystack: true,
    Monnify: false,
  });
  return (
    <>
      <div className="bd-cards-two">
        {Object.keys(providers).map((provider) => (
          <div key={provider} className="bd-card">
            <b>{provider}</b>
            <small>
              {providers[provider]
                ? "Sample connected state. Configure this with your payment provider."
                : "Not connected in this demo."}
            </small>
            <button
              type="button"
              className={providers[provider] ? "bd-ghost" : "bd-button"}
              onClick={() =>
                setProviders((current) => ({
                  ...current,
                  [provider]: !current[provider],
                }))
              }
            >
              {providers[provider] ? "Disconnect" : `Connect ${provider}`}
            </button>
          </div>
        ))}
      </div>
      <h3 className="bd-section-title">Transactions</h3>
      <div className="bd-list">
        {orders.map((order) => (
          <div key={orderKey(order)} className="bd-item">
            <div className="bd-grow">
              <b>
                #{order.id} &middot; {order.loc}
              </b>
              <small>{order.method}</small>
            </div>
            <b>{naira(order.total)}</b>
            {order.pay === "paid" ? (
              <span className="bd-pill paid">Paid</span>
            ) : canMarkPaid(order) ? (
              <button
                type="button"
                className="bd-button"
                onClick={() => onPatchOrder(order, { paymentStatus: "paid" })}
              >
                Mark paid
              </button>
            ) : <span className={`bd-pill ${order.pay}`}>{order.pay}</span>}
          </div>
        ))}
      </div>
    </>
  );
}

function Reports({ orders }) {
  const sales = orders
    .filter((order) => order.pay === "paid")
    .reduce((sum, order) => sum + order.total, 0);
  const topItems = [
    ["Jollof rice", 18],
    ["Chapman", 14],
    ["Suya", 11],
    ["Puff puff", 9],
  ];
  const hours = [
    ["10", 3],
    ["11", 6],
    ["12", 14],
    ["13", 12],
    ["14", 7],
    ["15", 4],
    ["16", 5],
    ["17", 9],
    ["18", 13],
    ["19", 10],
  ];
  return (
    <>
      <div className="bd-cards-three">
        <div className="bd-card">
          <small>Today&rsquo;s sales</small>
          <strong>{naira(sales)}</strong>
        </div>
        <div className="bd-card">
          <small>Orders</small>
          <strong>{orders.length}</strong>
        </div>
        <div className="bd-card">
          <small>Average order</small>
          <strong>
            {naira(
              Math.round(
                orders.reduce((sum, order) => sum + order.total, 0) /
                  Math.max(orders.length, 1),
              ),
            )}
          </strong>
        </div>
      </div>
      <div className="bd-cards-two">
        <div className="bd-card">
          <h3 className="bd-section-title">Top items</h3>
          {topItems.map(([name, count]) => (
            <div key={name} className="bd-horizontal-bar">
              <span>{name}</span>
              <i style={{ width: `${count * 5}%` }} />
              <em>{count}</em>
            </div>
          ))}
        </div>
        <div className="bd-card">
          <h3 className="bd-section-title">Busy hours</h3>
          <div className="bd-vertical-bars">
            {hours.map(([hour, count]) => (
              <div key={hour}>
                <i style={{ height: count * 8 }} />
                <small>{hour}h</small>
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}

function Team({ staff, setStaff }) {
  const [name, setName] = useState("");
  const addStaff = () => {
    if (name.trim()) {
      setStaff((current) => [
        ...current,
        {
          id: Date.now(),
          name: name.trim(),
          role: "Staff",
          station: "Kitchen",
        },
      ]);
      setName("");
    }
  };
  return (
    <>
      <div className="bd-toolbar">
        <div className="bd-toolbar-row">
          <input
            value={name}
            onChange={(event) => setName(event.target.value)}
            onKeyDown={(event) => event.key === "Enter" && addStaff()}
            placeholder="Name of new team member"
          />
          <button type="button" className="bd-button" onClick={addStaff}>
            Add member
          </button>
        </div>
      </div>
      <div className="bd-list">
        {staff.map((member) => (
          <div key={member.id} className="bd-item">
            <div className="bd-product-icon">{member.name[0]}</div>
            <div className="bd-grow">
              <b>{member.name}</b>
              <small>
                Access:{" "}
                {member.station === "All" ? "All stations" : member.station}
              </small>
            </div>
            <label className="bd-select-label">
              Role
              <select
                value={member.role}
                onChange={(event) =>
                  setStaff((current) =>
                    current.map((item) =>
                      item.id === member.id
                        ? { ...item, role: event.target.value }
                        : item,
                    ),
                  )
                }
              >
                {["Owner", "Manager", "Staff"].map((role) => (
                  <option key={role}>{role}</option>
                ))}
              </select>
            </label>
            <label className="bd-select-label">
              Station
              <select
                value={member.station}
                onChange={(event) =>
                  setStaff((current) =>
                    current.map((item) =>
                      item.id === member.id
                        ? { ...item, station: event.target.value }
                        : item,
                    ),
                  )
                }
              >
                {["All", ...STATIONS].map((station) => (
                  <option key={station}>{station}</option>
                ))}
              </select>
            </label>
          </div>
        ))}
      </div>
    </>
  );
}

function Settings({ name, setName, accent, setAccent }) {
  const [pickup, setPickup] = useState(true);
  const [delivery, setDelivery] = useState(false);
  return (
    <div className="bd-cards-two">
      <div className="bd-card bd-form">
        <h3 className="bd-section-title">Business profile</h3>
        <label>
          Business name
          <input
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
        </label>
        <label>
          Opens
          <input type="time" defaultValue="09:00" />
        </label>
        <label>
          Closes
          <input type="time" defaultValue="21:00" />
        </label>
        <label>
          Logo
          <input type="file" accept="image/*" />
        </label>
        <label>
          Customer page color
          <input
            type="color"
            value={accent}
            onChange={(event) => setAccent(event.target.value)}
          />
        </label>
        <label className="bd-switch-row">
          Pickup
          <Toggle on={pickup} onChange={setPickup} label="Pickup" />
        </label>
        <label className="bd-switch-row">
          Delivery
          <Toggle on={delivery} onChange={setDelivery} label="Delivery" />
        </label>
        <button
          type="button"
          className="bd-button"
          onClick={() => window.alert("Settings are a local demo right now.")}
        >
          Save changes
        </button>
      </div>
      <div className="bd-card">
        <h3 className="bd-section-title">Customer page preview</h3>
        <div className="bd-preview" style={{ background: accent }}>
          <b>{name}</b>
          <span>Scan, order, pay.</span>
          <button type="button">View page</button>
        </div>
      </div>
    </div>
  );
}

export default function BusinessDashboard() {
  const [dark, toggleTheme] = useOrdexraTheme();
  const { search } = useLocation();
  const navigate = useNavigate();
  const businessSlug =
    new URLSearchParams(search).get("business") ||
    "mama-put-kitchen";
  const [business, setBusiness] = useState(null);
  const [section, setPage] = useState("orders");
  const [more, setMore] = useState(false);
  const [isOpen, setIsOpen] = useState(business?.isOpen ?? true);
  const isDemo = businessSlug === "mama-put-kitchen";
  const [name, setName] = useState(isDemo ? "Mama Put Kitchen" : "");
  const [accent, setAccent] = useState(business?.accent ?? "#e8532b");
  const [orders, setOrders] = useState([]);
  const [orderQuery, setOrderQuery] = useState("");
  const [catalogueQuery, setCatalogueQuery] = useState("");
  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [staff, setStaff] = useState(isDemo ? seedStaff : []);
  const [codes, setCodes] = useState([]);
  const [dataError, setDataError] = useState("");
  const [loadAttempt, setLoadAttempt] = useState(0);
  const storefront = useOutlet({
    business: business?.slug === businessSlug ? business : null, items, orders, error: dataError,
    retry: () => { setDataError(""); setLoadAttempt(value => value + 1); },
  });
  const page = storefront ? "storefront" : section;
  useEffect(() => {
    let active = true;
    getBusinessRecord(businessSlug).then((latest) => {
      if (!active) return;
      setBusiness(latest); setName(latest.name); setAccent(latest.accent); setIsOpen(latest.isOpen);
      setOrders(latest.orders); setItems(latest.catalogue); setCodes(latest.codes); setDataError("");
      setCategories(latest.categories ?? []);
    }).catch((error) => {
      if (!active) return;
      if (error.status === 401) window.location.replace("/login");
      else setDataError(error.message);
    });
    return () => { active = false; };
  }, [businessSlug, loadAttempt]);
  useEffect(() => {
    if (!business) return undefined;
    return subscribeToBusiness(business.id, async () => {
      try {
        const latest = await getBusinessRecord(businessSlug);
        if (!latest) return;
        setName(latest.name);
        setAccent(latest.accent);
        setIsOpen(latest.isOpen);
        setOrders(latest.orders);
        setItems(latest.catalogue);
        setCategories(latest.categories ?? []);
        setCodes(latest.codes);
        setDataError("");
      } catch (error) {
        setDataError(error.message);
      }
    });
  }, [business, businessSlug]);
  const patchOrder = async (order, patch) => {
    const saved = await updateOrderStatus(order, patch);
    setOrders(current => current.map(item => orderKey(item) === orderKey(saved) ? saved : item));
  };
  const addOrder = (order) => {
    setOrderQuery("");
    setOrders(current => [order, ...current.filter(item => orderKey(item) !== orderKey(order))]);
  };
  const selectedNav = NAV.find((entry) => entry[0] === page);
  const title = storefront ? "Storefront" : selectedNav?.[1] ?? "Live orders";
  const newCount = orders.filter((order) => order.status === "new").length;
  const go = (id) => {
    setPage(id);
    setMore(false);
    if (storefront) navigate({ pathname: ".", search });
  };
  const logOut = () => {
    logoutBusiness().catch((error) => setDataError(error.message));
  };

  return (
    <div className="bd" data-theme={dark ? "dark" : "light"}>
      <DashboardSidebar dark={dark} toggleTheme={toggleTheme} logOut={logOut}
        help={<><span>Need a hand?</span><b>Visit the help centre</b></>}>
        {NAV.map(([id, label, icon]) => (
          <button
            type="button"
            key={id}
            className={`bd-nav-item${page === id ? " is-on" : ""}`}
            onClick={() => go(id)}
            aria-label={id === "orders" && newCount > 0 ? `${label}, ${newCount} new` : label}
            aria-current={page === id ? "page" : undefined}
            title={label}
          >
            <span>
              <Icon name={icon} />
            </span>
            <span className="bd-nav-text">{label}</span>
            {id === "orders" && newCount > 0 && <em>{newCount}</em>}
          </button>
        ))}
        <StorefrontNavLink search={search} sidebar />
      </DashboardSidebar>
      <div className="bd-main">
        <header className="bd-topbar">
          <h1 className="bd-page-title">{title}</h1>
          {page === "orders" && <DashboardSearch label="Search orders and requests" placeholder="Search orders…"
            value={orderQuery} onChange={setOrderQuery} />}
          {page === "catalogue" && <DashboardSearch label="Search catalogue items" placeholder="Search items…"
            value={catalogueQuery} onChange={setCatalogueQuery} />}
          <div className="bd-top-actions">
            <button
              type="button"
              className="bd-icon-button"
              aria-label="Notifications"
            >
              <Icon name="bell" size={18} />
            </button>
            <label className="bd-open-status">
              <span>{isOpen ? "Open" : "Closed"}</span>
              <Toggle
                on={isOpen}
                onChange={(value) => { setIsOpen(value); if (business) saveBusiness(businessSlug,{id:business.id,isOpen:value}).catch((error)=>setDataError(error.message)); }}
                label="Accepting orders"
              />
            </label>
            <span className="bd-avatar" aria-hidden="true">
              MP
            </span>
          </div>
        </header>
        <main className="bd-page">
          {!storefront && dataError && (
            <p className="bd-note" role="alert">
              {dataError}
            </p>
          )}
          {storefront}
          {page === "orders" && (
            <LiveOrders dark={dark} business={business} orders={orders} items={items} onPatch={patchOrder} onAdd={addOrder}
              query={orderQuery} onCatalogue={() => go("catalogue")} />
          )}
          {page === "catalogue" && <DashboardCatalogue businessId={business?.id} items={items}
            setItems={setItems} categories={categories} setCategories={setCategories} query={catalogueQuery} Toggle={Toggle} />}
          {page === "qr" && (
            <QRCodes
              codes={codes}
              setCodes={setCodes}
              businessSlug={businessSlug}
            />
          )}
          {page === "payments" && (
            <Payments orders={orders} onPatchOrder={(order, patch) => patchOrder(order, patch).catch(error => setDataError(error.message))} />
          )}
          {page === "reports" && <Reports orders={orders} />}
          {page === "team" && <Team staff={staff} setStaff={setStaff} />}
          {page === "settings" && (
            <Settings
              name={name}
              setName={setName}
              accent={accent}
              setAccent={setAccent}
            />
          )}
        </main>
      </div>
      {more && (
        <div className="bd-more-sheet">
          {NAV.slice(4).map(([id, label, icon]) => (
            <button type="button" key={id} onClick={() => go(id)}>
              <span>
                <Icon name={icon} />
              </span>
              {label}
            </button>
          ))}
          <StorefrontNavLink search={search} onClick={() => setMore(false)} />
          <DashboardTheme dark={dark} onToggle={toggleTheme} />
          <button type="button" className="bd-logout" onClick={logOut}>
            <span>
              <Icon name="logout" />
            </span>
            Log out
          </button>
        </div>
      )}
      <nav className="bd-mobile-tabs" aria-label="Dashboard sections">
        {NAV.slice(0, 4).map(([id, label, icon]) => (
          <button
            type="button"
            key={id}
            className={page === id ? "is-on" : ""}
            onClick={() => go(id)}
          >
            <span>
              <Icon name={icon} />
              {id === "orders" && newCount > 0 && <em>{newCount}</em>}
            </span>
            {label.replace("Live orders", "Orders")}
          </button>
        ))}
        <button
          type="button"
          className={
            storefront || NAV.slice(4).some((entry) => entry[0] === page) ? "is-on" : ""
          }
          onClick={() => setMore((value) => !value)}
        >
          <span>
            <Icon name="more" />
          </span>
          More
        </button>
      </nav>
    </div>
  );
}
