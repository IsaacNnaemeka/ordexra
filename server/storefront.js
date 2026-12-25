import { catalogueView, json, one } from "./db.js";
import { HttpError, bool, choice, id, integer, invalid, object, slug, string, strings } from "./validation.js";
import { defaultCommerce, emptyContact, mediaKinds, physicalStoreTemplates, storefrontDefaults, storefrontSections, storefrontTemplates } from "../shared/storefront.js";

const unavailable = () => new HttpError(404, "Storefront not found.");
const conflict = message => Object.assign(new HttpError(409, message), { code: "STOREFRONT_CONFLICT" });
const safeText = (value, name, max) => string(value, name, max) || "";
const nullableId = value => value == null ? null : id(value, "image reference");
const sectionKey = value => {
  const key = string(value, "section key", 64, true);
  if (!/^[a-z0-9-]+$/.test(key)) invalid("Invalid section key.");
  return key;
};

function externalImage(value) {
  const input = string(value, "image URL", 2048, true);
  try {
    const url = new URL(input);
    if (url.protocol === "https:" && !url.username && !url.password && url.href.length <= 2048) return url.href;
  } catch {}
  invalid("Use a public HTTPS image URL.");
}

export function validateDraft(input) {
  const body = object(input, "Draft");
  const branding = object(body.branding, "Branding");
  const seo = object(body.seo, "SEO");
  const layout = object(body.layout, "Layout");
  const contact = validateContact(body.contact);
  const commerce = body.commerce == null ? defaultCommerce : object(body.commerce, "Checkout settings");
  if (!Array.isArray(body.sections) || body.sections.length > 24 || !Array.isArray(body.navigation) || body.navigation.length > 12) {
    invalid("Use up to 24 sections and 12 navigation links.");
  }
  if (!Array.isArray(body.products) || body.products.length > 400) invalid("Select up to 400 catalogue products.");
  const accent = string(branding.accent, "accent colour", 7, true);
  if (!/^#[0-9a-f]{6}$/i.test(accent)) invalid("Use a six-digit hex accent colour.");
  const sections = body.sections.map(value => {
    const block = object(value, "Section");
    return {
      key: sectionKey(block.key), type: choice(block.type, Object.keys(storefrontSections), "section type"),
      title: safeText(block.title, "section title", 120), text: safeText(block.text, "section text", 1600),
      visible: Boolean(bool(block.visible, "section visibility")), image: nullableId(block.image),
    };
  });
  const keys = new Set(sections.map(block => block.key));
  if (keys.size !== sections.length) invalid("Each section must have a unique key.");
  const navigation = body.navigation.map(value => {
    const link = object(value, "Navigation link");
    const key = sectionKey(link.key);
    if (!keys.has(key)) invalid("Navigation links must point to an existing section.");
    return { key, label: string(link.label, "navigation label", 60, true) };
  });
  return {
    name: string(body.name, "storefront name", 120, true),
    template: choice(body.template, Object.keys(storefrontTemplates), "template"),
    branding: { accent, logo: nullableId(branding.logo), favicon: nullableId(branding.favicon), cover: nullableId(branding.cover) },
    sections, navigation, contact, footer: safeText(body.footer, "footer", 600),
    commerce: { pickup: Boolean(bool(commerce.pickup, "pickup")), delivery: Boolean(bool(commerce.delivery, "delivery")),
      deliveryFee: integer(commerce.deliveryFee, "delivery fee", 0, 1000000), dineIn: Boolean(bool(commerce.dineIn, "dine-in")) },
    seo: { title: safeText(seo.title, "page title", 120), description: safeText(seo.description, "page description", 320) },
    layout: { density: choice(layout.density, ["compact", "comfortable"], "density"), theme: choice(layout.theme, ["light", "dark"], "theme") },
    products: [...new Set(body.products.map(value => id(value, "catalogue product")))],
    services: [...new Set(strings(body.services, "service key", 100, 140))],
  };
}

function validateContact(input) {
  if (input == null) return { ...emptyContact };
  const value = object(input, "Public contact");
  const phone = safeText(value.phone, "public phone", 35);
  const email = safeText(value.email, "public email", 254);
  const whatsapp = safeText(value.whatsapp, "WhatsApp phone", 16);
  const social = safeText(value.social, "social URL", 2048);
  if (phone && !/^\+?[\d ().-]{7,35}$/.test(phone)) invalid("Enter a valid public phone number.");
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) invalid("Enter a valid public email.");
  if (whatsapp && !/^\+?[1-9]\d{6,14}$/.test(whatsapp)) invalid("Use an international WhatsApp number.");
  return { phone, email, whatsapp, social: social ? externalImage(social) : "", location: safeText(value.location, "location", 240) };
}

