import assert from "node:assert/strict";
import { once } from "node:events";
import test from "node:test";
import { PGlite } from "@electric-sql/pglite";
import { createApp } from "../server/app.js";
import { digest } from "../server/auth.js";
import { readConfig } from "../server/config.js";
import { migrate } from "../server/migrate.js";

test("password recovery protects accounts and consumes each link once", async (t) => {
  const db = await PGlite.create();
  t.after(() => db.close());
  await migrate(db);
  const origin = "http://127.0.0.1:5174";
  const messages = [];
  const { app } = createApp(db, readConfig({ FRONTEND_ORIGINS: origin }), {
    delivery: { origin, send: async (message) => { messages.push(message); } },
  });
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => new Promise((resolve) => { server.close(resolve); server.closeAllConnections(); }));
  const base = `http://127.0.0.1:${server.address().port}/api`;

  const post = (path, body, headers = {}) => fetch(base + path, {
    method: "POST", body: JSON.stringify(body), signal: AbortSignal.timeout(12000),
    headers: { "Content-Type": "application/json", "X-Ordexra-Request": "1", Origin: origin, ...headers },
  });
  const signup = {
    requestId: "1".repeat(32), businessType: "Food and drink", name: "Example Market", ownerName: "Example Owner",
    email: "fixture@example.test", phone: "+2348000000000", password: "original test password",
  };
  const second = { ...signup, requestId: "2".repeat(32), name: "Second Market", password: "second test password" };
  const created = await post("/businesses", signup);
  assert.equal(created.status, 201);
  const cookie = created.headers.get("set-cookie").split(";")[0];
  const slug = (await created.json()).slug;
  assert.equal((await post("/businesses", second)).status, 201);

  const request = (email, headers) => post("/auth/forgot-password", { email }, headers);
  assert.equal((await request(signup.email, { "X-Ordexra-Request": "0" })).status, 403);
  const unknown = await request("missing@example.test");
  const known = await request(signup.email);
  assert.equal(unknown.status, 202);
  assert.equal(known.status, 202);
  assert.deepEqual(await known.json(), await unknown.json());

  for (let attempt = 0; attempt < 60 && !messages.length; attempt++) {
    await new Promise((resolve) => setTimeout(resolve, 25));
  }
  assert.equal(messages.length, 1);
  assert.equal(messages[0].to, signup.email);
  assert.match(messages[0].text, /Example Market/);
  assert.match(messages[0].text, /Second Market/);
  const urls = messages[0].text.match(/http[^\s]+/g).map(link => new URL(link));
  assert.equal(urls.length, 2);
  assert.equal(urls[0].origin, origin);
  assert.equal(urls[0].search, "");
  const [firstToken, secondToken] = urls.map(link => new URLSearchParams(link.hash.slice(1)).get("token"));
  const stored = (await db.query("SELECT token_hash FROM password_reset_tokens")).rows.map(row => row.token_hash);
  assert.ok(stored.includes(digest(firstToken)));
  assert.ok(!stored.includes(firstToken));
  assert.equal((await request(signup.email)).status, 202);

  const check = (token) => post("/auth/reset-password/check", { token });
  assert.equal((await check(firstToken)).status, 204);
  assert.equal((await check("a".repeat(64))).status, 400);
  const newPassword = "replacement test password";
  const reset = () => post("/auth/reset-password", { token: firstToken, password: newPassword });
  const attempts = await Promise.all([reset(), reset()]);
  assert.deepEqual(attempts.map(response => response.status).sort(), [204, 400]);
  assert.equal((await check(firstToken)).status, 400);
  assert.equal((await check(secondToken)).status, 204);
  await db.query("UPDATE password_reset_tokens SET expires_at = now() - interval '1 second' WHERE token_hash = $1", [digest(secondToken)]);
  assert.equal((await post("/auth/reset-password", { token: secondToken, password: newPassword })).status, 400);

  const admin = await fetch(base + `/admin/orders?slug=${slug}`, { headers: { Cookie: cookie } });
  assert.equal(admin.status, 401);
  const login = (password) => post("/auth/login", { email: signup.email, password });
  assert.equal((await login(signup.password)).status, 401);
  assert.equal((await login(second.password)).status, 200);
  assert.equal((await login(newPassword)).status, 200);
});

test("production recovery rejects local capture and requires an allowlisted HTTPS origin for email", () => {
  const production = { NODE_ENV: "production", FRONTEND_ORIGINS: "https://ordexra.example" };
  assert.throws(() => readConfig({ ...production, PASSWORD_RESET_OUTBOX: "test.jsonl" }), /local testing/);
  assert.throws(() => readConfig({
    ...production, RESEND_API_KEY: "fixture", PASSWORD_RESET_FROM: "fixture@example.test", PASSWORD_RESET_ORIGIN: "https://other.example",
  }), /in FRONTEND_ORIGINS/);
});
