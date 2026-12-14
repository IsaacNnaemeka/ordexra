import BrandLogo from "./BrandLogo.jsx";
import React,{useEffect,useState} from "react";
import {QRCodeSVG} from "qrcode.react";
import {Icon} from "./Icons";
import {
  getBusinessRecord,
  logoutBusiness,
  makeCustomerUrl,
  saveBusiness,
  subscribeToBusiness,
  updateMenuItem,
  updateOrderStatus,
} from "./customer/customerData";
import { QR_DASHBOARD_DATA as DATA } from "./customer/demoData";
import "./BusinessDashboard.css";

const COLS=[["new","New"],["preparing","In progress"],["ready","Ready"],["done","Done"]];
const NEXT={new:"preparing",preparing:"ready",ready:"done"};
const ACTION={new:"Accept",preparing:"Mark ready",ready:"Complete"};
const money=n=>`₦${n.toLocaleString("en-NG")}`;
function Toggle({on,onChange,label}){return <button type="button" role="switch" aria-checked={on} aria-label={label} className={`bd-toggle${on?" is-on":""}`} onClick={()=>onChange(!on)}><i/></button>}
function Board({orders,setOrders,cfg}){const [station,setStation]=useState("All"),[active,setActive]=useState("new");const filtered=orders.filter(o=>station==="All"||o.station===station);const patch=(id,p)=>setOrders(c=>c.map(o=>o.id===id?{...o,...p}:o));return <><div className="bd-toolbar"><div className="bd-chips">{["All",...cfg.stations].map(s=><button key={s} className={`bd-chip${station===s?" is-on":""}`} onClick={()=>setStation(s)}>{s}</button>)}</div><button className="bd-ghost"><Icon name="bell" size={16}/>Sound on</button></div><Explainer><b>Requests arrive from your QR codes</b><span>Each request shows where the customer scanned, so it reaches the right team.</span></Explainer><div className="bd-status-tabs">{COLS.map(([k,l])=><button key={k} className={`bd-status-tab status-${k}${active===k?" is-on":""}`} onClick={()=>setActive(k)}><span>{l}</span><b>{filtered.filter(o=>o.status===k).length}</b></button>)}</div><div className="bd-board">{COLS.map(([k,l])=><section key={k} className={`bd-column status-${k}${active===k?" is-mobile-active":""}`}><h3><span className="bd-status-heading"><i/>{l}</span><span className="bd-count">{filtered.filter(o=>o.status===k).length}</span></h3>{filtered.filter(o=>o.status===k).map(o=><article key={o.id} className={`bd-order${k==="new"?" is-fresh":""}`}><header><b>#{o.id}</b><span className="bd-location"><Icon name="qr" size={14}/>{o.loc}</span></header><ul>{o.items.map(x=><li key={x}>{x}</li>)}</ul><footer><span className={`bd-pill ${o.pay}`}>{o.pay==="paid"?`Paid · ${o.method}`:`Unpaid · ${o.method}`}</span><span>{o.station}</span></footer>{NEXT[k]&&<div className="bd-order-actions"><button className="bd-button" onClick={()=>patch(o.id,{status:NEXT[k]})}>{ACTION[k]}</button>{o.pay==="unpaid"&&<button className="bd-ghost" onClick={()=>patch(o.id,{pay:"paid"})}>Mark paid</button>}</div>}</article>)}</section>)}</div></>}
function Explainer({children}){return <div className="bd-qr-explainer"><Icon name="qr" size={28}/><div>{children}</div></div>}
function Catalogue({items,setItems,type}){const change=(i,p)=>setItems(c=>c.map((x,n)=>n===i?{...x,...p}:x));return <><div className="bd-toolbar"><p className="bd-muted-copy">Customers see these after scanning a QR code.</p><label className="bd-button">Import from photo<input hidden type="file" accept="image/*"/></label></div><div className="bd-list">{items.map((x,i)=><div key={x.name} className={`bd-item${x.sold?" is-sold":""}`}><div className="bd-product-icon">{x.image?<img src={x.image} alt=""/>:<Icon name={type==="hotel"?"bell":"catalogue"}/>}</div><div className="bd-grow"><b>{x.name}</b><small>{x.cat}{x.stock!=null?` · ${x.stock} in stock`:" · Available on guest page"}</small><label className="bd-price-label">Price<input className="bd-price" type="number" value={x.price} onChange={e=>change(i,{price:+e.target.value})}/></label></div><label className="bd-switch-row">{x.sold?"Unavailable":"Available"}<Toggle on={!x.sold} onChange={v=>change(i,{sold:!v})} label={x.name}/></label></div>)}</div></>}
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
function Payments({orders,setOrders}){return <><div className="bd-cards-two"><div className="bd-card"><b>Paystack</b><small>Connected to QR checkout</small><button className="bd-ghost">Manage</button></div><div className="bd-card"><b>Offline payments</b><small>Record cash, POS and room-bill payments.</small><button className="bd-button">Configure</button></div></div><div className="bd-list">{orders.map(o=><div className="bd-item" key={o.id}><div className="bd-grow"><b>#{o.id} · {o.loc}</b><small>{o.method}</small></div><b>{money(o.total)}</b>{o.pay==="paid"?<span className="bd-pill paid">Paid</span>:<button className="bd-button" onClick={()=>setOrders(c=>c.map(x=>x.id===o.id?{...x,pay:"paid"}:x))}>Mark paid</button>}</div>)}</div></>}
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
  const cfg = DATA[type];
  const businessSlug = new URLSearchParams(window.location.search).get("business");
  const slug = businessSlug || (type === "hotel" ? "azure-palm-hotel" : "mode-and-co");
  const [business, setBusiness] = useState(null);
  const [page, setPage] = useState("orders");
  const [more, setMore] = useState(false);
  const [open, setOpen] = useState(business?.isOpen ?? true);
  const [name, setName] = useState(businessSlug ? "" : cfg.name);
  const [orders, setOrders] = useState([]);
  const [items, setItems] = useState([]);
  const [codes, setCodes] = useState([]);
  const [dataError, setDataError] = useState("");
  useEffect(() => {
    let active=true;
    getBusinessRecord(slug).then((latest)=>{if(!active)return; setBusiness(latest);setName(latest.name);setOpen(latest.isOpen);setOrders(latest.orders);setItems(latest.catalogue);setCodes(latest.codes.map(code=>code.label));setDataError("");}).catch((error) => {
      if (!active) return;
      if (error.status === 401) window.location.replace("/login");
      else setDataError(error.message);
    });
    return ()=>{active=false;};
  }, [slug]);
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
  const setServerOrders=(updater)=>setOrders((current)=>{const next=typeof updater==="function"?updater(current):updater;next.forEach((order)=>{const old=current.find(x=>x.id===order.id);if(old&&(old.status!==order.status||old.pay!==order.pay))updateOrderStatus(order,{status:order.status,paymentStatus:order.pay}).catch((error)=>setDataError(error.message));});return next;});
  const setServerItems=(updater)=>setItems((current)=>{const next=typeof updater==="function"?updater(current):updater;next.forEach((item)=>{const old=current.find(x=>x.id===item.id);if(old&&JSON.stringify(old)!==JSON.stringify(item))updateMenuItem(item.id,item).catch((error)=>setDataError(error.message));});return next;});
  const title = cfg.nav.find(([id]) => id === page)?.[1] ?? "Live requests";
  const newCount = orders.filter((order) => order.status === "new").length;
  const go = (nextPage) => {
    setPage(nextPage);
    setMore(false);
  };
  const logOut = () => logoutBusiness().catch((error) => setDataError(error.message));

  return (
    <div className="bd">
      <aside className="bd-sidebar">
        <a className="bd-logo" href="/"><BrandLogo dark /></a>
        {cfg.nav.map(([id, label, icon]) => (
          <button key={id} className={`bd-nav-item${page === id ? " is-on" : ""}`} onClick={() => go(id)}>
            <span><Icon name={icon} /></span>
            {label}
            {id === "orders" && newCount > 0 && <em>{newCount}</em>}
          </button>
        ))}
        <button className="bd-nav-item bd-logout" onClick={logOut}>
          <span><Icon name="logout" /></span>Log out
        </button>
        <div className="bd-sidebar-help">
          <span>QR-first workspace</span>
          <b>Every scan becomes an actionable request.</b>
          <a href="mailto:hello@chopfast.co">Get support</a>
        </div>
      </aside>
      <div className="bd-main">
        <header className="bd-topbar">
          <b>{name}</b>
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
          <h1>{title}</h1>
          {dataError && <p className="bd-note" role="alert">{dataError}</p>}
          {!open && <p className="bd-note">Your QR customer page is paused.</p>}
          {page === "orders" && <Board orders={orders} setOrders={setServerOrders} cfg={businessSlug ? { stations: business?.stations ?? [] } : cfg} />}
          {page === "catalogue" && <Catalogue items={items} setItems={setServerItems} type={type} />}
          {page === "qr" && <Codes codes={codes} setCodes={setCodes} type={type} slug={slug} />}
          {page === "rooms" && <Rooms slug={slug} />}
          {page === "inventory" && <Inventory items={items} />}
          {page === "payments" && <Payments orders={orders} setOrders={setServerOrders} />}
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
        <button className={cfg.nav.slice(4).some(([id]) => id === page) ? "is-on" : ""} onClick={() => setMore((value) => !value)}>
          <span><Icon name="more" /></span>More
        </button>
      </nav>
    </div>
  );
}
