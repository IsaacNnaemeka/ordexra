import React, { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { apiRequest } from "../services/api";
import { defaultCommerce, emptyContact, makeSection, mediaKinds, physicalStoreTemplates, storefrontSections, storefrontTemplates } from "../../shared/storefront";
import { previewPage, StorefrontView } from "./StorefrontPage";

const fields = ["Branding", "Sections", "Navigation", "Listings", "Images", "Publishing"];
const date = value => new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
const storeLink = slug => "/store/" + encodeURIComponent(slug);
const post = (url, body) => apiRequest(url, { method: "POST", body: JSON.stringify(body) });
const includesId = (ids, id) => ids.includes(id) ? ids.filter(value => value !== id) : [...ids, id];

function Text({ label, value, onChange, multiline = false, ...props }) {
  return <label>{label}{multiline
    ? <textarea value={value} onChange={event => onChange(event.target.value)} {...props} />
    : <input value={value} onChange={event => onChange(event.target.value)} {...props} />}
  </label>;
}

function ImagePicker({ label, value, media, onChange }) {
  return <label>{label}<select value={value ?? ""} onChange={event => onChange(event.target.value ? Number(event.target.value) : null)}>
    <option value="">No image</option>
    {media.map(entry => <option key={entry.id} value={entry.id}>{entry.label} · {entry.kind}</option>)}
  </select></label>;
}

function Branding({ draft, change, media }) {
  const brand = (key, value) => change(current => ({ ...current, branding: { ...current.branding, [key]: value } }));
  const config = (key, value) => change(current => ({ ...current, [key]: value }));
  const commerce = draft.commerce || defaultCommerce;
  const setCommerce = (key, value) => config("commerce", { ...commerce, [key]: value });
  return <>
    <Text label="Storefront name" value={draft.name} maxLength={120} onChange={value => config("name", value)} />
    <label>Template<select value={draft.template} onChange={event => config("template", event.target.value)}>
      {Object.entries(storefrontTemplates).map(([key, entry]) => <option key={key} value={key}>{entry.label}</option>)}
    </select></label>
    <Text label="Accent colour" type="color" value={draft.branding.accent} onChange={value => brand("accent", value)} />
    <div className="os-fields">{[["logo", "Logo"], ["favicon", "Favicon"], ["cover", "Cover image"]].map(([key, label]) =>
      <ImagePicker key={key} {...{ label, media }} value={draft.branding[key]} onChange={value => brand(key, value)} />)}</div>
    <div className="os-fields">{Object.entries({ theme: ["light", "dark"], density: ["comfortable", "compact"] }).map(([key, values]) => (
      <label key={key}>{key === "theme" ? "Website theme" : "Spacing"}<select value={draft.layout[key]} onChange={event => {
        const value = event.target.value;
        change(current => ({ ...current, layout: { ...current.layout, [key]: value } }));
      }}>{values.map(value => <option key={value}>{value}</option>)}</select></label>
    ))}</div>
    <Text label="Search result title" value={draft.seo.title} maxLength={120} onChange={value => config("seo", { ...draft.seo, title: value })} />
    <Text label="Search result description" value={draft.seo.description} maxLength={320} multiline onChange={value => config("seo", { ...draft.seo, description: value })} />
    <h3>Public contact</h3>
    {[["phone", "Business phone", 35], ["email", "Business email", 254], ["location", "Location", 240],
      ["whatsapp", "WhatsApp number", 16], ["social", "Social profile URL", 2048]].map(([key, label, maxLength]) =>
      <Text key={key} label={label} value={draft.contact?.[key] || ""} maxLength={maxLength}
        onChange={value => change(current => ({ ...current, contact: { ...emptyContact, ...current.contact, [key]: value } }))} />)}
    {physicalStoreTemplates.includes(draft.template) && <>
      <h3>Order fulfilment</h3>
      {[["pickup", "Offer pickup"], ["delivery", "Offer delivery"], ...(draft.template === "restaurant" ? [["dineIn", "Offer dine-in at configured tables"]] : [])].map(([key, label]) =>
        <label className="os-check" key={key}><input type="checkbox" checked={commerce[key]} onChange={event => setCommerce(key, event.target.checked)} />{label}</label>)}
      {commerce.delivery && <Text label="Flat delivery fee (NGN)" value={commerce.deliveryFee} type="number" min={0} max={1000000}
        onChange={value => setCommerce("deliveryFee", Number(value))} />}
    </>}
  </>;
}

function Sections({ draft, change, media }) {
  const [kind, setKind] = useState("text");
  const edit = (key, update) => change(current => ({ ...current, sections: current.sections.map(block => block.key === key ? { ...block, ...update } : block) }));
  const move = (index, target) => change(current => {
    const sections = [...current.sections];
    const [block] = sections.splice(index, 1);
    sections.splice(target, 0, block);
    return { ...current, sections };
  });
  return <>
    {draft.sections.map((block, index) => <details className="os-section-editor" key={block.key}>
      <summary>{block.title || storefrontSections[block.type]}{!block.visible && " · Hidden"}</summary>
      <div className="os-form">
        <label className="os-check"><input type="checkbox" checked={block.visible} onChange={event => edit(block.key, { visible: event.target.checked })} /> Show section</label>
        <Text label="Section title" value={block.title} maxLength={120} onChange={title => edit(block.key, { title })} />
        <Text label="Section content" value={block.text} maxLength={1600} multiline onChange={text => edit(block.key, { text })} />
        <ImagePicker label="Section image" value={block.image} onChange={image => edit(block.key, { image })} {...{ media }} />
        <div className="os-actions">
          <button type="button" disabled={index === 0} onClick={() => move(index, index - 1)}>Move up</button>
          <button type="button" disabled={index === draft.sections.length - 1} onClick={() => move(index, index + 1)}>Move down</button>
          <button type="button" onClick={() => change(current => ({ ...current, sections: current.sections.filter(row => row.key !== block.key),
            navigation: current.navigation.filter(link => link.key !== block.key) }))}>Remove section</button>
        </div>
      </div>
    </details>)}
    <label>Section type<select value={kind} onChange={event => setKind(event.target.value)}>
      {Object.entries(storefrontSections).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
    </select></label>
    <button type="button" disabled={draft.sections.length >= 24} onClick={() => change(current => ({
      ...current, sections: [...current.sections, makeSection(kind, crypto.randomUUID())],
    }))}>Add section</button>
  </>;
}

function Navigation({ draft, change }) {
  const edit = (index, patch) => change(current => ({ ...current, navigation: current.navigation.map((link, position) => index === position ? { ...link, ...patch } : link) }));
  return <>
    {draft.navigation.map((link, index) => <div className="os-fields" key={index}>
      <Text label={"Link " + (index + 1) + " label"} value={link.label} maxLength={60} onChange={label => edit(index, { label })} />
      <label>Section<select value={link.key} onChange={event => edit(index, { key: event.target.value })}>
        {draft.sections.map(block => <option key={block.key} value={block.key}>{block.title || storefrontSections[block.type]}</option>)}
      </select></label>
      <button type="button" onClick={() => change(current => ({ ...current, navigation: current.navigation.filter((_, position) => position !== index) }))}>Remove link</button>
    </div>)}
    <button type="button" disabled={!draft.sections.length || draft.navigation.length >= 12} onClick={() => {
      const block = draft.sections[0];
      change(current => ({ ...current, navigation: [...current.navigation, { key: block.key, label: block.title || storefrontSections[block.type] }] }));
    }}>Add navigation link</button>
    <Text label="Footer text" value={draft.footer} multiline maxLength={600} onChange={footer => change(current => ({ ...current, footer }))} />
  </>;
}

function Listings({ draft, change, items, services }) {
  const groups = [
    { field: "products", entities: items, getKey: item => item.id, heading: "Catalogue products" },
    { field: "services", entities: services, getKey: item => item.key, heading: "Business services" },
  ];
  return groups.map(({ field, entities, getKey, heading }) => <fieldset className="os-list-field" key={field}>
    <legend>{heading}</legend>
    {!entities.length && <p>No {field} in this business.</p>}
    {entities.map(item => <label className="os-check" key={getKey(item)}>
      <input type="checkbox" checked={draft[field].includes(getKey(item))}
        onChange={() => change(current => ({ ...current, [field]: includesId(current[field], getKey(item)) }))} />
      {item.name}
    </label>)}
    {draft[field].filter(key => !entities.some(item => getKey(item) === key)).map(key => <button type="button" key={key}
      onClick={() => change(current => ({ ...current, [field]: includesId(current[field], key) }))}>Remove missing {field === "products" ? "product" : "service"}</button>)}
  </fieldset>);
}

function Images({ path, studio, updateStudio }) {
  const [kind, setKind] = useState("cover");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function request(work) {
    setBusy(true); setError("");
    try { await work(); } catch (err) { setError(err.message); } finally { setBusy(false); }
  }
  return <>
    <p>Save a public HTTPS image URL. Direct uploads require Cloudinary configuration.</p>
    <form className="os-form" onSubmit={event => {
      event.preventDefault();
      const form = event.currentTarget;
      const body = Object.fromEntries(new FormData(form));
      void request(async () => {
        const image = await post(path + "/media", body);
        updateStudio(current => ({ ...current, media: [...current.media, image] }));
        form.reset();
      });
    }}>
      <label>Image label<input name="label" required maxLength={120} /></label>
      <label>Image URL<input name="url" type="url" placeholder="https://…" required maxLength={2048} /></label>
      <label>Image type<select name="kind" value={kind} onChange={event => setKind(event.target.value)}>{mediaKinds.map(value => <option key={value}>{value}</option>)}</select></label>
      <button type="submit" disabled={busy}>Add image reference</button>
    </form>
    {error && <p role="alert">{error}</p>}
    {studio.media.map(image => <div className="os-image-row" key={image.id}>
      <img src={image.url} alt="" loading="lazy" referrerPolicy="no-referrer" />
      <span>{image.label} · {image.kind}</span>
      <button type="button" disabled={busy} aria-label={"Remove " + image.label} onClick={() => request(async () => {
        await apiRequest(path + "/media/" + image.id, { method: "DELETE" });
        updateStudio(current => ({ ...current, media: current.media.filter(item => item.id !== image.id) }));
      })}>Remove</button>
    </div>)}
  </>;
}

function Publishing({ studio, path, command, blocked, dirty }) {
  const { store, versions, history } = studio;
  const [slug, setSlug] = useState(store.slug);
  const [check, setCheck] = useState("");
  const [confirm, setConfirm] = useState(null);
  const [version, setVersion] = useState("");
  const [checking, setChecking] = useState(false);
  const params = { revision: store.revision, activeVersion: store.activeVersion };
  const label = store.activeVersion ? "Publish new version" : "Publish website";
  const descriptions = {
    publish: "Make this saved draft public?",
    unpublish: "Take this storefront offline?",
    restore: "Restore this version into the draft? The live site will keep its current version.",
    slug: "Change the storefront address? Any existing public link at the old address will stop working.",
  };
  return <>
    <form className="os-form" onSubmit={event => { event.preventDefault(); setConfirm("slug"); }}>
      <Text label="Storefront address" value={slug} onChange={value => { setSlug(value); setCheck(""); }} required pattern="[a-z0-9]+(-[a-z0-9]+)*" maxLength={100} />
      <div className="os-actions">
        <button type="button" disabled={checking || !slug} onClick={async () => {
          setChecking(true);
          try {
            const result = await apiRequest(path + "/slug?value=" + encodeURIComponent(slug));
            setCheck(result.available ? slug + " is available." : slug + " is unavailable.");
          } catch (err) { setCheck(err.message); } finally { setChecking(false); }
        }}>Check address</button>
        <button type="submit" disabled={blocked || slug === store.slug}>Change address</button>
      </div>
      {check && <p role="status">{check}</p>}
    </form>
    <div className="os-actions">
      <button type="button" className="os-primary" disabled={blocked || dirty} onClick={() => setConfirm("publish")}>{label}</button>
      {store.activeVersion != null && <button type="button" disabled={blocked} onClick={() => setConfirm("unpublish")}>Unpublish</button>}
    </div>
    {dirty && <p>Save your changes before publishing.</p>}
    {versions.length > 0 && <>
      <label>Published versions<select value={version} onChange={event => setVersion(event.target.value)}>
        <option value="">Choose a version</option>
        {versions.map(row => <option key={row.version} value={row.version}>Version {row.version} · {date(row.published_at)}</option>)}
      </select></label>
      <button type="button" disabled={blocked || !version} onClick={() => setConfirm("restore")}>Restore to draft</button>
    </>}
    {confirm && <div className="os-confirm" role="group" aria-label="Confirm storefront action">
      <p>{descriptions[confirm]}</p>
      <div className="os-actions">
        <button type="button" onClick={() => setConfirm(null)}>Cancel</button>
        <button type="button" className="os-primary" disabled={blocked || (confirm === "publish" && dirty)} onClick={async () => {
          const result = await command(confirm, { ...params, version: Number(version), currentSlug: store.slug, slug });
          if (result) setConfirm(null);
        }}>Confirm</button>
      </div>
    </div>}
    {history.length > 0 && <details><summary>Publication history</summary><ul>
      {history.map((row, index) => <li key={index}>{({publish:"Published",unpublish:"Unpublished",restore:"Restored to draft",rename:"Address changed"})[row.action]}{row.version ? " · Version " + row.version : ""} · {date(row.created_at)}</li>)}
    </ul></details>}
  </>;
}

function Editor({ studio, updateStudio, path, items }) {
  const [draft, setDraft] = useState(studio.store.draft);
  const [pane, setPane] = useState("Branding");
  const [source, setSource] = useState("Draft");
  const [device, setDevice] = useState("Desktop");
  const [busy, setBusy] = useState("");
  const [error, setError] = useState(null);
  const [feedback, setFeedback] = useState("");
  const pending = useRef(false);
  const dirty = JSON.stringify(draft) !== JSON.stringify(studio.store.draft);
  const conflict = error?.code === "STOREFRONT_CONFLICT";

  useEffect(() => {
    if (!dirty) return;
    const warn = event => { event.preventDefault(); event.returnValue = ""; };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const command = useCallback(async (action, body) => {
    if (pending.current) return false;
    pending.current = true;
    setBusy(action); setError(null); setFeedback("");
    try {
      const next = await post(path + "/" + action, body);
      updateStudio(current => ({ ...next, media: current.media }));
      if (action === "save") setDraft(current => current === body.draft ? next.store.draft : current);
      if (action === "restore") setDraft(next.store.draft);
      if (action === "restore" || action === "unpublish") setSource("Draft");
      setFeedback({ save: "Draft saved", publish: "Storefront published", unpublish: "Storefront unpublished", restore: "Version restored to draft", slug: "Address saved" }[action]);
      return true;
    } catch (err) {
      setError(err);
      return false;
    } finally {
      pending.current = false;
      setBusy("");
    }
  }, [path, updateStudio]);

  const save = useCallback(() => command("save", { draft, revision: studio.store.revision }), [command, draft, studio.store.revision]);
  useEffect(() => {
    if (!dirty || busy || error) return;
    const timer = window.setTimeout(save, 850);
    return () => window.clearTimeout(timer);
  }, [dirty, busy, error, save]);

  const change = work => {
    setDraft(work);
    if (!conflict) setError(null);
  };
  const snapshot = source === "Published" && studio.store.published;
  const media = snapshot ? snapshot.media : Object.fromEntries(studio.media.map(entry => [entry.id, entry]));
  const page = previewPage(snapshot ? snapshot.draft : draft, media, items, studio.services);
  return <div className="os-studio">
    <div className="os-editor-header">
      <div><h2>Website editor</h2><p>{busy ? "Saving…" : dirty ? "Unsaved changes" : feedback || ("Last saved " + date(studio.store.savedAt))}</p></div>
      <div className="os-actions">
        {studio.store.activeVersion != null && <Link to={storeLink(studio.store.slug)} target="_blank" rel="noopener">Open published site</Link>}
        <button className="os-primary" type="button" disabled={!dirty || Boolean(busy) || conflict} onClick={save}>Save draft</button>
      </div>
    </div>
    {error && <div className="os-error" role="alert"><p>{error.message}</p>
      {conflict && <button type="button" onClick={() => {
        if (window.confirm("Reload the saved draft and discard unsaved changes?")) window.location.reload();
      }}>Reload saved draft</button>}
    </div>}
    <div className="os-workspace">
      <div className="os-controls">
        <nav aria-label="Editor sections">{fields.map(value => <button type="button" key={value} aria-pressed={pane === value} onClick={() => setPane(value)}>{value}</button>)}</nav>
        <fieldset className="os-form" disabled={Boolean(busy && busy !== "save")}>
          {pane === "Branding" && <Branding {...{ draft, change }} media={studio.media} />}
          {pane === "Sections" && <Sections {...{ draft, change }} media={studio.media} />}
          {pane === "Navigation" && <Navigation {...{ draft, change }} />}
          {pane === "Listings" && <Listings {...{ draft, change, items }} services={studio.services} />}
          {pane === "Images" && <Images {...{ path, studio, updateStudio }} />}
          {pane === "Publishing" && <Publishing key={studio.store.slug} {...{ studio, path, command, dirty }} blocked={Boolean(busy) || conflict} />}
        </fieldset>
      </div>
      <div className="os-preview">
        <div className="os-preview-toolbar"><h3>Website preview</h3><div className="os-actions">
          <label>Version<select value={source} onChange={event => setSource(event.target.value)}>
            <option>Draft</option>{studio.store.published && <option>Published</option>}
          </select></label>
          <label>Preview size<select value={device} onChange={event => setDevice(event.target.value)}>
            <option>Desktop</option><option>Tablet</option><option>Mobile</option>
          </select></label>
        </div></div>
        <div className="os-preview-window" data-device={device}><StorefrontView {...{ page }} preview /></div>
      </div>
    </div>
  </div>;
}

export default function StorefrontStudio({ business, items }) {
  const path = "/admin/storefronts/" + encodeURIComponent(business.slug);
  const [studio, updateStudio] = useState(null);
  const [attempt, retry] = useState(0);
  const [error, setError] = useState(null);
  const [slug, setSlug] = useState("");
  const [template, setTemplate] = useState("");
  const [creating, setCreating] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    apiRequest(path, { signal: controller.signal }).then(result => {
      if (controller.signal.aborted) return;
      updateStudio(result);
      setSlug(result.suggestedSlug || "");
      setTemplate(result.defaults?.template || "");
    }).catch(err => { if (!controller.signal.aborted) setError(err); });
    return () => controller.abort();
  }, [path, attempt]);

  if (!studio) return <section className="bd-sf-card">
    <h2>Your business website</h2>
    {error ? <><p role="alert">{error.status === 401 ? "Sign in with a registered business to manage a storefront." : error.message}</p>
      {error.status === 401 ? <Link to="/login">Log in</Link> : <button type="button" className="bd-button" onClick={() => { setError(null); retry(value => value + 1); }}>Try again</button>}
    </> : <p role="status">Loading website settings…</p>}
  </section>;
  return <>
    <section className="bd-sf-card">
      <h2>Your business website</h2>
      <dl className="bd-sf-details">
        <div><dt>Publication</dt><dd><span className="bd-sf-publication" data-published={Boolean(studio.store?.activeVersion)}>
          {studio.store?.activeVersion ? "Published · Version " + studio.store.activeVersion : studio.store ? "Unpublished draft" : "No storefront yet"}
        </span></dd></div>
        {studio.store?.publishedAt && <div><dt>Published</dt><dd>{date(studio.store.publishedAt)}</dd></div>}
        {studio.store && <div><dt>Address</dt><dd>{studio.store.activeVersion
          ? <Link to={storeLink(studio.store.slug)} target="_blank" rel="noopener">{storeLink(studio.store.slug)}</Link> : <code>{storeLink(studio.store.slug)}</code>}</dd></div>}
      </dl>
      {!studio.store && <form className="os-form os-create" onSubmit={async event => {
        event.preventDefault();
        if (creating) return;
        setCreating(true); setError(null);
        try { updateStudio(await post(path + "/create", { slug, template })); }
        catch (err) { setError(err); } finally { setCreating(false); }
      }}>
        <Text label="Storefront address" value={slug} onChange={setSlug} required maxLength={100} pattern="[a-z0-9]+(-[a-z0-9]+)*" />
        <label>Choose template<select value={template} onChange={event => setTemplate(event.target.value)}>
          {Object.entries(storefrontTemplates).map(([id, info]) => <option key={id} value={id}>{info.label}</option>)}
        </select></label>
        <button type="submit" className="os-primary" disabled={creating}>{creating ? "Creating…" : "Create storefront"}</button>
        {error && <p role="alert">{error.message}</p>}
      </form>}
    </section>
    {studio.store && <Editor {...{ studio, updateStudio, path, items }} />}
  </>;
}
