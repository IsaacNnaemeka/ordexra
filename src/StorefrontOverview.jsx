import React from "react";
import { Link, NavLink, useOutletContext } from "react-router-dom";
import { Icon } from "./Icons";
import StorefrontStudio from "./storefront/StorefrontStudio.jsx";
import "./StorefrontOverview.css";

const number = new Intl.NumberFormat("en");

export function StorefrontNavLink({ search, sidebar = false, onClick }) {
  return (
    <NavLink
      to={{ pathname: "storefront", search }}
      end
      className={({ isActive }) => [sidebar ? "bd-nav-item" : "bd-storefront-menu-link", isActive && "is-on"].filter(Boolean).join(" ")}
      onClick={onClick}
      aria-label="Storefront"
      title={sidebar ? "Storefront" : undefined}
    >
      <span><Icon name="storefront" /></span>
      <span className="bd-nav-text">Storefront</span>
    </NavLink>
  );
}

export default function StorefrontOverview() {
  const { business, items, orders, error, retry } = useOutletContext();
  const services = Array.isArray(business?.services)
    ? business.services.filter(service => {
      const name = service?.name || service?.title;
      return typeof name === "string" && name.trim();
    })
    : [];
  const metrics = business && [
    { label: "Products", count: items.length, icon: "catalogue" },
    ...(services.length ? [{ label: "Services", count: services.length, icon: "settings" }] : []),
    { label: "Orders", count: orders.filter(order => order.kind === "order").length, icon: "orders" },
  ];

  return (
    <section className="bd-storefront" aria-label="Storefront overview">
      {business && <div className="bd-sf-header">
        <span className="bd-sf-mark"><Icon name="storefront" size={24} /></span>
        <p>{business.name}{business.isDemo && " · Demo business"}</p>
      </div>}
      {error && <div className="bd-sf-load" role="alert">
        <p>{error}</p>
        <button type="button" className="bd-button" onClick={retry}>Try again</button>
      </div>}
      {!business && !error && <p className="bd-sf-load" role="status">Loading storefront overview…</p>}
      {business && <>
        <dl className="bd-sf-metrics" aria-label="Business activity">
          {metrics.map(({ label, count, icon }) => (
            <div className="bd-sf-metric" key={label}>
              <dt><span className="bd-sf-metric-icon"><Icon name={icon} size={17} /></span>{label}</dt>
              <dd>{number.format(count)}</dd>
            </div>
          ))}
        </dl>
        <StorefrontStudio key={business.id} {...{ business, items }} />
        <section className="bd-sf-card bd-sf-qr" aria-label="Existing QR customer page">
          <div><h3>Existing QR customer page</h3><p>See the catalogue customers can browse from your QR link.</p></div>
          <Link className="bd-button" to={"/s/" + encodeURIComponent(business.slug)} target="_blank" rel="noopener">
            <Icon name="eye" size={16} /> Preview QR page
          </Link>
        </section>
      </>}
    </section>
  );
}
