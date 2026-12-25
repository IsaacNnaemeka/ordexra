import React,{useEffect,useState} from "react";
import {QRCodeSVG} from "qrcode.react";
import { useLocation, useNavigate, useOutlet } from "react-router-dom";
import {Icon} from "./Icons";
import {
  getBusinessRecord,
  logoutBusiness,
  makeCustomerUrl,
  saveBusiness,
  subscribeToBusiness,
  updateOrderStatus,
  orderKey,
  canMarkPaid,
} from "./customer/customerData";
import { QR_DASHBOARD_DATA as DATA } from "./customer/demoData";
import LiveOrders from "./LiveOrders.jsx";
import DashboardSearch from "./DashboardSearch.jsx";
import DashboardCatalogue from "./DashboardCatalogue.jsx";
import DashboardTheme from "./DashboardTheme.jsx";
import DashboardSidebar from "./DashboardSidebar.jsx";
import { StorefrontNavLink } from "./StorefrontOverview.jsx";
import { useOrdexraTheme } from "./useOrdexraTheme.js";
import "./BusinessDashboard.css";

const money=n=>`₦${n.toLocaleString("en-NG")}`;
function Toggle({ on, onChange, label, disabled }){return <button type="button" role="switch" aria-checked={on} aria-label={label} className={`bd-toggle${on?" is-on":""}`} disabled={disabled} onClick={() => onChange(!on)}><i/></button>}
function Explainer({children}){return <div className="bd-qr-explainer"><Icon name="qr" size={28}/><div>{children}</div></div>}
function Codes({ codes, setCodes, type, slug }) {
  const [label, setLabel] = useState("");
  const add = () => {
    if (label.trim()) {
      setCodes((current) => [...current, label.trim()]);
      setLabel("");
    }
  };
  return (
    <>
      <Explainer>
        <b>{type === "hotel" ? "A QR code for every room and guest area" : "QR codes for stores, shelves and campaigns"}</b>
        <span>{type === "hotel" ? "Guests scan to order food, request services, pay and track progress." : "Customers scan to browse products, order, pay and track fulfilment."}</span>
      </Explainer>
      <div className="bd-toolbar">
        <div className="bd-toolbar-row">
          <input
            value={label}
            onChange={(event) => setLabel(event.target.value)}
            placeholder={type === "hotel" ? "Room or area" : "Store, shelf or campaign"}
          />
          <button type="button" className="bd-button" onClick={add}>Create code</button>
        </div>
        <button type="button" className="bd-ghost" onClick={() => print()}>Print QR codes</button>
      </div>
      <div className="bd-qr-grid">
        {codes.map((code) => (
          <figure key={code}>
            <QRCodeSVG value={makeCustomerUrl(slug, code, type)} size={140} />
            <figcaption>{code}</figcaption>
            <small>Scan to {type === "hotel" ? "request or order" : "browse and order"}</small>
            <div className="bd-order-actions"><button type="button" className="bd-ghost" onClick={(event)=>downloadQr(event.currentTarget.closest("figure"),code)}>Download PNG</button><a className="bd-button" href={makeCustomerUrl(slug,code,type)} target="_blank" rel="noreferrer">Simulate scan</a></div>
            <button type="button" className="bd-remove" onClick={() => setCodes((current) => current.filter((item) => item !== code))}>Remove</button>
          </figure>
        ))}
      </div>
    </>
  );
}
function downloadQr(figure,label){const svg=figure?.querySelector("svg");if(!svg)return;const source=new XMLSerializer().serializeToString(svg),image=new Image();image.onload=()=>{const canvas=document.createElement("canvas");canvas.width=600;canvas.height=600;const context=canvas.getContext("2d");context.fillStyle="#fff";context.fillRect(0,0,600,600);context.drawImage(image,30,30,540,540);const link=document.createElement("a");link.download=`${label.toLowerCase().replace(/[^a-z0-9]+/g,"-")}-qr.png`;link.href=canvas.toDataURL("image/png");link.click();};image.src=`data:image/svg+xml;charset=utf-8,${encodeURIComponent(source)}`;}
function Rooms({ slug }) {
  return (
    <div className="bd-type-grid">
      {[["101", "Occupied"], ["102", "Vacant"], ["204", "Cleaning"], ["305", "Occupied"], ["306", "Maintenance"], ["401", "Vacant"]].map(([room, status]) => (
        <article className="bd-card" key={room}>
          <small>Room</small>
          <strong>{room}</strong>
          <b>{status}</b>
          <QRCodeSVG value={makeCustomerUrl(slug, `Room ${room}`, "hotel")} size={72} />
        </article>
      ))}
    </div>
  );
}
function Inventory({items}){return <div className="bd-list">{items.map(x=><div className="bd-item" key={x.name}><div className="bd-product-icon"><img src={x.image} alt=""/></div><div className="bd-grow"><b>{x.name}</b><small>{x.cat} · QR catalogue active</small></div><b className={x.stock<5?"bd-stock-low":""}>{x.stock} units</b></div>)}</div>}
function Payments({ orders, onPatchOrder }) {
  return (
    <>
      <div className="bd-cards-two">
        <div className="bd-card"><b>Offline payments</b><small>Record payments received in person.</small></div>
        <div className="bd-card"><b>Online payments</b><small>Provider setup is pending.</small></div>
      </div>
      <div className="bd-list">
        {orders.map(order => (
          <div className="bd-item" key={orderKey(order)}>
            <div className="bd-grow"><b>#{order.id} · {order.loc}</b><small>{order.method}</small></div>
            <b>{money(order.total)}</b>
            {canMarkPaid(order)
              ? <button className="bd-button" onClick={() => onPatchOrder(order, { paymentStatus: "paid" })}>Mark paid</button>
              : <span className={`bd-pill ${order.pay}`}>{order.pay}</span>}
          </div>
        ))}
      </div>
    </>
  );
}
function Reports({orders,type}){const sales=orders.filter(o=>o.pay==="paid").reduce((s,o)=>s+o.total,0);return <><div className="bd-cards-three"><div className="bd-card"><small>QR requests</small><strong>{orders.length}</strong></div><div className="bd-card"><small>QR revenue</small><strong>{money(sales)}</strong></div><div className="bd-card"><small>Top scan source</small><strong>{type==="hotel"?"Room 101":"Website QR"}</strong></div></div><div className="bd-card"><h3>Scan conversion</h3>{[["Scans",82],["Orders",58],["Paid",44]].map(([n,v])=><div className="bd-horizontal-bar" key={n}><span>{n}</span><i style={{width:`${v}%`}}/><em>{v}</em></div>)}</div></>}
function Team({type}){const people=type==="hotel"?[["Amaka Obi","Front desk"],["Tunde Bello","Housekeeping"],["Ife Daniels","Kitchen"]]:[["Amaka Obi","Owner"],["Tunde Bello","Packing"],["Ife Daniels","Shop floor"]];return <div className="bd-list">{people.map(p=><div className="bd-item" key={p[0]}><div className="bd-product-icon">{p[0][0]}</div><div className="bd-grow"><b>{p[0]}</b><small>Receives QR requests for {p[1]}</small></div><span className="bd-pill paid">Active</span></div>)}</div>}
function Settings({ name, setName, type, slug }) {
  return (
    <div className="bd-cards-two">
      <div className="bd-card bd-form">
        <h3>Business profile</h3>
        <label>Business name<input value={name} onChange={(event) => setName(event.target.value)} /></label>
        <label>QR page colour<input type="color" defaultValue={type === "hotel" ? "#2271b1" : "#6a4bc3"} /></label>
        <button className="bd-button" type="button">Save changes</button>
      </div>
      <div className="bd-card">
        <h3>Customer scan journey</h3>
        <p>Scan → browse → order or request → pay → track status.</p>
        <QRCodeSVG value={makeCustomerUrl(slug, type === "hotel" ? "Room 101" : "Main store", type)} size={150} />
      </div>
    </div>
  );
}

