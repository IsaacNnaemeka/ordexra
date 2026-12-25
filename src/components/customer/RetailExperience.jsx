import React, { useMemo, useState } from "react";
import { PAYMENT_OUTCOMES, runTestPayment } from "../../services/payments";
import { readCustomerProfile, saveCustomerProfile } from "../../customer/customerHistory";

const money = (amount) => `₦${Number(amount || 0).toLocaleString("en-NG")}`;

export default function RetailExperience({
  business,
  catalogue,
  cart,
  checkout,
  setCheckout,
  onPlaceOrder,
}) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [variant, setVariant] = useState("");
  const [profile] = useState(readCustomerProfile);
  const [customerName, setCustomerName] = useState(profile.name || "");
  const [phone, setPhone] = useState(profile.phone || "");
  const [fulfillment, setFulfillment] = useState("Pickup");
  const [address, setAddress] = useState(profile.address || "");
  const [payment, setPayment] = useState("later");
  const [notice, setNotice] = useState("");
  const [testOutcome, setTestOutcome] = useState("success");
  const categories = useMemo(
    () => ["All", ...new Set(catalogue.map((item) => item.cat || "Products"))],
    [catalogue],
  );
  const products = catalogue.filter((product) => {
    const matchesCategory = category === "All" || (product.cat || "Products") === category;
    const matchesQuery = `${product.name} ${product.cat || ""}`
      .toLowerCase()
      .includes(query.trim().toLowerCase());
    return matchesCategory && matchesQuery;
  });
  const isOutOfStock = (product) => product.sold || product.stock === 0;
  const variants = (selectedProduct?.variants || []).map((item) =>
    typeof item === "string" ? { name: item } : item,
  );

  const addSelectedProduct = () => {
    if (!selectedProduct || isOutOfStock(selectedProduct)) return;
    cart.addItem(selectedProduct, { variant });
    setSelectedProduct(null);
    setVariant("");
  };

  const submitCheckout = async (event) => {
    event.preventDefault();
    setNotice("");
    saveCustomerProfile({ name: customerName.trim(), phone: phone.trim(), address: address.trim() });
    if (payment !== "later") {
      const result = await runTestPayment({
        outcome: testOutcome, businessSlug: business.slug, items: cart.items, method: payment === "card" ? "Test card" : "Test transfer",
      });
      setNotice(`TEST MODE: ${result.message}`);
      if (result.status === "failed") return;
      await onPlaceOrder({ customer:{name:customerName.trim(),phone:phone.trim()}, address: fulfillment === "Delivery" ? address.trim() : "", details:fulfillment === "Delivery" ? `Delivery · ${address.trim()}` : "Pickup", method:payment === "card" ? "Test card" : "Test transfer", paymentMethod:payment === "card" ? "Test card" : "Test transfer", pay:result.status, paymentStatus:result.status, paymentReference:result.reference, fulfillment });
      return;
    }
    const details =
      fulfillment === "Delivery" ? `Delivery · ${address.trim()}` : "Pickup";
    await onPlaceOrder({
      customer: { name: customerName.trim(), phone: phone.trim() },
      details,
      method: `Pay on ${fulfillment.toLowerCase()}`,
      paymentMethod: `Pay on ${fulfillment.toLowerCase()}`,
      paymentStatus: "unpaid",
      address: fulfillment === "Delivery" ? address.trim() : "",
      fulfillment,
    });
  };

  if (checkout) {
    return (
      <div className="cs-experience">
        <button type="button" className="cs-back-button" onClick={() => setCheckout(false)}>← Back to products</button>
        <header className="cs-page-heading">
          <p className="cs-eyebrow">Checkout</p>
          <h1>Your details</h1>
        </header>
        <form className="cs-form" onSubmit={submitCheckout}>
          <label className="cs-field">
            Name
            <input autoComplete="name" value={customerName} onChange={(event) => setCustomerName(event.target.value)} required />
          </label>
          <label className="cs-field">
            Phone number
            <input type="tel" autoComplete="tel" value={phone} onChange={(event) => setPhone(event.target.value)} required />
          </label>
          <fieldset className="cs-choice-group">
            <legend>How would you like to receive your order?</legend>
            {["Pickup", "Delivery"].map((option) => (
              <label key={option}>
                <input type="radio" name="fulfillment" value={option} checked={fulfillment === option} onChange={() => setFulfillment(option)} />
                <span>{option}</span>
              </label>
            ))}
          </fieldset>
          {fulfillment === "Delivery" && (
            <label className="cs-field">
              Delivery address
              <textarea autoComplete="street-address" rows={3} value={address} onChange={(event) => setAddress(event.target.value)} required />
            </label>
          )}
          <fieldset className="cs-choice-group">
            <legend>Payment</legend>
            <label>
              <input type="radio" name="payment" value="later" checked={payment === "later"} onChange={() => setPayment("later")} />
              <span>Pay on pickup/delivery</span>
            </label>
            <label>
              <input type="radio" name="payment" value="card" checked={payment === "card"} onChange={() => setPayment("card")} />
              <span>Card <small>(TEST MODE)</small></span>
            </label>
            <label>
              <input type="radio" name="payment" value="transfer" checked={payment === "transfer"} onChange={() => setPayment("transfer")} />
              <span>Bank transfer <small>(TEST MODE)</small></span>
            </label>
          </fieldset>
          {payment !== "later" && <label className="cs-field">Test payment result<select value={testOutcome} onChange={(event)=>setTestOutcome(event.target.value)}>{PAYMENT_OUTCOMES.filter(option=>option.id!=="later").map(option=><option key={option.id} value={option.id}>{option.label}</option>)}</select></label>}
          {notice && <p className="cs-inline-alert" role="status">{notice}</p>}
          <div className="cs-total"><span>Total</span><strong>{money(cart.total)}</strong></div>
          <button type="submit" className="cs-primary" disabled={!business.isOpen || cart.count === 0}>
            Place order
          </button>
        </form>
      </div>
    );
  }

  if (selectedProduct) {
    return (
      <div className="cs-experience">
        <button type="button" className="cs-back-button" onClick={() => setSelectedProduct(null)}>← Back to products</button>
        <article className="cs-product-detail">
          {selectedProduct.image && <img src={selectedProduct.image} alt="" />}
          <p className="cs-eyebrow">{selectedProduct.cat || "Product"}</p>
          <h1>{selectedProduct.name}</h1>
          <strong className="cs-product-detail__price">{money(selectedProduct.price)}</strong>
          <p className={isOutOfStock(selectedProduct) ? "cs-stock is-out" : "cs-stock"}>
            {isOutOfStock(selectedProduct) ? "Out of stock" : "In stock"}
          </p>
          {variants.length > 0 && (
            <label className="cs-field">
              Choose an option
              <select value={variant} onChange={(event) => setVariant(event.target.value)} required>
                <option value="">Select a variant</option>
                {variants.map((option) => <option value={option.name} key={option.name}>{option.name}</option>)}
              </select>
            </label>
          )}
          <button
            type="button"
            className="cs-primary"
            disabled={!business.isOpen || isOutOfStock(selectedProduct) || (variants.length > 0 && !variant)}
            onClick={addSelectedProduct}
          >
            Add to order
          </button>
        </article>
      </div>
    );
  }

  return (
    <div className="cs-experience">
      <header className="cs-page-heading">
        <p className="cs-eyebrow">Shop</p>
        <h1>Browse products</h1>
      </header>
      <label className="cs-search">
        <span className="cs-sr-only">Search products</span>
        <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search products" />
      </label>
      <nav className="cs-category-tabs" aria-label="Product categories">
        {categories.map((item) => (
          <button type="button" key={item} className={category === item ? "is-active" : ""} aria-pressed={category === item} onClick={() => setCategory(item)}>
            {item}
          </button>
        ))}
      </nav>
      {products.length === 0 ? (
        <p className="cs-empty">{catalogue.length ? "No products match your search." : "Products are not available yet."}</p>
      ) : (
        <ul className="cs-product-grid">
          {products.map((product) => (
            <li className="cs-product-card" key={product.id ?? product.name}>
              <button type="button" onClick={() => setSelectedProduct(product)} aria-label={`View ${product.name}`}>
                {product.image && <img src={product.image} alt="" loading="lazy" />}
                <span>{product.cat || "Product"}</span>
                <strong>{product.name}</strong>
                <b>{money(product.price)}</b>
                <small className={isOutOfStock(product) ? "cs-stock is-out" : "cs-stock"}>
                  {isOutOfStock(product) ? "Out of stock" : "In stock"}
                </small>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
