import assert from "node:assert/strict";
import { once } from "node:events";
import test from "node:test";
import { PGlite } from "@electric-sql/pglite";
import { createApp } from "../server/app.js";
import { readConfig } from "../server/config.js";
import { migrate } from "../server/migrate.js";

test("manual orders use the owner's catalogue, persist once, and move through the live board", async (t) => {
  const db = await PGlite.create();
  t.after(() => db.close());
  await migrate(db);
  const { app } = createApp(db, readConfig({}));
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => new Promise(resolve => { server.close(resolve); server.closeAllConnections(); }));
  const base = `http://127.0.0.1:${server.address().port}/api`;
  const request = (path, { method = "GET", body, cookie } = {}) => fetch(base + path, {
    method, body: JSON.stringify(body), signal: AbortSignal.timeout(12000),
    headers: { "Content-Type": "application/json", "X-Ordexra-Request": "1", ...(cookie ? { Cookie: cookie } : {}) },
  });

  async function signup(number, label) {
    const response = await request("/businesses", { method: "POST", body: {
      requestId: number.repeat(32), businessType: "Food and drink", name: label, ownerName: "Test Owner",
      email: `manual-${number}@example.test`, phone: "+2348000000000", password: "test password only",
    } });
    assert.equal(response.status, 201);
    const cookie = response.headers.get("set-cookie").split(";")[0];
    const { slug } = await response.json();
    const business = await (await request(`/businesses/${slug}`)).json();
    return { ...business, cookie };
  }

  const owner = await signup("1", "Manual Orders Fixture");
  const other = await signup("2", "Other Business Fixture");
  assert.ok(owner.stations.includes("Table"));
  const categoryPath = `/admin/businesses/${owner.id}/categories`;
  const createCategory = (name, cookie) => request(categoryPath, { method: "POST", cookie, body: { name } });
  assert.equal((await createCategory("Meals", other.cookie)).status, 403);
  assert.equal((await createCategory(" ", owner.cookie)).status, 400);
  const category = await createCategory(" Meals ", owner.cookie);
  assert.equal(category.status, 201);
  const savedCategory = await category.json();
  assert.equal(savedCategory.name, "Meals");
  assert.equal((await createCategory("meals", owner.cookie)).status, 409);
  const refreshed = await (await request(`/admin/businesses/${owner.id}`, { cookie: owner.cookie })).json();
  assert.deepEqual(refreshed.categories, [savedCategory]);
  const otherProfile = await (await request(`/admin/businesses/${other.id}`, { cookie: other.cookie })).json();
  assert.deepEqual(otherProfile.categories, []);
  async function addItem(business) {
    const response = await request("/admin/items", { method: "POST", cookie: business.cookie, body: {
      businessId: business.id, name: "Jollof rice", price: 2500, stock: 5, cat: "meals", addons: ["Pepper"],
    } });
    assert.equal(response.status, 201);
    return response.json();
  }
  const item = await addItem(owner);
  assert.equal(item.cat, savedCategory.name);
  const otherItem = await addItem(other);
  const manageCategory = (method, business, categoryId, name) => request(
    `/admin/businesses/${business.id}/categories/${categoryId}`,
    { method, cookie: business.cookie, body: name === undefined ? undefined : { name } },
  );
  const ownerCatalogue = async () => (await request(`/businesses/${owner.slug}/catalogue`)).json();
  assert.equal((await manageCategory("PATCH", other, savedCategory.id, "Lunch")).status, 404);
  assert.equal((await manageCategory("DELETE", other, savedCategory.id)).status, 404);
  assert.equal((await createCategory("Snacks", owner.cookie)).status, 201);
  assert.equal((await manageCategory("PATCH", owner, savedCategory.id, "snacks")).status, 409);
  const renamed = await manageCategory("PATCH", owner, savedCategory.id, "Lunch");
  assert.equal(renamed.status, 200);
  assert.deepEqual(await renamed.json(), { id: savedCategory.id, name: "Lunch" });
  assert.equal((await ownerCatalogue()).find(entry => entry.id === item.id).cat, "Lunch");
  assert.equal((await manageCategory("DELETE", owner, savedCategory.id)).status, 204);
  assert.equal((await manageCategory("DELETE", owner, savedCategory.id)).status, 404);
  const preserved = (await ownerCatalogue()).find(entry => entry.id === item.id);
  assert.deepEqual(preserved, { ...item, categoryId: null, cat: "Other" });
  const payload = {
    businessId: owner.id, submissionKey: "a".repeat(64), customerName: "Walk-in guest", locationLabel: "Table 4",
    station: "Kitchen", notes: "Serve together", items: [{ id: item.id, quantity: 2, options: ["Pepper"], price: 1 }], total: 2,
  };
  const place = (body, cookie) => request("/admin/orders", { method: "POST", body, cookie });

  assert.equal((await place(payload)).status, 401);
  assert.equal((await place(payload, other.cookie)).status, 403);
  assert.equal((await place({ ...payload, items: [{ id: otherItem.id, quantity: 2 }] }, owner.cookie)).status, 409);
  assert.equal((await place({ ...payload, items: [{ id: item.id, quantity: 6 }] }, owner.cookie)).status, 409);
  const results = await Promise.all([place(payload, owner.cookie), place(payload, owner.cookie)]);
  assert.deepEqual(results.map(response => response.status).sort(), [200, 201]);
  const [order, repeat] = await Promise.all(results.map(response => response.json()));
  assert.equal(order.id, repeat.id);
  assert.equal(order.status, "new");
  assert.equal(order.pay, "unpaid");
  assert.equal(order.total, 5000);
  assert.equal(order.loc, "Table 4");
  assert.equal(order.customerName, "Walk-in guest");
  assert.deepEqual(order.items, ["2× Jollof rice · Pepper"]);
  const list = await (await request(`/admin/orders?businessId=${owner.id}`, { cookie: owner.cookie })).json();
  assert.equal(list.length, 1);

  const status = (id, value) => request(`/orders/${id}/status`, { method: "PATCH", cookie: owner.cookie, body: { status: value } });
  assert.equal((await status(order.id, "ready")).status, 409);
  for (const stage of ["preparing", "ready", "done"]) {
    const result = await status(order.id, stage);
    assert.equal(result.status, 200);
    assert.equal((await result.json()).status, stage);
  }
  const cancelled = await (await place({ ...payload, submissionKey: "b".repeat(64) }, owner.cookie)).json();
  assert.equal((await status(cancelled.id, "cancelled")).status, 200);
  assert.equal((await status(cancelled.id, "cancelled")).status, 200);
  const catalogue = await (await request(`/businesses/${owner.slug}/catalogue`)).json();
  assert.equal(catalogue[0].stock, 3);

  const tableOrder = await request("/orders", { method: "POST", body: {
    businessSlug: owner.slug, locationLabel: "Table 5", items: [{ id: item.id, quantity: 1 }],
  } });
  assert.equal(tableOrder.status, 201);
  const tableOrderId = (await tableOrder.json()).id;
  const serviceIds = new Map();
  for (const locationLabel of ["Table 5", "Counter"]) {
    const service = await request("/requests", { method: "POST", body: {
      businessSlug: owner.slug, service: "Call waiter", locationLabel,
    } });
    assert.equal(service.status, 201);
    serviceIds.set(locationLabel, (await service.json()).id);
  }
  const records = await (await request(`/admin/orders?businessId=${owner.id}`, { cookie: owner.cookie })).json();
  assert.equal(records.find(record => record.kind === "order" && record.id === tableOrderId).station, "Table");
  assert.equal(records.find(record => record.kind === "request" && record.id === serviceIds.get("Table 5")).station, "Table");
  assert.equal(records.find(record => record.kind === "request" && record.id === serviceIds.get("Counter")).station, "Counter");
  const manualTable = await place({ ...payload, submissionKey: "c".repeat(64), station: "Table" }, owner.cookie);
  assert.equal(manualTable.status, 201);
  assert.equal((await manualTable.json()).station, "Table");

  const stages = ["new", "preparing", "ready", "done"];
  for (const [index, stage] of stages.entries()) {
    const { id } = await (await request("/requests", { method: "POST", body: {
      businessSlug: owner.slug, service: "Request bill", locationLabel: "Table 6",
    } })).json();
    const patch = (body) => request(`/requests/${id}/status`, { method: "PATCH", cookie: owner.cookie, body });
    for (const next of stages.slice(1, index + 1)) {
      assert.equal((await patch({ status: next })).status, 200);
    }
    const paid = await patch({ paymentStatus: "paid" });
    assert.equal(paid.status, 200);
    const result = await paid.json();
    assert.equal(result.pay, "paid");
    assert.equal(result.status, stage);
  }
});
