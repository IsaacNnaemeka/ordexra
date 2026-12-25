import assert from "node:assert/strict";
import test from "node:test";
import { browseListings, cartLines } from "../src/storefront/browse.js";

test("published listings support search, category filters and stable sorts", () => {
  const items = [{ name: "Canvas Tote", cat: "Accessories", price: 700 },
    { name: "Leather Bag", cat: "Accessories", details: "Brown leather", price: 1200 },
    { name: "Fitting", description: "Bag adjustment", price: null }];
  assert.deepEqual(browseListings(items, { search: "BROWN bag", category: "Accessories" }), [items[1]]);
  assert.deepEqual(browseListings(items, { sort: "price-high" }), [items[1], items[0], items[2]]);
  assert.deepEqual(browseListings(items, { sort: "name" }), [items[0], items[2], items[1]]);
  assert.deepEqual(cartLines([{ id: 8, quantity: 2, options: ["Gift wrap"], note: "", price: 1 }]),
    [{ id: 8, quantity: 2, options: ["Gift wrap"], note: "" }]);
});
