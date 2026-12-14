import React, { useEffect, useRef, useState } from "react";
import food from "./assets/menu/jollof-rice.jpg";
import chicken from "./assets/menu/grilled-chicken.jpg";
import bag from "./assets/products/leather-handbag.jpg";
import watch from "./assets/products/smart-watch.jpg";
import shoes from "./assets/products/running-shoes.jpg";
import restaurant from "./assets/hero/restaurant.jpg";
import retail from "./assets/hero/retail.jpg";
import hotel from "./assets/hero/hotel.jpg";
import cafe from "./assets/hero/ordexra-barista.png";
import owner from "./assets/hero/entrepreneur-hero.png";
import { useOrdexraTheme } from "./useOrdexraTheme.js";
import BrandLogo from "./BrandLogo.jsx";
import brandSymbol from "./assets/ordexra-symbol.png";
import "./Ordexra.css";

const industries = [
  { name: "Restaurants & cafés", tab: "Restaurant", image: restaurant, items: [["Jollof rice", "₦2,500", food], ["Grilled chicken", "₦4,000", chicken]], demo: "/s/mama-put-kitchen?table=5", brand: "Mama Put Kitchen", label: "Table 05 · Digital menu", title: "From the table to the kitchen.", description: "Put your menu online and give diners a straightforward way to order from their table.", features: ["Digital menus", "QR access", "Table ordering"], event: "New table order", detail: "Table 05 · Kitchen" },
  { name: "Retail businesses", tab: "Retail", image: retail, items: [["Steel watch", "Catalogue", watch], ["Running shoes", "Catalogue", shoes]], demo: "/s/mode-and-co?counter=1", brand: "Mode & Co.", label: "Storefront · Product catalogue", title: "A storefront for what you sell.", description: "Showcase your products, organise your catalogue and receive customer orders.", features: ["Storefronts", "Product catalogues", "Order management"], event: "New storefront order", detail: "Counter 01 · Retail" },
  { name: "Service businesses", tab: "Services", image: cafe, items: [["Hair consultation", "Request a service"], ["Styling", "Request a service"]], demo: "/s/june-hair-studio?counter=1", brand: "June Hair Studio", label: "Service catalogue", title: "Show customers what they can request.", description: "List your services in one place and give customers a direct way to send a request.", features: ["Service listings", "Customer requests"], event: "New service request", detail: "Styling · Awaiting review" },
  { name: "Hotels", tab: "Hotels", image: hotel, items: [["Room service", "Browse menu"], ["Housekeeping", "Request service"]], demo: "/s/azure-palm-hotel?room=101", brand: "Azure Palm Hotel", label: "Room 101 · Guest services", title: "Make guest services easier to reach.", description: "Let guests browse room service and send requests from a room-specific QR link.", features: ["Room service", "Guest requests", "Room QR codes"], event: "Incoming guest request", detail: "Room 101 · Housekeeping" },
  { name: "Fashion & beauty", tab: "Fashion & Beauty", image: bag, items: [["Leather handbag", "Catalogue", bag], ["Running shoes", "Catalogue", shoes]], demo: "/s/mode-and-co?counter=1", brand: "Mode & Co.", label: "Storefront · Collection", title: "Give your collection a place to shine.", description: "Bring products into a browsable collection and give customers a direct way to order.", features: ["Product photography", "Storefronts", "Orders"], event: "New collection order", detail: "Storefront · Awaiting review" },
  { name: "Small businesses", tab: "Small Business", image: owner, items: [["Leather handbag", "Catalogue", bag], ["Steel watch", "Catalogue", watch]], demo: "/s/mode-and-co?counter=1", brand: "Mode & Co.", label: "Shareable business page", title: "Start with one business page.", description: "Share a business page for products or services and give customers a way to reach you online.", features: ["Business pages", "Shareable links", "Customer orders"], event: "New customer order", detail: "Business page · New" },
];

