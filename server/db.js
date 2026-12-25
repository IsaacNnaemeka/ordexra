export async function one(db, sql, params) {
  return (await db.query(sql, params)).rows[0];
}

export const json = (value, fallback = []) => {
  try { return JSON.parse(value) ?? fallback; } catch { return fallback; }
};

export function businessStations(business) {
  const value = json(business.stations);
  const stations = Array.isArray(value) ? value : [];
  if (!["restaurant", "cafe", "bar"].includes(business.type) || stations.includes("Table")) return stations;
  return [...stations, "Table"];
}

export function businessView(row) {
  return {
    id: row.id, slug: row.slug, name: row.name, type: row.type, initials: row.initials,
    accent: row.accent, isOpen: Boolean(row.is_open), stations: businessStations(row), services: json(row.services),
  };
}

export function itemView(item) {
  return {
    id: item.id, name: item.name, categoryId: item.category_id, cat: item.cat || "Other", price: item.price, image: item.image,
    stock: item.stock, sold: Boolean(item.is_sold), addons: json(item.addons), details: item.details,
  };
}

export async function catalogueView(db, businessId) {
  const { rows } = await db.query(`SELECT i.*, c.name cat FROM items i LEFT JOIN categories c
    ON c.id = i.category_id AND c.business_id = i.business_id
    WHERE i.business_id = $1 ORDER BY c.sort_order NULLS FIRST, i.id`, [businessId]);
  return rows.map(itemView);
}

const itemLines = (raw) => json(raw).map((item) => typeof item === "string" ? item :
  [`${item.quantity || 1}× ${item.name}`, ...(item.options || []), item.variant, item.note].filter(Boolean).join(" · "));

export function orderView(row, kind) {
  const request = kind === "request";
  return {
    id: row.id, businessId: row.business_id, loc: row.location_label || "Online QR",
    items: request ? [row.service, row.details, ...itemLines(row.items_json)].filter(Boolean) : itemLines(row.items_json),
    station: row.station || "Counter", pay: row.payment_status, method: row.payment_method,
    paymentSource: row.payment_source, status: row.status, total: row.total || 0, t: new Date(row.created_at).getTime(), kind,
    customerName: row.customer_name, customerPhone: row.customer_phone, paymentReference: row.payment_reference,
    customerEmail: row.customer_email || undefined, fulfilment: row.fulfilment || undefined,
    deliveryAddress: row.delivery_address || undefined, deliveryFee: row.delivery_fee ?? undefined,
    details: row.notes || row.details || "",
  };
}

export function trackingView(row, kind) {
  return {
    id: row.id, kind, status: row.status, pay: row.payment_status, method: row.payment_method,
    total: row.total || 0, t: new Date(row.created_at).getTime(),
    fulfilment: row.fulfilment || undefined, deliveryFee: row.delivery_fee ?? undefined,
    items: kind === "request" ? [row.service, ...json(row.items_json).map(({ name, quantity }) => `${quantity}× ${name}`)]
      : json(row.items_json).map(({ name, quantity }) => `${quantity}× ${name}`),
  };
}
