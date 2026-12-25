import { api, apiBase } from "../services/api";
const PUBLIC_BASE_URL = (import.meta.env.VITE_PUBLIC_BASE_URL || window.location.origin).replace(/\/$/, "");

export const getBusiness = api.business;
export const getCatalogue = api.catalogue;
export const getAdminOrders = api.adminOrders;
export function businessDashboardUrl({ type, slug }) {
  const dashboard = ["hotel", "retail"].includes(type) ? `/dashboard/${type}` : "/dashboard";
  return `${dashboard}?${new URLSearchParams({ business: slug })}`;
}
export async function logoutBusiness() {
  await api.logout();
  window.location.assign("/login");
}
export async function getBusinessRecord(slug) {
  const business = await getBusiness(slug);
  const [admin, catalogue, orders] = await Promise.all([api.adminBusiness(business.id), getCatalogue(slug), getAdminOrders(business.id)]);
  return { ...admin, catalogue, orders };
}
export const saveBusiness = (_slug, patch) => api.patchBusiness(patch.id,patch);
export const updateOrderStatus = api.patchOrder;
export const orderKey = (record) => `${record.kind || "order"}:${record.id}`;
export const canMarkPaid = (record) => record.status !== "cancelled" && record.pay === "unpaid" && (
  record.paymentSource === "offline" ||
  (record.paymentSource === "legacy" && /^(Pay later|Pay on |Cash|Included)/i.test(record.method || ""))
);
export const createMenuItem = api.createItem;
export const updateMenuItem = api.patchItem;
export const deleteMenuItem = api.deleteItem;

function subscribe(params, listener) {
  const source = new EventSource(`${apiBase}/events?${new URLSearchParams(params)}`, { withCredentials: true });
  source.addEventListener("update", listener);
  return () => source.close();
}
export const subscribeToBusiness = (businessId, listener) => subscribe({ businessId, scope: "admin" }, listener);
export const subscribeToCatalogue = (slug, listener) => subscribe({ slug, scope: "public" }, listener);
export function subscribeToRecord(record, listener) {
  const controller = new AbortController();
  const resource = record.kind === "request" ? "requests" : "orders";
  const params = new URLSearchParams({ scope: "tracking", resource, id: record.id });
  async function stream() {
    const response = await fetch(`${apiBase}/events?${params}`, {
      headers: { Authorization: `Bearer ${record.trackingToken}` },
      signal: controller.signal,
    });
    if (!response.ok || !response.body || !response.headers.get("content-type")?.includes("text/event-stream")) return;
    const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
    let pending = "";
    try {
      while (!controller.signal.aborted) {
        const { value, done } = await reader.read();
        if (done) break;
        const events = (pending + value).split("\n\n");
        pending = events.pop();
        if (events.some(event => event.startsWith("event: update\n"))) void listener();
      }
    } finally {
      reader.releaseLock();
    }
  }
  void stream().catch(() => {});
  return () => controller.abort();
}
export async function createOrder(slug, input) {
  const business = await getBusiness(slug);
  if (!business.isOpen) throw new Error("This business is currently closed.");
  return api.createOrder({ ...input, businessSlug:slug, paymentStatus:input.paymentStatus || input.pay, paymentMethod:input.paymentMethod || input.method });
}
export async function createRequest(slug, input) {
  const business = await getBusiness(slug);
  if (!business.isOpen) throw new Error("This business is currently closed.");
  return api.createRequest({ ...input, businessSlug:slug, service:input.service || input.title || input.items?.[0]?.name || "Customer request" });
}
export const getOrderStatus = api.record;
export const startPaymentProvider = (input = {}) => api.mockPayment({outcome:input.outcome || "success",amount:input.amount || 0});
export function makeCustomerUrl(slug, label, type) {
  const normalized = label.trim();
  const match = normalized.match(/^(table|room|counter)(?:\s+(.+))?$/i);
  const param = match?.[1].toLowerCase() || (type === "hotel" ? "room" : "counter");
  const value = match?.[2] || (param === "counter" ? "1" : normalized);
  return `${PUBLIC_BASE_URL}/s/${slug}?${param}=${encodeURIComponent(value)}`;
}