const capabilities = [
  ["store", "Sell online", "Give products and services a shareable home with a digital storefront or catalogue."],
  ["bag", "Receive orders", "Give customers a way to submit orders or service requests from your business page."],
  ["card", "Accept payments", "Explore checkout with simulated digital payments or a pay-later option."],
  ["grid", "Manage operations", "Use business dashboards to review incoming activity, manage listings and update order status."],
];
const steps = [
  ["Create", "Choose the type of business you want to set up.", "Business setup", ["Business name", "Business type"]],
  ["Customise", "Add products or services and shape what customers see.", "Catalogue", ["Item name", "Price and availability"]],
  ["Connect", "Share a business page or put QR codes where customers can find them.", "Share your page", ["Customer link", "QR code"]],
  ["Manage", "Review requests and move orders through each stage.", "Incoming orders", ["New", "In progress"]],
];
const questions = [
  ["What is Ordexra?", "Ordexra is a commerce platform for business pages, customer orders, service requests and the tools teams use to manage them."],
  ["Who can use Ordexra?", "The current demos cover restaurants, retailers, hotels and service businesses. Fashion, beauty and small businesses can explore the storefront or service-page examples."],
  ["Can I create an online store?", "Choose Shop or retail when registering to open a dashboard for your business. The sample storefront shows what customers see."],
  ["Can restaurants use Ordexra for digital menus?", "Yes. The restaurant demo supports a QR-linked menu, table-specific ordering and order status tracking."],
  ["Can service providers accept bookings?", "The service demo accepts customer requests. Scheduled appointments and availability calendars are shown as a product preview."],
  ["Can hotels use Ordexra?", "The hotel demo supports room-specific links, room-service orders and guest requests such as housekeeping."],
  ["Can customers place orders online?", "Yes. Customers can browse items, submit an order and view its status in the demo."],
  ["Does Ordexra support digital payments?", "The current checkout simulates digital payment outcomes and includes a pay-later option. It does not charge customers."],
  ["Do I need to build my own website?", "The demo business pages are shareable directly, so customers can open a page without a separate business website."],
  ["How do I get started?", "Use Get Started to register a business and open its dashboard, or try a sample business page to see the customer experience."],
];
const paths = {
  arrow: "M4 12h15m-6-6 6 6-6 6", diagonal: "M6 18 18 6M7 6h11v11", down: "m6 9 6 6 6-6",
  store: "M3 9h18l-2-5H5L3 9Zm2 0v11h14V9m-9 11v-6h4v6",
  bag: "M5 8h14l1 13H4L5 8zm4 1V6a3 3 0 0 1 6 0v3",
  card: "M3 5h18v14H3zm0 5h18M7 15h4", grid: "M3 3h7v7H3zm11 0h7v7h-7zM3 14h7v7H3zm11 0h7v7h-7z",
  calendar: "M4 6h16v15H4zm0 5h16M8 3v5m8-5v5m-8 8h4", menu: "M4 6h16M4 12h16M4 18h16",
  sun: "M12 2v2m0 16v2M2 12h2m16 0h2M5 5l2 2m10 10 2 2m0-14-2 2M7 17l-2 2m12-7a5 5 0 1 1-10 0 5 5 0 0 1 10 0z",
  moon: "M20 15A9 9 0 0 1 9 4a9 9 0 1 0 11 11z",
  check: "m4 12 5 5L20 6",
};
function Icon({ name, size = 20 }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[name]} /></svg>;
}
function Logo() {
  return <a className="ox-logo" href="#home"><BrandLogo /></a>;
}
function Button({ children, to = "/signup", variant = "primary" }) {
  return <a className={`ox-button ox-${variant}`} href={to}>{children}<Icon name="arrow" size={16} /></a>;
}
function Heading({ label, children, description }) {
  return <div className="ox-heading"><p className="ox-eyebrow">{label}</p><h2>{children}</h2>
    {description && <p className="ox-heading-description">{description}</p>}
  </div>;
}
function Nav({ dark, toggleTheme }) {
  const [open, setOpen] = useState(false);
  const [dropdown, setDropdown] = useState(null);
  const menuButton = useRef(null);
  const nav = useRef(null);

  useEffect(() => {
    if (!dropdown && !open) return;
    function closeOutside(event) {
      if (!nav.current?.contains(event.target)) {
        setDropdown(null);
        setOpen(false);
      }
    }
    document.addEventListener("pointerdown", closeOutside);
    return () => document.removeEventListener("pointerdown", closeOutside);
  }, [dropdown, open]);

  function close() {
    setOpen(false);
    setDropdown(null);
  }

  function disclosure(label, items) {
    return <div className="ox-disclosure" key={label}>
      <button type="button" aria-expanded={dropdown === label} aria-controls={`ox-nav-${label}`} onClick={() => setDropdown(dropdown === label ? null : label)}>
        {label}<Icon name="down" size={13} />
      </button>
      <div className="ox-dropdown" id={`ox-nav-${label}`} hidden={dropdown !== label}>
        {items.map(([text, href]) => <a key={href} href={href} onClick={close}>{text}</a>)}
      </div>
    </div>;
  }

  return <header className="ox-header"><a className="ox-skip" href="#ox-main">Skip to content</a>
    <nav className="ox-wrap ox-nav" aria-label="Main navigation" ref={nav} onKeyDown={(event) => {
      if (event.key !== "Escape") return;
      if (dropdown) {
        nav.current.querySelector('[aria-expanded="true"]:not(.ox-menu-toggle)')?.focus();
        setDropdown(null);
      } else if (open) {
        close();
        menuButton.current?.focus();
      }
    }}>
      <Logo />
      <div className="ox-nav-links" id="ox-nav-links" data-open={open}>
        {disclosure("Platform", [["Core capabilities", "#platform"], ["Product examples", "#experience"], ["Business management", "#management"]])}
        {disclosure("Solutions", industries.map((industry, index) => [industry.name, `#solution-${index}`]))}
        <a href="#how" onClick={close}>How It Works</a>
        <a href="#resources" onClick={close}>Resources</a>
        <a className="ox-mobile-signin" href="/login">Sign In</a>
      </div>
      <div className="ox-nav-actions">
        <button type="button" className="ox-icon-button" aria-label={dark ? "Use light theme" : "Use dark theme"} onClick={toggleTheme}><Icon name={dark ? "sun" : "moon"} size={17} /></button>
        <a className="ox-signin" href="/login">Sign In</a>
        <Button>Get Started</Button>
        <button type="button" className="ox-icon-button ox-menu-toggle" ref={menuButton} aria-label={open ? "Close navigation" : "Open navigation"} aria-expanded={open} aria-controls="ox-nav-links" onClick={() => open ? close() : setOpen(true)}><Icon name="menu" /></button>
      </div>
    </nav>
  </header>;
}

