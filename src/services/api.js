export const apiBase = (import.meta.env.VITE_API_URL || "/api").replace(/\/+$/, "");

export async function apiRequest(path, options = {}) {
  const headers = new Headers(options.headers);
  const write = options.method && !["GET", "HEAD"].includes(options.method);
  if (write) {
    headers.set("X-Ordexra-Request", "1");
    if (options.method !== "DELETE") {
      headers.set("Content-Type", "application/json");
      options = { ...options, body: options.body ?? "{}" };
    }
  }
  const response = await fetch(`${apiBase}${path}`, { ...options, headers, credentials: "include" });
  if (response.status === 204) return null;
  if (!response.headers.get("content-type")?.includes("application/json")) {
    throw new Error("Ordexra could not reach the API. Check the API URL and server status.");
  }
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw Object.assign(new Error(body.error || `Request failed (${response.status})`), { status: response.status, code: body.code });
  }
  return response.json();
}

export const api = {
  registerBusiness: (body) => apiRequest("/businesses", { method: "POST", body: JSON.stringify(body) }),
  login: (body) => apiRequest("/auth/login", { method: "POST", body: JSON.stringify(body) }),
  logout: () => apiRequest("/auth/logout", { method: "POST" }),
  requestPasswordReset: (email) => apiRequest("/auth/forgot-password", { method: "POST", body: JSON.stringify({ email }) }),
  checkResetToken: (token) => apiRequest("/auth/reset-password/check", { method: "POST", body: JSON.stringify({ token }) }),
  resetPassword: (token, password) => apiRequest("/auth/reset-password", { method: "POST", body: JSON.stringify({ token, password }) }),
  business: (slug) => apiRequest(`/businesses/${encodeURIComponent(slug)}`),
  catalogue: (slug) => apiRequest(`/businesses/${encodeURIComponent(slug)}/catalogue`),
  adminBusiness: (id) => apiRequest(`/admin/businesses/${encodeURIComponent(id)}`),
  adminOrders: (id) => apiRequest(`/admin/orders?businessId=${encodeURIComponent(id)}`),
  adminRequests: (id) => apiRequest(`/admin/requests?businessId=${encodeURIComponent(id)}`),
  createManualOrder: (body) => apiRequest("/admin/orders", { method: "POST", body: JSON.stringify(body) }),
  createOrder: (body) => apiRequest("/orders", {method:"POST",body:JSON.stringify(body)}),
  createRequest: (body) => apiRequest("/requests", {method:"POST",body:JSON.stringify(body)}),
  record: ({ id, kind, trackingToken }) => apiRequest(`/${kind === "request" ? "requests" : "orders"}/${encodeURIComponent(id)}`, {
    headers: { Authorization: `Bearer ${trackingToken}` },
  }),
  patchBusiness: (id, body) => apiRequest(`/admin/businesses/${id}`, {method:"PATCH",body:JSON.stringify(body)}),
  patchOrder: (order, body) => apiRequest(`/${order.kind === "request" ? "requests" : "orders"}/${order.id}/status`, {method:"PATCH",body:JSON.stringify(body)}),
  createItem: (body) => apiRequest("/admin/items", {method:"POST",body:JSON.stringify(body)}),
  createCategory: (businessId, name) => apiRequest(`/admin/businesses/${encodeURIComponent(businessId)}/categories`, {
    method: "POST", body: JSON.stringify({ name }),
  }),
  renameCategory: (businessId, categoryId, name) => apiRequest(`/admin/businesses/${businessId}/categories/${categoryId}`, {
    method: "PATCH", body: JSON.stringify({ name }),
  }),
  deleteCategory: (businessId, categoryId) => apiRequest(`/admin/businesses/${businessId}/categories/${categoryId}`, { method: "DELETE" }),
  patchItem: (id,body) => apiRequest(`/admin/items/${id}`, {method:"PATCH",body:JSON.stringify(body)}),
  deleteItem: (id) => apiRequest(`/admin/items/${id}`, {method:"DELETE"}),
  mockPayment: (body) => apiRequest("/payments/mock", {method:"POST",body:JSON.stringify(body)}),
};