function serviceList(business) {
  const values = json(business.services);
  if (!Array.isArray(values)) return [];
  const eligible = new Map();
  for (const service of values) {
    const name = service?.title || service?.name;
    if (typeof name !== "string" || !name.trim()) continue;
    const key = typeof service.id === "string" && service.id ? service.id : name;
    eligible.set(key, { key, name, description: service.copy || service.description || "", duration: service.duration || "",
      price: typeof service.price === "number" ? service.price : null });
  }
  return [...eligible.values()];
}

const mediaIds = draft => [draft.branding.logo, draft.branding.favicon, draft.branding.cover, ...draft.sections.map(block => block.image)].filter(value => value != null);

async function findMedia(db, businessId, draft) {
  const ids = [...new Set(mediaIds(draft))];
  if (!ids.length) return {};
  const { rows } = await db.query("SELECT id, url, label FROM storefront_media WHERE business_id = $1 AND id = ANY($2::integer[])", [businessId, ids]);
  if (rows.length !== ids.length) invalid("Choose image references from your business.");
  return Object.fromEntries(rows.map(({id, url, label}) => [id, { url, label }]));
}

async function validateReferences(db, business, draft, { publishing = false } = {}) {
  const media = await findMedia(db, business.id, draft);
  const ownServices = new Set(serviceList(business).map(service => service.key));
  if (draft.services.some(key => !ownServices.has(key))) invalid("Remove services that are no longer in your catalogue.");
  if (draft.products.length) {
    const { rows } = await db.query("SELECT id FROM items WHERE business_id = $1 AND id = ANY($2::integer[])", [business.id, draft.products]);
    if (rows.length !== draft.products.length) invalid("Remove products that are no longer in your catalogue.");
  }
  if (publishing && !draft.sections.some(block => block.visible)) invalid("Enable at least one section before publishing.");
  return media;
}

export async function studioState(db, business) {
  const store = await one(db, "SELECT * FROM storefronts WHERE business_id = $1", [business.id]);
  const { rows: media } = await db.query("SELECT id, url, kind, label, created_at FROM storefront_media WHERE business_id = $1 ORDER BY id", [business.id]);
  const services = serviceList(business);
  if (!store) return { store: null, defaults: storefrontDefaults(business), suggestedSlug: business.slug, versions: [], history: [], media, services };
  const { rows: versions } = await db.query("SELECT version, published_at FROM storefront_versions WHERE storefront_id = $1 ORDER BY version DESC LIMIT 100", [store.id]);
  const { rows: history } = await db.query("SELECT action, version, details, created_at FROM storefront_history WHERE storefront_id = $1 ORDER BY id DESC LIMIT 100", [store.id]);
  const published = store.active_version && await one(db, "SELECT configuration, published_at FROM storefront_versions WHERE storefront_id = $1 AND version = $2", [store.id, store.active_version]);
  return {
    store: { slug: store.slug, draft: store.draft, revision: store.revision, savedAt: store.updated_at,
      activeVersion: store.active_version, publishedAt: published?.published_at ?? null, published: published?.configuration ?? null },
    versions, history, media, services,
  };
}

async function updateDraft(db, store, business, draft) {
  await db.query("UPDATE storefronts SET draft = $2, revision = revision + 1, updated_at = now(), updated_by = $3 WHERE id = $1",
    [store.id, JSON.stringify(draft), business.id]);
}

