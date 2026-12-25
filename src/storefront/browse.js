export function browseListings(items, { search = "", category = "", sort = "recommended" }) {
  const terms = search.toLowerCase().trim().split(/\s+/).filter(Boolean);
  const results = items.filter(item => {
    const text = [item.name, item.cat, item.details, item.description].filter(Boolean).join(" ").toLowerCase();
    return (!category || item.cat === category) && terms.every(term => text.includes(term));
  });
  if (sort === "name") return results.sort((a, b) => a.name.localeCompare(b.name));
  if (sort === "price-low" || sort === "price-high") {
    const direction = sort === "price-low" ? 1 : -1;
    return results.sort((a, b) => {
      if (a.price == null) return b.price == null ? 0 : 1;
      if (b.price == null) return -1;
      return direction * (a.price - b.price);
    });
  }
  return results;
}

export function cartLines(items) {
  return items.map(({ id, quantity, options, note }) => ({ id, quantity, options, note }));
}
