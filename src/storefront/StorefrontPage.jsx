import React, { useEffect, useRef, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { apiRequest } from "../services/api";
import useCustomerCart from "../customer/useCustomerCart";
import { storefrontSections, storefrontTemplates } from "../../shared/storefront";
import { ListingDetail, Listings, storeUrl } from "./StorefrontShop";
import StorefrontCheckout, { quoteCart } from "./StorefrontCheckout";
import "./storefront.css";

const assets = import.meta.glob("../assets/{menu,products}/*.{jpg,png,webp}", { eager: true, query: "?url", import: "default" });
const imageUrl = url => typeof url === "string" && url.startsWith("/src/assets/")
  ? assets[url.replace("/src/assets/", "../assets/")] : url;
const money = new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN" });

export function previewPage(draft, media, items, services) {
  const picture = id => media[id]?.url;
  return {
    ...draft,
    branding: { ...draft.branding, logo: picture(draft.branding.logo), cover: picture(draft.branding.cover) },
    sections: draft.sections.filter(block => block.visible).map(block => ({ ...block, image: picture(block.image) })),
    products: items.filter(item => draft.products.includes(item.id) && !item.sold && item.stock !== 0),
    services: services.filter(service => draft.services.includes(service.key)),
  };
}

export function StorefrontView({ page, preview = false, detail, actions, children }) {
  const { branding, sections, layout } = page;
  const links = page.navigation.filter(link => sections.some(block => block.key === link.key));
  const prefix = preview ? "preview-" : "store-";
  return <article className="os-site" data-theme={layout.theme} data-template={page.template} data-density={layout.density} style={{ "--os-accent": branding.accent }}>
    <header className="os-site-header">
      <div>{branding.logo && <img className="os-logo" src={branding.logo} alt="" />}<strong>{page.name}</strong></div>
      {links.length > 0 && <nav aria-label="Storefront navigation">
        {links.map((link, index) => detail
          ? <Link key={index} to={storeUrl(page.slug) + "#" + prefix + link.key}>{link.label}</Link>
          : <a key={index} href={"#" + prefix + link.key}>{link.label}</a>)}
      </nav>}
      {actions}
    </header>
    {detail || <>
    {!sections.some(block => block.type === "hero") && <h1>{page.name}</h1>}
    {sections.map(block => {
      const title = block.title || (block.type === "products" ? storefrontTemplates[page.template].catalogue : storefrontSections[block.type]);
      const picture = block.image || (block.type === "hero" && branding.cover);
      const listings = block.type === "products" ? page.products : block.type === "featured" ? page.products.slice(0, 4)
        : block.type === "services" ? page.services : null;
      return <section className={"os-site-section os-site-" + block.type} id={prefix + block.key} key={block.key}>
        <div>
          {block.type === "hero" ? <h1>{block.title || page.name}</h1> : <h2>{title}</h2>}
          {block.text && <p className="os-site-text">{block.text}</p>}
        </div>
        {picture && <img className="os-picture" src={picture} alt="" referrerPolicy="no-referrer" loading={block.type === "hero" ? "eager" : "lazy"} />}
        {block.type === "contact" && page.contact && <address className="os-contact">
          {page.contact.location && <p>{page.contact.location}</p>}
          {page.contact.phone && <a href={"tel:" + page.contact.phone.replace(/[^+\d]/g, "")}>{page.contact.phone}</a>}
          {page.contact.email && <a href={"mailto:" + page.contact.email}>{page.contact.email}</a>}
          {page.contact.whatsapp && <a href={"https://wa.me/" + page.contact.whatsapp.replace(/^\+/, "")} rel="noreferrer">WhatsApp</a>}
          {page.contact.social && <a href={page.contact.social} rel="noreferrer">Social profile</a>}
        </address>}
        {!preview && listings && <Listings items={listings} slug={page.slug} type={block.type === "services" ? "service" : "product"}
          filterable={block.type !== "featured"} imageUrl={imageUrl} />}
        {preview && listings && (listings.length ? <div className="os-listings">
          {listings.map(item => <article key={item.id || item.key}>
            {item.image && <img src={imageUrl(item.image)} alt="" loading="lazy" />}
            <div><h3>{item.name}</h3>
              {(item.details || item.description) && <p>{item.details || item.description}</p>}
              {item.duration && <p>{item.duration}</p>}
              {typeof item.price === "number" && <strong>{money.format(item.price)}</strong>}
            </div>
          </article>)}
        </div> : <p>No listings available.</p>)}
        {!preview && page.customerPath && (["contact", "services"].includes(block.type) || (block.type === "products" && !page.fulfilment?.methods?.length)) &&
          <Link className="os-customer-link" to={page.customerPath}>Open QR customer page</Link>}
      </section>;
    })}
    </>}
    {page.footer && <footer className="os-site-footer">{page.footer}</footer>}
    {children}
  </article>;
}

function PublicPage({ page, listingType, listingId }) {
  const { hash } = useLocation();
  const cart = useCustomerCart(page.slug, "storefront");
  const [cartOpen, setCartOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [addError, setAddError] = useState("");
  const [adding, setAdding] = useState(false);
  const pendingAdd = useRef(false);
  const product = listingType === "product";
  const item = product ? page.products.find(entry => String(entry.id) === listingId)
    : listingType === "service" ? page.services.find(entry => entry.key === listingId) : null;
  const buyEnabled = Boolean(page.fulfilment?.methods?.length);
  useEffect(() => {
    if (!listingType && hash.startsWith("#store-")) document.getElementById(hash.slice(1))?.scrollIntoView();
  }, [hash, listingType, page]);
  useEffect(() => {
    const oldTitle = document.title;
    const meta = document.querySelector('meta[name="description"]');
    const oldDescription = meta?.content;
    const icon = document.querySelector('link[rel="icon"]');
    const oldIcon = icon?.getAttribute("href");
    document.title = page.seo.title || page.name;
    if (meta && page.seo.description) meta.content = page.seo.description;
    if (icon && page.branding.favicon) icon.href = page.branding.favicon;
    return () => {
      document.title = oldTitle;
      if (meta) meta.content = oldDescription;
      if (icon && oldIcon) icon.setAttribute("href", oldIcon);
    };
  }, [page]);
  async function add(entry, choices) {
    if (pendingAdd.current || !page.isOpen || cart.error) return;
    pendingAdd.current = true; setAdding(true); setAddError(""); setMessage("");
    try {
      const optionKey = options => JSON.stringify([...options].sort());
      const current = cart.items.find(line => line.id === entry.id && line.note === choices.note.trim() &&
        optionKey(line.options) === optionKey(choices.options));
      const lines = current ? cart.items.map(line => line.key === current.key ? { ...line, quantity: line.quantity + 1 } : line)
        : [...cart.items, { id: entry.id, quantity: 1, ...choices }];
      await quoteCart(page, lines);
      cart.addItem(entry, choices);
      setMessage(entry.name + " added to cart.");
    } catch (err) { setAddError(err.message); }
    finally { pendingAdd.current = false; setAdding(false); }
  }
  const detail = listingType && (item ? <ListingDetail key={listingId} {...{ item, page, imageUrl, buyEnabled, adding, add }} type={listingType} />
    : <section className="os-site-section"><h1>Listing unavailable</h1><Link to={storeUrl(page.slug)}>Back to storefront</Link></section>);
  return <main className="os-public"><StorefrontView {...{ page, detail }} actions={buyEnabled || cart.count > 0 || cart.error
    ? <button type="button" className="os-cart-toggle" onClick={() => setCartOpen(true)}>Cart ({cart.count})</button> : null}>
    {message && <p className="os-shop-message" role="status">{message}</p>}
    {(addError || cart.error) && <p className="os-shop-message" role="alert">{addError || cart.error}</p>}
    {cartOpen && <StorefrontCheckout {...{ page, cart }} close={() => setCartOpen(false)} />}
  </StorefrontView></main>;
}

export default function PublicStorefront() {
  const { storefrontSlug, listingType, listingId } = useParams();
  const [result, setResult] = useState(null);
  const [attempt, retry] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    apiRequest("/storefronts/" + encodeURIComponent(storefrontSlug), { signal: controller.signal })
      .then(page => { if (!controller.signal.aborted) setResult({ storefrontSlug, attempt, page }); })
      .catch(error => { if (!controller.signal.aborted) setResult({ storefrontSlug, attempt, error }); });
    return () => controller.abort();
  }, [storefrontSlug, attempt]);
  if (result?.storefrontSlug !== storefrontSlug || result.attempt !== attempt) return <main className="os-public-state" role="status">Loading storefront…</main>;
  if (result.page) return <PublicPage key={storefrontSlug} page={result.page} {...{ listingType, listingId }} />;
  const unavailable = [400, 404].includes(result.error.status);
  return <main className="os-public-state">
    <h1>{unavailable ? "Storefront unavailable" : "Could not load storefront"}</h1>
    <p>{unavailable ? "This storefront is not published at this address." : result.error.message}</p>
    {!unavailable && <button type="button" onClick={() => retry(value => value + 1)}>Try again</button>}
    <Link to="/">Ordexra home</Link>
  </main>;
}