async function recordChange(db, store, business, action, version, details = {}) {
  await db.query("INSERT INTO storefront_history(storefront_id, action, version, actor, details) VALUES ($1,$2,$3,$4,$5)",
    [store.id, action, version, business.id, JSON.stringify(details)]);
}

export async function changeStudio(db, business, action, input) {
  const body = object(input);
  const store = await one(db, "SELECT * FROM storefronts WHERE business_id = $1 FOR UPDATE", [business.id]);
  if (action === "create") {
    if (store) throw new HttpError(409, "This business already has a storefront.");
    const name = slug(body.slug ?? business.slug);
    const suggested = storefrontDefaults(business);
    const template = body.template == null ? suggested.template : choice(body.template, Object.keys(storefrontTemplates), "template");
    await writeSlug(db, "INSERT INTO storefronts (business_id, slug, draft, updated_by) VALUES ($1,$2,$3,$1)",
      [business.id, name, JSON.stringify(storefrontDefaults(business, template))]);
    return studioState(db, business);
  }
  if (!store) throw unavailable();
  if (action === "slug") {
    if (slug(body.currentSlug) !== store.slug) throw conflict("The storefront address changed. Reload before trying again.");
    const next = slug(body.slug);
    if (next !== store.slug) {
      await writeSlug(db, "UPDATE storefronts SET slug = $2 WHERE id = $1", [store.id, next]);
      await recordChange(db, store, business, "rename", store.active_version, { from: store.slug, to: next });
    }
  } else {
    const revision = integer(body.revision, "draft version", 1, 2147483647);
    if (revision !== store.revision) throw conflict("The draft changed in another session. Reload before trying again.");
    if (action === "save") {
      const draft = validateDraft(body.draft);
      await validateReferences(db, business, draft);
      await updateDraft(db, store, business, draft);
    } else if (action === "restore") {
      const version = integer(body.version, "published version", 1, 2147483647);
      const row = await one(db, "SELECT configuration FROM storefront_versions WHERE storefront_id = $1 AND version = $2", [store.id, version]);
      if (!row) throw unavailable();
      const draft = validateDraft(row.configuration.draft);
      await updateDraft(db, store, business, draft);
      await recordChange(db, store, business, action, version, { revision: revision + 1 });
    } else {
      const active = body.activeVersion === null ? null : integer(body.activeVersion, "active version", 1, 2147483647);
      if (active !== store.active_version) throw conflict("Publication changed in another session. Reload before trying again.");
      if (action === "publish") {
        const draft = validateDraft(store.draft);
        const media = await validateReferences(db, business, draft, { publishing: true });
        const { version } = await one(db, "SELECT coalesce(max(version), 0) + 1 AS version FROM storefront_versions WHERE storefront_id = $1", [store.id]);
        await db.query("INSERT INTO storefront_versions VALUES ($1,$2,$3,now(),$4)", [store.id, version, JSON.stringify({ draft, media }), business.id]);
        await db.query("UPDATE storefronts SET active_version = $2 WHERE id = $1", [store.id, version]);
        await recordChange(db, store, business, action, version);
      } else if (active != null) {
        await db.query("UPDATE storefronts SET active_version = NULL WHERE id = $1", [store.id]);
        await recordChange(db, store, business, action, active);
      }
    }
  }
  return studioState(db, business);
}

async function writeSlug(db, sql, values) {
  try { await db.query(sql, values); } catch (err) {
    if (err.code === "23505") throw new HttpError(409, "That storefront address is unavailable.");
    throw err;
  }
}

export async function addMediaReference(db, businessId, input) {
  const body = object(input, "Image reference");
  const label = string(body.label, "image label", 120, true);
  const kind = choice(body.kind, mediaKinds, "image type");
  const url = externalImage(body.url);
  const count = await one(db, "SELECT count(*)::integer AS count FROM storefront_media WHERE business_id = $1", [businessId]);
  if (count.count >= 100) invalid("This business can keep up to 100 image references.");
  const media = await one(db, `INSERT INTO storefront_media (business_id, kind, url, label) VALUES ($1,$2,$3,$4)
    ON CONFLICT (business_id, kind, url) DO NOTHING RETURNING id, url, kind, label, created_at`, [businessId, kind, url, label]);
  if (!media) throw new HttpError(409, "This image reference already exists.");
  return media;
}

