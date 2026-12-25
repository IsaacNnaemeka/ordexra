import { useEffect, useMemo, useState } from "react";

const cartKey = (slug, channel) => channel === "storefront" ? `ordexra:store-cart:${slug}` : `scanserve:cart:${slug}`;

function readCart(slug, channel) {
  try {
    const saved = window.localStorage.getItem(cartKey(slug, channel));
    if (!saved) return { slug, items: [], error: "" };
    const items = JSON.parse(saved);
    if (!Array.isArray(items)) throw new Error("Saved cart has an invalid format.");
    const validItems = items.every(
      (item) =>
        item &&
        typeof item === "object" &&
        typeof item.key === "string" &&
        typeof item.name === "string" &&
        Number.isFinite(Number(item.price)) &&
        Number.isInteger(item.quantity) &&
        item.quantity > 0 &&
        Array.isArray(item.options) &&
        typeof item.note === "string",
    );
    if (!validItems) throw new Error("Saved cart has an invalid format.");
    return { slug, items, error: "" };
  } catch (error) {
    return {
      slug,
      items: [],
      error:
        error instanceof SyntaxError
          ? "Your saved cart could not be read. Clear it to start a new cart."
          : error.message || "Your saved cart could not be read.",
    };
  }
}

function makeCartKey(item, options, note, variant, channel) {
  if (channel === "storefront") return JSON.stringify([item.id, [...options].sort(), note.trim(), variant || ""]);
  return [
    item.id ?? item.name,
    [...options].sort().join(","),
    note.trim(),
    variant || "",
  ].join("|");
}

export default function useCustomerCart(slug, channel) {
  const [cart, setCart] = useState(() => readCart(slug, channel));

  useEffect(() => {
    setCart(readCart(slug, channel));
  }, [slug, channel]);

  useEffect(() => {
    if (cart.slug !== slug || cart.error) return;
    try {
      window.localStorage.setItem(cartKey(slug, channel), JSON.stringify(cart.items));
    } catch {
      setCart((current) => ({
        ...current,
        error: "Your cart could not be saved in this browser.",
      }));
    }
  }, [cart, slug, channel]);

  const addItem = (item, { options = [], note = "", variant = "" } = {}) => {
    const key = makeCartKey(item, options, note, variant, channel);
    setCart((current) => {
      if (current.error) return current;
      const existing = current.items.find((entry) => entry.key === key);
      const items = existing
        ? current.items.map((entry) =>
            entry.key === key
              ? { ...entry, quantity: entry.quantity + 1 }
              : entry,
          )
        : [
            ...current.items,
            {
              key,
              id: item.id,
              name: item.name,
              price: Number(item.price) || 0,
              image: item.image || null,
              quantity: 1,
              options: [...options],
              note: note.trim(),
              variant,
            },
          ];
      return { ...current, items };
    });
  };

  const setQuantity = (key, quantity) => {
    setCart((current) => ({
      ...current,
      items:
        quantity > 0
          ? current.items.map((item) =>
              item.key === key ? { ...item, quantity } : item,
            )
          : current.items.filter((item) => item.key !== key),
    }));
  };

  const removeItem = (key) => {
    setCart((current) => ({
      ...current,
      items: current.items.filter((item) => item.key !== key),
    }));
  };

  const clearCart = () => {
    try {
      window.localStorage.removeItem(cartKey(slug, channel));
      setCart({ slug, items: [], error: "" });
    } catch {
      setCart((current) => ({
        ...current,
        error: "The saved cart could not be cleared.",
      }));
    }
  };

  const count = cart.items.reduce((total, item) => total + item.quantity, 0);
  const total = useMemo(
    () => cart.items.reduce((amount, item) => amount + item.price * item.quantity, 0),
    [cart.items],
  );

  return {
    items: cart.items,
    count,
    total,
    error: cart.error,
    addItem,
    setQuantity,
    removeItem,
    clearCart,
  };
}
