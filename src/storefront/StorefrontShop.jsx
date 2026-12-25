import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { browseListings } from "./browse";

export const storeUrl = slug => "/store/" + encodeURIComponent(slug);
export const listingUrl = (slug, type, id) => storeUrl(slug) + "/" + type + "/" + encodeURIComponent(id);
export const money = new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN" });

export function Listings({ items, slug, type, imageUrl, filterable = true }) {
  const [filters, setFilters] = useState({ search: "", category: "", sort: "recommended" });
  const set = (key, value) => setFilters(current => ({ ...current, [key]: value }));
  const categories = [...new Set(items.map(item => item.cat).filter(Boolean))].sort();
  const visible = filterable ? browseListings(items, filters) : items;
  return <>
    {filterable && items.length > 0 && <div className="os-shop-filters">
      <label>Search {type === "product" ? "products" : "services"}<input type="search" value={filters.search} onChange={event => set("search", event.target.value)} /></label>
      {categories.length > 0 && <label>Category<select value={filters.category} onChange={event => set("category", event.target.value)}>
        <option value="">All categories</option>{categories.map(category => <option key={category}>{category}</option>)}
      </select></label>}
      <label>Sort by<select value={filters.sort} onChange={event => set("sort", event.target.value)}>
        <option value="recommended">Recommended</option><option value="name">Name</option>
        <option value="price-low">Price low to high</option><option value="price-high">Price high to low</option>
      </select></label>
    </div>}
    {visible.length ? <div className="os-listings">
      {visible.map(item => <article key={item.id || item.key}>
        {item.image && <img src={imageUrl(item.image)} alt="" loading="lazy" referrerPolicy="no-referrer" />}
        <div><h3><Link to={listingUrl(slug, type, item.id || item.key)}>{item.name}</Link></h3>
          {item.cat && <small>{item.cat}</small>}
          {item.duration && <p>{item.duration}</p>}
          {Number.isFinite(item.price) && <strong>{money.format(item.price)}</strong>}
        </div>
      </article>)}
    </div> : <p role="status">{items.length ? "No listings match your filters." : "No listings available."}</p>}
  </>;
}

export function ListingDetail({ item, type, page, imageUrl, add, buyEnabled, adding }) {
  const product = type === "product";
  const related = product ? page.products.filter(entry => entry.id !== item.id && entry.cat === item.cat).slice(0, 3) : [];
  return <>
    <section className="os-site-section">
      <Link to={storeUrl(page.slug)}>Back to storefront</Link>
      <h1>{item.name}</h1>
      {item.cat && <p>{item.cat}</p>}
      {item.image && <img className="os-picture" src={imageUrl(item.image)} alt={item.name} referrerPolicy="no-referrer" />}
      <p className="os-site-text">{item.details || item.description}</p>
      {item.duration && <p>Duration {item.duration}</p>}
      {Number.isFinite(item.price) && <strong>{money.format(item.price)}</strong>}
      {product && buyEnabled && <form className="os-shop-form" onSubmit={event => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        void add(item, { options: data.getAll("option"), note: data.get("note") || "" });
      }}>
        {item.addons?.length > 0 && <fieldset><legend>Options</legend>
          {item.addons.map(option => <label className="os-addon" key={option}><input type="checkbox" name="option" value={option} />{option}</label>)}
        </fieldset>}
        {page.template === "restaurant" && <label>Special instructions<textarea name="note" maxLength={500} /></label>}
        <button type="submit" disabled={adding || !page.isOpen}>{!page.isOpen ? "Ordering closed" : adding ? "Checking availability…" : "Add to cart"}</button>
      </form>}
      {(!product || !buyEnabled) && <Link to={page.customerPath}>Open QR customer page</Link>}
    </section>
    {related.length > 0 && <section className="os-site-section"><h2>Related products</h2>
      <Listings items={related} slug={page.slug} type="product" imageUrl={imageUrl} filterable={false} />
    </section>}
  </>;
}

export function ShopDialog({ title, close, children, busy }) {
  const dialog = useRef(null);
  useEffect(() => { dialog.current.showModal(); }, []);
  return <dialog className="os-shop-dialog" ref={dialog} aria-label={title} onCancel={event => { event.preventDefault(); if (!busy) close(); }}>
    <header><h2>{title}</h2><button type="button" aria-label="Close" onClick={close} disabled={busy}>×</button></header>
    {children}
  </dialog>;
}

export function CartLines({ cart, busy, setQuantity }) {
  if (!cart.items.length) return <p>Your cart is empty.</p>;
  return <ul className="os-cart-lines">{cart.items.map(line => <li key={line.key}>
    <div><strong>{line.name}</strong><small>{[...line.options, line.note].filter(Boolean).join(" · ")}</small></div>
    <div className="os-actions"><button type="button" disabled={busy} onClick={() => setQuantity(line.key, line.quantity - 1)}
      aria-label={"Remove one " + line.name}>−</button><span>{line.quantity}</span>
      <button type="button" disabled={busy || line.quantity >= 100} onClick={() => setQuantity(line.key, line.quantity + 1)}
        aria-label={"Add one " + line.name}>+</button>
    </div>
    <span>{money.format(line.price * line.quantity)}</span>
    <button type="button" disabled={busy} onClick={() => cart.removeItem(line.key)} aria-label={"Remove " + line.name}>Remove</button>
  </li>)}</ul>;
}
