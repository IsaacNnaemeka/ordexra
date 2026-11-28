const keyFor = (slug) => `scanserve:history:${slug}`;

export function readCustomerHistory(slug) {
  try {
    const value = JSON.parse(localStorage.getItem(keyFor(slug)) || "[]");
    return Array.isArray(value) ? value : [];
  } catch { return []; }
}

export function saveCustomerRecord(slug, record) {
  const current = readCustomerHistory(slug).filter(
    (item) => !(String(item.id) === String(record.id) && (item.kind || "order") === (record.kind || "order")),
  );
  const next = [{ ...record, savedAt:record.savedAt || Date.now() }, ...current].slice(0, 30);
  localStorage.setItem(keyFor(slug), JSON.stringify(next));
  return next;
}

export function updateCustomerRecord(slug, record) {
  return saveCustomerRecord(slug, { ...record, savedAt:readCustomerHistory(slug).find((item)=>String(item.id)===String(record.id) && (item.kind || "order") === (record.kind || "order"))?.savedAt || Date.now() });
}

export function readCustomerProfile() {
  try { return JSON.parse(localStorage.getItem("scanserve:customer-profile") || "{}"); } catch { return {}; }
}

export function saveCustomerProfile(profile) {
  localStorage.setItem("scanserve:customer-profile", JSON.stringify(profile));
}
