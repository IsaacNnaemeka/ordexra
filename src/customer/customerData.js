import { api } from "../services/api";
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
  const [catalogue, orders] = await Promise.all([getCatalogue(slug), getAdminOrders(business.id)]);
  return { ...business, catalogue, orders };
}
export const saveBusiness = (_slug, patch) => api.patchBusiness(patch.id,patch);
export const updateOrderStatus = api.patchOrder;
export const createMenuItem = api.createItem;
export const updateMenuItem = api.patchItem;
export const deleteMenuItem = api.deleteItem;

export function subscribeToBusiness(businessId, listener) {
  const apiBase = import.meta.env.VITE_API_URL?.replace(/\/$/, "") || `${window.location.protocol}//${window.location.hostname}:3001/api`;
  const source = new EventSource(`${apiBase}/events?businessId=${encodeURIComponent(businessId || "")}`);
  source.addEventListener("update", listener);
  source.onerror = () => {};
  return () => source.close();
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
export const getOrderStatus = (_slug, orderId, kind="order") => api.record(orderId,kind);
export const startPaymentProvider = (input = {}) => api.mockPayment({outcome:input.outcome || "success",amount:input.amount || 0});
export function makeCustomerUrl(slug, label, type) {
  const normalized = label.trim();
  const match = normalized.match(/^(table|room|counter)(?:\s+(.+))?$/i);
  const param = match?.[1].toLowerCase() || (type === "hotel" ? "room" : "counter");
  const value = match?.[2] || (param === "counter" ? "1" : normalized);
  return `${PUBLIC_BASE_URL}/s/${slug}?${param}=${encodeURIComponent(value)}`;
}