export default function QRBusinessDashboard({ type }) {
  const [dark, toggleTheme] = useOrdexraTheme();
  const { search } = useLocation();
  const navigate = useNavigate();
  const cfg = DATA[type];
  const businessSlug = new URLSearchParams(search).get("business");
  const slug = businessSlug || (type === "hotel" ? "azure-palm-hotel" : "mode-and-co");
  const [business, setBusiness] = useState(null);
  const [section, setPage] = useState("orders");
  const [more, setMore] = useState(false);
  const [open, setOpen] = useState(business?.isOpen ?? true);
  const [name, setName] = useState(businessSlug ? "" : cfg.name);
  const [orders, setOrders] = useState([]);
  const [orderQuery, setOrderQuery] = useState("");
  const [catalogueQuery, setCatalogueQuery] = useState("");
  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [codes, setCodes] = useState([]);
  const [dataError, setDataError] = useState("");
  const [loadAttempt, setLoadAttempt] = useState(0);
  const storefront = useOutlet({
    business: business?.slug === slug ? business : null, items, orders, error: dataError,
    retry: () => { setDataError(""); setLoadAttempt(value => value + 1); },
  });
  const page = storefront ? "storefront" : section;
  useEffect(() => {
    let active=true;
    getBusinessRecord(slug).then((latest)=>{if(!active)return; setBusiness(latest);setName(latest.name);setOpen(latest.isOpen);setOrders(latest.orders);setItems(latest.catalogue);setCategories(latest.categories ?? []);setCodes(latest.codes.map(code=>code.label));setDataError("");}).catch((error) => {
      if (!active) return;
      if (error.status === 401) window.location.replace("/login");
      else setDataError(error.message);
    });
    return ()=>{active=false;};
  }, [slug, loadAttempt]);
  useEffect(() => {
    if (!business) return undefined;
    return subscribeToBusiness(business.id, async () => {
      try {
        const latest = await getBusinessRecord(slug);
        if (!latest) return;
        setName(latest.name);
        setOpen(latest.isOpen);
        setOrders(latest.orders);
        setItems(latest.catalogue);
        setCategories(latest.categories ?? []);
        setCodes(
          latest.codes.map((code) =>
            typeof code === "string" ? code : code.label,
          ),
        );
        setDataError("");
      } catch (error) {
        setDataError(error.message);
      }
    });
  }, [business, slug]);
  const patchOrder = async (order, patch) => {
    const saved = await updateOrderStatus(order, patch);
    setOrders(current => current.map(item => orderKey(item) === orderKey(saved) ? saved : item));
  };
  const addOrder = (order) => {
    setOrderQuery("");
    setOrders(current => [order, ...current.filter(item => orderKey(item) !== orderKey(order))]);
  };
  const title = storefront ? "Storefront" : cfg.nav.find(([id]) => id === page)?.[1] ?? "Live requests";
  const newCount = orders.filter((order) => order.status === "new").length;
  const go = (nextPage) => {
    setPage(nextPage);
    setMore(false);
    if (storefront) navigate({ pathname: ".", search });
  };
  const logOut = () => logoutBusiness().catch((error) => setDataError(error.message));

  return (
    <div className="bd" data-theme={dark ? "dark" : "light"}>
      <DashboardSidebar dark={dark} toggleTheme={toggleTheme} logOut={logOut}
        help={<><span>QR-first workspace</span><b>Every scan becomes an actionable request.</b></>}>
        {cfg.nav.map(([id, label, icon]) => (
          <button type="button" key={id} className={`bd-nav-item${page === id ? " is-on" : ""}`} onClick={() => go(id)}
            aria-label={id === "orders" && newCount > 0 ? `${label}, ${newCount} new` : label}
            aria-current={page === id ? "page" : undefined} title={label}>
            <span><Icon name={icon} /></span>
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
            <button className="bd-icon-button"><Icon name="bell" size={18} /></button>
            <label className="bd-open-status">
              <span>{open ? "QR page live" : "QR page paused"}</span>
              <Toggle on={open} onChange={(value)=>{setOpen(value);if(business)saveBusiness(slug,{id:business.id,isOpen:value}).catch((error)=>setDataError(error.message));}} label="QR page status" />
            </label>
            <span className="bd-avatar">{business?.initials ?? (businessSlug ? "" : cfg.initials)}</span>
          </div>
        </header>
        <main className="bd-page">
          {!storefront && dataError && <p className="bd-note" role="alert">{dataError}</p>}
          {!storefront && !open && <p className="bd-note">Your QR customer page is paused.</p>}
          {storefront}
          {page === "orders" && <LiveOrders dark={dark} business={business} orders={orders} items={items} onPatch={patchOrder} onAdd={addOrder}
            query={orderQuery} onCatalogue={() => go("catalogue")} />}
          {page === "catalogue" && <DashboardCatalogue businessId={business?.id} items={items}
            setItems={setItems} categories={categories} setCategories={setCategories} query={catalogueQuery} Toggle={Toggle} type={type} />}
          {page === "qr" && <Codes codes={codes} setCodes={setCodes} type={type} slug={slug} />}
          {page === "rooms" && <Rooms slug={slug} />}
          {page === "inventory" && <Inventory items={items} />}
          {page === "payments" && <Payments orders={orders} onPatchOrder={(order, patch) => patchOrder(order, patch).catch(error => setDataError(error.message))} />}
          {page === "reports" && <Reports orders={orders} type={type} />}
          {page === "team" && <Team type={type} />}
          {page === "settings" && <Settings name={name} setName={setName} type={type} slug={slug} />}
        </main>
      </div>
      {more && (
        <div className="bd-more-sheet">
          {cfg.nav.slice(4).map(([id, label, icon]) => (
            <button key={id} onClick={() => go(id)}>
              <span><Icon name={icon} /></span>{label}
            </button>
          ))}
          <StorefrontNavLink search={search} onClick={() => setMore(false)} />
          <DashboardTheme dark={dark} onToggle={toggleTheme} />
          <button className="bd-logout" onClick={logOut}>
            <span><Icon name="logout" /></span>Log out
          </button>
        </div>
      )}
      <nav className="bd-mobile-tabs" aria-label="Dashboard sections">
        {cfg.nav.slice(0, 4).map(([id, label, icon]) => (
          <button key={id} className={page === id ? "is-on" : ""} onClick={() => go(id)}>
            <span><Icon name={icon} />{id === "orders" && newCount > 0 && <em>{newCount}</em>}</span>
            {label.replace("Live ", "")}
          </button>
        ))}
        <button className={storefront || cfg.nav.slice(4).some(([id]) => id === page) ? "is-on" : ""} onClick={() => setMore((value) => !value)}>
          <span><Icon name="more" /></span>More
        </button>
      </nav>
    </div>
  );
}
