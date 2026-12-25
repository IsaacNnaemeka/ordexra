import { itemView, one } from "./db.js";
import { bool, integer, invalid, string, strings } from "./validation.js";

const fields = ["name", "price", "image", "stock", "sold", "addons", "details", "cat"];

function imageUrl(input) {
  const jpegPrefix = "data:image/jpeg;base64,";
  if (typeof input === "string" && input.startsWith(jpegPrefix)) {
    const encoded = input.slice(jpegPrefix.length);
    if (encoded.length > 48 * 1024 || !/^[A-Za-z0-9+/]+={0,2}$/.test(encoded)) invalid("Invalid catalogue photo.");
    const bytes = Buffer.from(encoded, "base64");
    if (bytes.length < 5 || bytes.toString("base64") !== encoded ||
        bytes[0] !== 0xff || bytes[1] !== 0xd8 || bytes[2] !== 0xff ||
        bytes.at(-2) !== 0xff || bytes.at(-1) !== 0xd9) invalid("Invalid catalogue photo.");
    return input;
  }
  const value = string(input, "image URL", 2048);
  if (!value) return null;
  if (/^\/(?![\/\\])[a-z0-9/_\-.]+$/i.test(value)) return value;
  try {
    const url = new URL(value);
    if (url.protocol === "https:" && !url.username && !url.password) return url.href;
  } catch {}
  invalid("Use an HTTPS image URL or a local asset path.");
}

export function itemFields(body, create) {
  const out = {};
  const validators = {
    name: (value) => string(value, "item name", 120, true),
    price: (value) => integer(value, "price", 0, 100000000),
    image: imageUrl,
    stock: (value) => value == null ? null : integer(value, "stock", 0, 1000000),
    sold: (value) => bool(value, "sold out flag"),
    addons: (value) => JSON.stringify(strings(value, "add-on", 20, 100)),
    details: (value) => string(value, "item details", 2000),
    cat: (value) => string(value, "category", 120, true),
  };
  const defaults = { price: 0, image: null, stock: null, sold: false, addons: [], details: null, cat: "Other" };
  for (const key of fields) {
    if (create || Object.hasOwn(body, key)) out[key] = validators[key](Object.hasOwn(body, key) ? body[key] : defaults[key]);
  }
  if (!Object.keys(out).length) invalid("Supply an item field to update.");
  return out;
}

export async function writeItem(client, businessId, input, item = null) {
  const { cat, ...values } = input;
  if (cat) {
    const category = await one(client, "SELECT id FROM categories WHERE business_id = $1 AND name = $2 ORDER BY id LIMIT 1", [businessId, cat]) ||
      await one(client, "INSERT INTO categories (business_id, name) VALUES ($1, $2) RETURNING id", [businessId, cat]);
    values.category_id = category.id;
  }
  if (Object.hasOwn(values, "sold")) {
    values.is_sold = values.sold;
    delete values.sold;
  }
  const columns = Object.keys(values);
  const parameters = Object.values(values);
  const saved = item
    ? await one(client, `UPDATE items SET ${columns.map((column, index) => `${column} = $${index + 3}`).join(", ")}
        WHERE id = $1 AND business_id = $2 RETURNING *`, [item.id, businessId, ...parameters])
    : await one(client, `INSERT INTO items (business_id, ${columns.join(", ")})
        VALUES ($1, ${columns.map((_, index) => `$${index + 2}`).join(", ")}) RETURNING *`, [businessId, ...parameters]);
  const category = cat || (saved.category_id && (await one(client, "SELECT name FROM categories WHERE id = $1 AND business_id = $2", [saved.category_id, businessId]))?.name);
  return itemView({ ...saved, cat: category });
}
