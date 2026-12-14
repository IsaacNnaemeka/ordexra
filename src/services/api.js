export async function apiRequest(path, options = {}) {
  const requestOptions = {
    headers: { "Content-Type": "application/json", ...(options.headers || {}) }, ...options,
  };
  const configuredBase = import.meta.env.VITE_API_URL?.replace(/\/$/, "");
  let response = await fetch(`${configuredBase || "/api"}${path}`, requestOptions);
  if (response.status === 204) return null;
  let contentType = response.headers.get("content-type") || "";
  if (!configuredBase && !contentType.includes("application/json")) {
    const directBase = `${window.location.protocol}//${window.location.hostname}:3001/api`;
    response = await fetch(`${directBase}${path}`, requestOptions);
    if (response.status === 204) return null;
    contentType = response.headers.get("content-type") || "";
  }
  if (!contentType.includes("application/json")) {
    throw new Error(
      "The ScanServe API is not running. Stop the current dev server and run `npm run dev:all`, then reload this page.",
    );
  }
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw Object.assign(new Error(body.error || `Request failed (${response.status})`), { status: response.status });
  }
  return response.json();
}

export const api = {
  registerBusiness: (body) => apiRequest("/businesses", { method: "POST", body: JSON.stringify(body) }),
  login: (body) => apiRequest("/auth/login", { method: "POST", body: JSON.stringify(body) }),
  logout: () => apiRequest("/auth/logout", { method: "POST" }),
  business: (slug) => apiRequest(`/businesses/${encodeURIComponent(slug)}`),
  catalogue: (slug) => apiRequest(`/businesses/${encodeURIComponent(slug)}/catalogue`),
  adminOrders: (id) => apiRequest(`/admin/orders?businessId=${encodeURIComponent(id)}`),
  adminRequests: (id) => apiRequest(`/admin/requests?businessId=${encodeURIComponent(id)}`),
  createOrder: (body) => apiRequest("/orders", {method:"POST",body:JSON.stringify(body)}),
  createRequest: (body) => apiRequest("/requests", {method:"POST",body:JSON.stringify(body)}),
  record: (id, kind="order") => apiRequest(`/${kind === "request" ? "requests" : "orders"}/${id}`),
  patchBusiness: (id, body) => apiRequest(`/admin/businesses/${id}`, {method:"PATCH",body:JSON.stringify(body)}),
  patchOrder: (order, body) => apiRequest(`/${order.kind === "request" ? "requests" : "orders"}/${order.id}/status`, {method:"PATCH",body:JSON.stringify(body)}),
  createItem: (body) => apiRequest("/admin/items", {method:"POST",body:JSON.stringify(body)}),
  patchItem: (id,body) => apiRequest(`/admin/items/${id}`, {method:"PATCH",body:JSON.stringify(body)}),
  deleteItem: (id) => apiRequest(`/admin/items/${id}`, {method:"DELETE"}),
  mockPayment: (body) => apiRequest("/payments/mock", {method:"POST",body:JSON.stringify(body)}),
};
