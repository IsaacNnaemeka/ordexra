import React, { useMemo, useState } from "react";

const money = (amount) => `₦${Number(amount || 0).toLocaleString("en-NG")}`;

export default function MenuList({ items, isOpen, onSelect }) {
  const [activeCategory, setActiveCategory] = useState("All");
  const [query, setQuery] = useState("");
  const categories = useMemo(
    () => [...new Set(items.map((item) => item.cat || "Menu"))],
    [items],
  );
  const filteredItems = items.filter((item) => {
    const matchesCategory =
      activeCategory === "All" || (item.cat || "Menu") === activeCategory;
    const matchesSearch = `${item.name} ${item.description || ""}`
      .toLowerCase()
      .includes(query.trim().toLowerCase());
    return matchesCategory && matchesSearch;
  });
  const groupedItems = categories
    .map((category) => ({
      category,
      items: filteredItems.filter((item) => (item.cat || "Menu") === category),
    }))
    .filter((group) => group.items.length > 0);

  return (
    <div>
      {items.length > 7 && (
        <label className="cs-search">
          <span className="cs-sr-only">Search menu</span>
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search the menu"
          />
        </label>
      )}
      <nav className="cs-category-tabs" aria-label="Menu categories">
        {["All", ...categories].map((category) => (
          <button
            type="button"
            key={category}
            className={activeCategory === category ? "is-active" : ""}
            aria-pressed={activeCategory === category}
            onClick={() => setActiveCategory(category)}
          >
            {category}
          </button>
        ))}
      </nav>
      {groupedItems.length === 0 ? (
        <p className="cs-empty">No menu items match your search.</p>
      ) : (
        groupedItems.map((group) => (
          <section className="cs-menu-group" key={group.category}>
            <h2>{group.category}</h2>
            <ul className="cs-menu-list">
              {group.items.map((item) => (
                <li className="cs-menu-card" key={item.id ?? item.name}>
                  {item.image && <img src={item.image} alt="" loading="lazy" />}
                  <div className="cs-menu-card__copy">
                    <h3>{item.name}</h3>
                    {item.description && <p>{item.description}</p>}
                    <strong>{money(item.price)}</strong>
                  </div>
                  <button
                    type="button"
                    className="cs-secondary"
                    disabled={!isOpen || item.sold}
                    onClick={() => onSelect(item)}
                  >
                    {item.sold ? "Sold out" : "Add"}
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ))
      )}
    </div>
  );
}