export async function deleteMediaReference(db, businessId, mediaId) {
  const media = await one(db, "SELECT id FROM storefront_media WHERE business_id = $1 AND id = $2", [businessId, mediaId]);
  if (!media) throw unavailable();
  const store = await one(db, "SELECT id, draft FROM storefronts WHERE business_id = $1", [businessId]);
  if (store && (mediaIds(store.draft).includes(mediaId) || await one(db,
    "SELECT 1 FROM storefront_versions WHERE storefront_id = $1 AND jsonb_exists(configuration->'media', $2) LIMIT 1", [store.id, String(mediaId)]))) {
    throw new HttpError(409, "An existing draft or published version uses this image.");
  }
  await db.query("DELETE FROM storefront_media WHERE business_id = $1 AND id = $2", [businessId, mediaId]);
}

export async function publishedStorefront(db, value) {
  const row = await one(db, `SELECT s.slug AS storefront_slug, v.configuration, b.* FROM storefronts s
    JOIN storefront_versions v ON v.storefront_id = s.id AND v.version = s.active_version
    JOIN businesses b ON b.id = s.business_id WHERE s.slug = $1`, [slug(value)]);
  if (!row) throw unavailable();
  return row;
}

export async function storefrontFulfilment(db, row) {
  const { draft } = row.configuration;
  if (!physicalStoreTemplates.includes(draft.template) || !draft.sections.some(block => block.visible && ["products", "featured"].includes(block.type))) {
    return { methods: [], tables: [] };
  }
  const { pickup, delivery, deliveryFee, dineIn } = draft.commerce || defaultCommerce;
  const methods = [];
  if (pickup) methods.push({ id: "pickup", label: "Pickup", fee: 0 });
  if (delivery) methods.push({ id: "delivery", label: "Delivery", fee: deliveryFee });
  let tables = [];
  if (dineIn && draft.template === "restaurant" && ["restaurant", "bar", "cafe"].includes(row.type)) {
    const { rows } = await db.query("SELECT DISTINCT label FROM tables_or_rooms WHERE business_id = $1 AND label ~* '^table[[:space:]]+[^[:space:]]' ORDER BY label", [row.id]);
    tables = rows.map(table => table.label);
    if (tables.length) methods.push({ id: "dine-in", label: "Dine-in", fee: 0 });
  }
  return { methods, tables };
}

export async function publicStorefront(db, value) {
  const row = await publishedStorefront(db, value);
  const { draft, media } = row.configuration;
  const visible = draft.sections.filter(block => block.visible);
  const keys = new Set(visible.map(block => block.key));
  const picture = ref => media?.[ref]?.url || "";
  const products = visible.some(block => ["products", "featured"].includes(block.type))
    ? (await catalogueView(db, row.id)).filter(item => draft.products.includes(item.id) && !item.sold && item.stock !== 0)
        .map(({ id, name, cat, price, image, details, addons }) => ({ id, name, cat, price, image, details, addons })) : [];
  const services = visible.some(block => block.type === "services")
    ? serviceList(row).filter(service => draft.services.includes(service.key)) : [];
  return {
    name: draft.name, template: draft.template, slug: row.storefront_slug, isOpen: Boolean(row.is_open),
    branding: { accent: draft.branding.accent, logo: picture(draft.branding.logo), favicon: picture(draft.branding.favicon), cover: picture(draft.branding.cover) },
    layout: draft.layout, seo: draft.seo, footer: draft.footer, contact: keys.size && visible.some(block => block.type === "contact") ? draft.contact || emptyContact : emptyContact,
    navigation: draft.navigation.filter(link => keys.has(link.key)),
    sections: visible.map(({ key, type, title, text, image }) => ({ key, type, title, text, image: picture(image) })),
    products, services, fulfilment: await storefrontFulfilment(db, row), customerPath: "/s/" + encodeURIComponent(row.slug),
  };
}