function Dashboard({ compact = false }) {
  return <div className={`ox-dash ${compact ? "ox-dash-compact" : ""}`} aria-label="Illustrative dashboard with sample business activity">
    <div className="ox-dash-bar"><span className="ox-window-dots" aria-hidden="true"><i /><i /><i /></span><b>Ordexra workspace</b><span className="ox-demo-badge">Demo data</span></div>
    <div className="ox-dash-grid">
      <div className="ox-dash-side">
        <span className="ox-workspace-icon"><img src={brandSymbol} alt="" /></span>
        {[[ "grid", "Overview"], ["bag", "Orders"], ["store", "Catalogue"], ["card", "Payment status"]].map(([icon, label]) =>
          <span className={icon === "grid" ? "ox-dash-active" : ""} key={label}><Icon name={icon} size={14} /><span>{label}</span></span>
        )}
      </div>
      <div className="ox-dash-main">
        <p className="ox-dash-label">BUSINESS OVERVIEW</p><strong className="ox-dash-title">Commerce at a glance</strong>
        <div className="ox-stats"><div><span>Active orders</span><b>12</b></div><div><span>New requests</span><b>4</b></div><div><span>Ready</span><b>8</b></div></div>
        <div className="ox-dash-activity"><b>Recent activity</b>
          {[["Table order", "Mama Put Kitchen", "New"], ["Storefront order", "Mode & Co.", "In progress"], ["Guest request", "Azure Palm Hotel", "Ready"]].map(([activity, shop, status]) =>
            <div key={activity}><span><strong>{activity}</strong><small>{shop}</small></span><em>{status}</em></div>
          )}
        </div>
      </div>
    </div>
  </div>;
}
function Signal({ icon, title, detail, className = "", children }) {
  return <div className={`ox-signal ${className}`}><span className="ox-signal-icon"><Icon name={icon} size={16} /></span><span><strong>{title}</strong><small>{detail}</small></span>{children}</div>;
}
function Hero() {
  return <section className="ox-hero">
    <div className="ox-wrap ox-hero-copy">
      <p className="ox-eyebrow ox-hero-label"><i /> BEYOND EVERY ORDER</p>
      <h1>Everything your business needs.<br /><em>All in one place.</em></h1>
      <p className="ox-lead">Sell online, receive orders and service requests, and keep daily operations organised. Give customers a direct way to do business with you.</p>
      <div className="ox-actions"><Button>Get Started</Button><Button to="#platform" variant="secondary">Explore the Platform</Button></div>
      <p className="ox-audience">Built for restaurants, retailers, hotels, service providers, fashion brands and growing businesses.</p>
    </div>
    <div className="ox-wrap ox-hero-visual">
      <div className="ox-hero-stage">
        <Dashboard />
        <Signal className="ox-float-store" icon="store" title="Online storefront" detail="Mode & Co."><img src={bag} alt="" /></Signal>
        <Signal className="ox-float-menu" icon="bag" title="Digital menu" detail="Mama Put Kitchen"><img src={food} alt="" /></Signal>
        <Signal className="ox-float-order" icon="bag" title="New order" detail="Table 05 · Kitchen" />
        <Signal className="ox-float-pay" icon="check" title="Payment confirmed" detail="Simulated checkout" />
        <Signal className="ox-float-book" icon="calendar" title="Appointment booking" detail="Product preview" />
      </div>
    </div>
  </section>;
}
function Platform() {
  return <section id="platform" className="ox-wrap ox-section">
    <Heading label="THE PLATFORM">One ecosystem. Multiple ways to do business.</Heading>
    <div className="ox-four">{capabilities.map(([icon, title, copy]) => <article className="ox-capability" key={title}><span className="ox-tile"><Icon name={icon} /></span><h3>{title}</h3><p>{copy}</p></article>)}</div>
  </section>;
}
function Solutions({ select }) {
  return <section className="ox-section ox-alt" id="solutions"><div className="ox-wrap">
    <Heading label="SOLUTIONS">Whatever you sell, Ordexra works around your business.</Heading>
    <div className="ox-industry-grid">{industries.map((industry, index) => <article className="ox-industry" id={`solution-${index}`} key={industry.name}>
      <div className={`ox-industry-image ox-image-${index}`}><img src={industry.image} loading="lazy" alt="" /><span>{industry.label.split(" · ").at(-1)}</span></div>
      <div className="ox-industry-copy"><h3>{industry.name}</h3><p>{industry.description}</p>
        <ul className="ox-tags">{industry.features.map((feature) => <li key={feature}>{feature}</li>)}</ul>
        <a href="#experience" onClick={() => select(index)}>Explore {industry.tab.toLowerCase()} <Icon name="diagonal" size={15} /></a>
      </div>
    </article>)}</div>
  </div></section>;
}
function How() {
  return <section className="ox-wrap ox-section" id="how"><Heading label="HOW IT WORKS">From setting up your business to making your first sale.</Heading>
    <ol className="ox-four ox-timeline">{steps.map(([title, description, panel, fields], index) => <li key={title}>
      <span className="ox-step">0{index + 1}</span><div className="ox-mini-ui" aria-hidden="true"><strong>{panel}</strong>{fields.map((field) => <span key={field}>{field}<Icon name="check" size={12} /></span>)}</div>
      <h3>{title}</h3><p>{description}</p>
    </li>)}</ol>
  </section>;
}
function Experience({ selected, select }) {
  const tabs = useRef([]);
  const industry = industries[selected];

  function navigate(event, index) {
    let next;
    switch (event.key) {
      case "ArrowRight": next = (index + 1) % industries.length; break;
      case "ArrowLeft": next = (index + industries.length - 1) % industries.length; break;
      case "Home": next = 0; break;
      case "End": next = industries.length - 1; break;
      default: return;
    }
    event.preventDefault();
    select(next);
    tabs.current[next]?.focus();
  }

  return <section className="ox-section ox-alt" id="experience"><div className="ox-wrap">
    <Heading label="PRODUCT EXAMPLES" description="Open a sample business as a customer. Browse what it offers and try the ordering or request flow with sample details.">
      Different businesses. One connected commerce experience.
    </Heading>
    <h3 className="ox-tabs-heading" id="ox-tabs-heading">Select a business niche to see what your customers see.</h3>
    <div className="ox-tabs" role="tablist" aria-labelledby="ox-tabs-heading">{industries.map((item, index) => <button key={item.tab} ref={(node) => { tabs.current[index] = node; }} type="button" role="tab" id={`ox-tab-${index}`} aria-controls={`ox-panel-${index}`} aria-selected={selected === index} tabIndex={selected === index ? 0 : -1} onClick={() => select(index)} onKeyDown={(event) => navigate(event, index)}>{item.tab}</button>)}</div>
    {industries.map((item, index) => <div key={item.tab} className="ox-experience" role="tabpanel" id={`ox-panel-${index}`} aria-labelledby={`ox-tab-${index}`} hidden={selected !== index}>
      {selected === index && <>
        <div className="ox-experience-copy"><p className="ox-eyebrow">{industry.name}</p><h3>{industry.title}</h3><p>{industry.description}</p>
          <ul>{industry.features.map((feature) => <li key={feature}><Icon name="check" size={16} />{feature}</li>)}</ul>
          {selected === 2 && <p className="ox-preview-note">Appointment scheduling is a product preview. The live sample accepts service requests.</p>}
          <Button to={industry.demo} variant="secondary">Open Customer Demo</Button>
        </div>
        <div className="ox-experience-visual">
          <div className="ox-storefront">
            <div className="ox-storefront-top"><Icon name="store" size={16} /><strong>{industry.brand}</strong><Icon name="bag" size={16} /></div>
            <img className="ox-storefront-cover" src={industry.image} alt="" />
            <div className="ox-storefront-body"><small>{industry.label}</small>{industry.items.map(([name, detail, image]) => <div className="ox-storefront-item" key={name}>{image && <img src={image} alt="" />}<span><b>{name}</b><small>{detail}</small></span><Icon name="arrow" size={13} /></div>)}</div>
          </div>
          <Signal icon={selected === 2 || selected === 3 ? "calendar" : "bag"} title={industry.event} detail={industry.detail} />
        </div>
      </>}
    </div>)}
  </div></section>;
}
function Management() {
  return <section className="ox-section ox-wrap ox-management" id="management">
    <div><Heading label="BUSINESS MANAGEMENT">Your business, connected in one place.</Heading>
      <p>Give your team a view of orders and requests, the catalogue customers see, and payment status in the demo.</p>
      <ul>{["Track new, active and ready orders", "Maintain product and service listings", "Keep customer requests organised"].map((label) => <li key={label}><Icon name="check" size={17} />{label}</li>)}</ul>
      <Button to="/dashboard" variant="secondary">Open Demo Dashboard</Button>
    </div>
    <div className="ox-management-stage"><Dashboard compact /></div>
  </section>;
}
function Scale() {
  return <section className="ox-section ox-alt"><div className="ox-wrap">
    <Heading label="BUSINESS STAGES">Start small. Build big.</Heading>
    <div className="ox-three">{[
      ["Small businesses", "Start with a shareable page for your products or services."],
      ["Growing teams", "Bring incoming orders and catalogue updates into an organised workflow."],
      ["Established businesses", "Give customers a consistent way to discover offerings and send orders or requests."],
    ].map(([title, copy], index) => <article className="ox-scale-card" key={title}><span className="ox-tile"><Icon name={["store", "bag", "grid"][index]} /></span><h3>{title}</h3><p>{copy}</p></article>)}</div>
  </div></section>;
}
function Resources() {
  return <section className="ox-wrap ox-section ox-faq" id="resources">
    <Heading label="RESOURCES">Frequently asked questions.</Heading>
    <div>{questions.map(([question, answer]) => <details name="ordexra-faq" key={question}><summary>{question}<span aria-hidden="true">+</span></summary><p>{answer}</p></details>)}</div>
  </section>;
}
function Footer() {
  return <footer className="ox-footer"><div className="ox-wrap">
    <div className="ox-footer-grid">
      <div><Logo /><p>Beyond every order.</p></div>
      <div><h2>Platform</h2><a href="#platform">Capabilities</a><a href="#how">How It Works</a><a href="#management">Business management</a></div>
      <div><h2>Solutions</h2>{industries.map((industry, index) => <a key={industry.name} href={`#solution-${index}`}>{industry.name}</a>)}</div>
      <div><h2>Resources</h2><a href="#resources">FAQ and help</a><a href="/dashboard">Demo dashboard</a><a href="/login">Sign In</a></div>
    </div><div className="ox-copyright">© {new Date().getFullYear()} Ordexra · A product of Fortrano Technology</div>
  </div></footer>;
}
export default function App() {
  const [selected, setSelected] = useState(0);
  const [dark, toggleTheme] = useOrdexraTheme();

  useEffect(() => {
    const page = document.querySelector(".ox-page");
    if (!page || !("IntersectionObserver" in window) || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const observer = new IntersectionObserver((entries) => {
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) continue;
        target.classList.add("ox-revealed");
        observer.unobserve(target);
      }
    }, { threshold: 0.1 });
    page.querySelectorAll(".ox-heading").forEach((heading) => observer.observe(heading));
    return () => observer.disconnect();
  }, []);

  return <div className="ox-page" id="home" data-theme={dark ? "dark" : "light"}>
    <Nav dark={dark} toggleTheme={toggleTheme} />
    <main id="ox-main">
      <Hero /><Platform /><Solutions select={setSelected} /><How /><Experience selected={selected} select={setSelected} /><Management /><Scale /><Resources />
      <section className="ox-wrap ox-closing">
        <div className="ox-closing-copy"><h2>Your business deserves more than just an online presence.</h2><p>Bring your products, services, customers and operations together with Ordexra.</p>
          <div className="ox-actions"><Button variant="lime">Start Your Business with Ordexra</Button><Button to="#platform" variant="outline">Explore the Platform</Button></div>
        </div><div className="ox-closing-visual"><Dashboard compact /></div>
      </section>
    </main>
    <Footer />
  </div>;
}
