import assert from "node:assert/strict";
import { once } from "node:events";
import test from "node:test";
import { PGlite } from "@electric-sql/pglite";
import { createApp } from "../server/app.js";
import { readConfig } from "../server/config.js";
import { migrate } from "../server/migrate.js";

test("merchant-owned storefronts save, publish and restore without leaking drafts or assets", async t => {
  const db = await PGlite.create();
  await migrate(db);
  const { app } = createApp(db, readConfig({ ENABLE_LOCAL_DEMOS: "true" }));
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(async () => {
    await new Promise(resolve => { server.close(resolve); server.closeAllConnections(); });
    await db.close();
  });
  const base = "http://127.0.0.1:" + server.address().port + "/api";
  const password = "fixture password only";

  async function call(path, { body, cookie, method = body ? "POST" : "GET", status = 200, headers } = {}) {
    const response = await fetch(base + path, {
      method, body: JSON.stringify(body), signal: AbortSignal.timeout(12000),
      headers: { "Content-Type": "application/json", "X-Ordexra-Request": "1", ...(cookie ? { Cookie: cookie } : {}), ...headers },
    });
    const data = response.status === 204 ? null : await response.json();
    assert.ok([status].flat().includes(response.status), path + " status " + response.status + " " + JSON.stringify(data));
    return { data, status: response.status, cookie: response.headers.get("set-cookie")?.split(";")[0] };
  }
  const get = async (path, options) => (await call(path, options)).data;

  async function signup(n) {
    const email = "storefront-" + n + "@example.test";
    const registered = await call("/businesses", { status: 201, body: {
      requestId: String(n).repeat(32), businessType: "Food and drink", name: "Fixture " + n, ownerName: "Test Merchant",
      email, phone: "+2348000000000", password,
    } });
    const slug = registered.data.slug;
    return { email, slug, cookie: registered.cookie, route: "/admin/storefronts/" + slug };
  }
  const a = await signup(1), b = await signup(2);
  const write = (merchant, action, body, status = 200) => get(merchant.route + "/" + action, { body, status, cookie: merchant.cookie });
  await db.query("INSERT INTO businesses (slug,name,type,is_demo) VALUES ('seeded-fixture','Seeded','restaurant',true)");
  await get("/businesses/seeded-fixture");
  await get("/admin/storefronts/seeded-fixture", { status: 401 });
  await get("/admin/storefronts/seeded-fixture/create", { status: 401, body: { slug: "seeded-fixture" } });
  await get(a.route, { status: 401 });
  await get(b.route, { cookie: a.cookie, status: 404 });
  await get("/admin/storefronts/unknown", { cookie: a.cookie, status: 404 });
  await get("/admin/storefronts/bad_slug", { cookie: a.cookie, status: 400 });
  await get("/storefronts/bad_slug", { status: 400 });

  const initial = await get(a.route, { cookie: a.cookie });
  assert.equal(initial.store, null);
  assert.equal(initial.defaults.template, "restaurant");
  let sa = await write(a, "create", { slug: "garden-shop" }, 201);
  await write(b, "create", { slug: "garden-shop" }, 409);
  const sb = await write(b, "create", { slug: "second-shop", template: "hotels" }, 201);
  assert.equal(sb.store.draft.template, "hotels");
  assert.deepEqual(await get(b.route + "/slug?value=garden-shop", { cookie: b.cookie }), { available: false });
  await get("/storefronts/garden-shop", { status: 404 });
  for (const action of ["save", "slug", "publish", "restore", "unpublish", "media"]) {
    await get(b.route + "/" + action, { cookie: a.cookie, body: {}, status: 404 });
  }

  const media = await write(a, "media", { url: "https://example.test/cover.webp", kind: "cover", label: "Cover" }, 201);
  const otherMedia = await write(b, "media", { url: "https://example.test/other.webp", kind: "logo", label: "Other" }, 201);
  await write(a, "media", { url: "javascript:alert(1)", kind: "logo", label: "Invalid" }, 400);
  await get(a.route + "/media/" + otherMedia.id, { cookie: a.cookie, method: "DELETE", status: 404 });
  await get(b.route + "/media/" + otherMedia.id, { cookie: a.cookie, method: "DELETE", status: 404 });
  assert.equal((await get(b.route, { cookie: b.cookie })).media.length, 1);
  await write(a, "save", { revision: 1, draft: { ...sa.store.draft, branding: { accent: "#123abc", cover: otherMedia.id } } }, 400);
  await get(b.route + "/media/" + otherMedia.id, { cookie: b.cookie, method: "DELETE", status: 204 });

  const item = await get("/admin/items", { cookie: a.cookie, status: 201,
    body: { businessSlug: a.slug, name: "Rice", cat: "Meals", price: 3200, stock: 4 } });
  const foreign = await get("/admin/items", { cookie: b.cookie, status: 201,
    body: { businessSlug: b.slug, name: "Other item", cat: "Meals", price: 2900, stock: 4 } });
  await db.query("UPDATE businesses SET services = $2 WHERE slug = $1", [a.slug, JSON.stringify([{id:"pickup-help",title:"Pickup help",price:0}])]);
  const draft = { ...sa.store.draft, name: "Garden Store", template: "fashion-beauty",
    branding: { accent: "#123abc", logo: null, favicon: null, cover: media.id },
    navigation: [{ key: "hero", label: "Home" }], footer: "Come visit", seo: { title: "Garden", description: "Local business" },
    contact: { email: "shop@example.test", location: "Garden market", social: "https://example.test/profile" },
    commerce: { pickup: true, delivery: true, deliveryFee: 800, dineIn: false },
    sections: [{ key: "hero", type: "hero", title: "Welcome", text: "Garden goods", visible: true },
      { key: "products", type: "products", visible: true },
      { key: "services", type: "services", visible: true },
      { key: "contact", type: "contact", visible: true },
      { key: "hidden", type: "text", text: "Private section", visible: false }],
    products: [item.id], services: ["pickup-help"],
  };
  await write(a, "save", { revision: 1, draft: { ...draft, products: [foreign.id] } }, 400);
  await write(a, "save", { revision: 1, draft: { ...draft, services: ["unknown"] } }, 400);
  sa = await write(a, "save", { revision: 1, draft });
  assert.equal(sa.store.revision, 2);
  assert.equal(sa.store.draft.template, "fashion-beauty");
  assert.equal(sa.store.draft.branding.cover, media.id);
  assert.equal(sa.store.draft.sections[0].text, "Garden goods");
  await write(a, "save", { revision: 1, draft }, 409);
  await get("/storefronts/garden-shop", { status: 404 });

  sa = await write(a, "publish", { revision: 2, activeVersion: null });
  assert.equal(sa.store.activeVersion, 1);
  const live = await get("/storefronts/garden-shop");
  assert.equal(live.name, "Garden Store");
  assert.equal(live.branding.cover, media.url);
  assert.equal(live.contact.location, "Garden market");
  assert.equal(live.products[0].price, 3200);
  assert.equal(live.products[0].stock, undefined);
  assert.deepEqual(live.services.map(service => service.name), ["Pickup help"]);
  assert.ok(!JSON.stringify(live).includes("Private section"));
  assert.ok(!Object.hasOwn(live, "draft"));
  await get(a.route + "/media/" + media.id, { cookie: a.cookie, method: "DELETE", status: 409 });
  assert.equal((await get("/businesses/" + a.slug + "/catalogue"))[0].id, item.id);
  const order = await get("/orders", { status: 201, body: {
    businessSlug: a.slug, locationLabel: "Table 3", items: [{ id: item.id, quantity: 1 }], paymentMethod: "Pay later",
  } });
  assert.equal(order.total, 3200);
  await get("/orders/" + order.id, { status: 404 });
  const tracked = await get("/orders/" + order.id, { headers: { Authorization: "Bearer " + order.trackingToken } });
  assert.equal(tracked.status, "new");
  const request = await get("/requests", { status: 201, body: { businessSlug: a.slug, service: "Pickup help" } });
  assert.equal((await get("/requests/" + request.id, { headers: { Authorization: "Bearer " + request.trackingToken } })).kind, "request");
  await get("/admin/items/" + item.id, { method: "PATCH", cookie: a.cookie, body: { sold: true } });
  assert.deepEqual((await get("/storefronts/garden-shop")).products, []);
  await get("/admin/items/" + item.id, { method: "PATCH", cookie: a.cookie, body: { sold: false, price: 3300 } });
  assert.equal((await get("/storefronts/garden-shop")).products[0].price, 3300);

  sa = await write(a, "save", { revision: 2, draft: { ...sa.store.draft, name: "Draft only" } });
  assert.equal((await get("/storefronts/garden-shop")).name, "Garden Store");
  await get("/auth/logout", { cookie: a.cookie, body: {}, status: 204 });
  await get(a.route, { cookie: a.cookie, status: 401 });
  a.cookie = (await call("/auth/login", { body: { email: a.email, password } })).cookie;
  assert.equal((await get(a.route, { cookie: a.cookie })).store.draft.name, "Draft only");

  const invalid = await write(a, "save", { revision: 3, draft: { ...sa.store.draft, sections: [] , navigation: [] } });
  await write(a, "publish", { revision: invalid.store.revision, activeVersion: 1 }, 400);
  assert.equal((await get("/storefronts/garden-shop")).name, "Garden Store");
  await write(b, "restore", { revision: 1, version: 1 }, 404);
  sa = await write(a, "restore", { revision: invalid.store.revision, version: 1 });
  assert.equal(sa.store.draft.name, "Garden Store");
  assert.equal(sa.store.activeVersion, 1);
  sa = await write(a, "publish", { revision: sa.store.revision, activeVersion: 1 });
  assert.equal(sa.store.activeVersion, 2);
  assert.deepEqual(sa.versions.map(row => row.version), [2, 1]);
  await write(a, "slug", { currentSlug: "garden-shop", slug: "second-shop" }, 409);
  sa = await write(a, "slug", { currentSlug: "garden-shop", slug: "garden-renamed" });
  await get("/storefronts/garden-shop", { status: 404 });
  assert.equal((await get("/storefronts/garden-renamed")).customerPath, "/s/" + a.slug);
  const checkout = "/storefronts/garden-renamed";
  const basket = { fulfilment: "delivery", items: [{ id: item.id, quantity: 2, price: 1 }] };
  assert.deepEqual(await get(checkout + "/quote", { body: { ...basket, total: 1, fee: 0 } }),
    { fulfilment: "delivery", subtotal: 6600, fee: 800, total: 7400 });
  await get(checkout + "/quote", { body: { ...basket, items: [{ id: foreign.id, quantity: 1 }] }, status: 409 });
  const checkoutBody = { ...basket, customerName: "Fixture Guest", customerEmail: "buyer@example.test", customerPhone: "+2348000000000",
    address: "Road 1", submissionKey: "a".repeat(64), expectedTotal: 7400, paymentStatus: "paid" };
  await get(checkout + "/orders", { body: { ...checkoutBody, expectedTotal: 1 }, status: 409 });
  await get(checkout + "/orders", { body: { ...checkoutBody, address: "" }, status: 400 });
  await get(checkout + "/orders", { body: { ...checkoutBody, paymentMethod: "Test card" }, status: 400 });
  const place = () => call(checkout + "/orders", { body: checkoutBody, status: [200, 201] });
  const [firstSale, replay] = await Promise.all([place(), place()]);
  assert.deepEqual([firstSale.status, replay.status].sort(), [200, 201]);
  const sale = firstSale.data;
  assert.deepEqual(sale, replay.data);
  assert.equal(sale.pay, "unpaid");
  assert.equal(sale.total, 7400);
  assert.equal((await get("/businesses/" + a.slug + "/catalogue"))[0].stock, 1);
  await get(checkout + "/orders", { body: { ...checkoutBody, address: "Different address" }, status: 409 });
  const publicOrder = await get("/orders/" + sale.id, { headers: { Authorization: "Bearer " + sale.trackingToken } });
  assert.equal(publicOrder.customerEmail, undefined);
  const merchantOrders = await get("/admin/orders?slug=" + a.slug, { cookie: a.cookie });
  assert.equal(merchantOrders.find(order => order.id === sale.id && order.kind === "order").deliveryAddress, "Road 1");
  await get("/admin/orders?slug=" + a.slug, { cookie: b.cookie, status: 403 });
  sa = await write(a, "unpublish", { revision: sa.store.revision, activeVersion: 2 });
  assert.equal(sa.store.activeVersion, null);
  await get("/storefronts/garden-renamed", { status: 404 });
  await get(checkout + "/quote", { body: basket, status: 404 });
  assert.deepEqual(sa.history.map(row => row.action), ["unpublish", "rename", "publish", "restore", "publish"]);
  assert.equal((await get("/businesses/" + a.slug)).slug, a.slug);
});
