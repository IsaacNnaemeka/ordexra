import React, { useEffect, useId, useRef, useState } from "react";
import CatalogueItemDialog, { cataloguePhotoTypes } from "./CreateCatalogueItem.jsx";
import { updateMenuItem } from "./customer/customerData.js";
import { Icon } from "./Icons.jsx";
import { api } from "./services/api.js";

function CategoryDialog({ businessId, category, onSave, onClose }) {
  const ref = useRef(null);
  const title = useId();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [name, setName] = useState(category?.name ?? "");
  const titleText = deleting ? "Delete category" : category ? "Edit category" : "Add category";

  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  async function save(event) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      if (deleting) {
        await api.deleteCategory(businessId, category.id);
        onSave(null);
      } else {
        const trimmedName = name.trim();
        onSave(category ? await api.renameCategory(businessId, category.id, trimmedName) : await api.createCategory(businessId, trimmedName));
      }
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  }

  function cancel() {
    if (busy) return;
    if (deleting) {
      setError("");
      setDeleting(false);
    } else {
      onClose();
    }
  }

  return (
    <dialog className="bd-catalogue-dialog" ref={ref} aria-labelledby={title} onCancel={event => {
      event.preventDefault();
      cancel();
    }}>
      <form onSubmit={save}>
        <h2 id={title}>{titleText}</h2>
        {deleting
          ? <p>Delete <strong>{category.name}</strong>? Its items will still appear under Other.</p>
          : <label>Category name<input name="name" value={name} onChange={event => setName(event.target.value)}
              required maxLength={120} autoFocus /></label>}
        {error && <p className="bd-note" role="alert">{error}</p>}
        <div className="bd-toolbar-actions">
          {category && !deleting && <button type="button" className="bd-ghost bd-catalogue-delete bd-category-delete-start"
            disabled={busy} onClick={() => { setError(""); setDeleting(true); }}>Delete category</button>}
          <div className="bd-category-dialog-actions">
            <button key={deleting ? "cancel-delete" : "cancel-edit"} type="button" className="bd-ghost"
              disabled={busy} onClick={cancel} autoFocus={deleting}>Cancel</button>
            <button type="submit" className={deleting ? "bd-ghost bd-catalogue-delete" : "bd-button"} disabled={busy}>
              {deleting ? (busy ? "Deleting…" : "Delete category") : (busy ? "Saving…" : "Save category")}
            </button>
          </div>
        </div>
      </form>
    </dialog>
  );
}

export default function DashboardCatalogue({ businessId, items, setItems, categories, setCategories, query, Toggle, type }) {
  const [category, setCategory] = useState(null);
  const [editor, setEditor] = useState(null);
  const [categoryEditor, setCategoryEditor] = useState(null);
  const [error, setError] = useState("");
  const [pending, setPending] = useState([]);
  const picker = useRef(null);
  const counts = new Map(categories.map(entry => [entry.name, 0]));
  for (const item of items) counts.set(item.cat, (counts.get(item.cat) ?? 0) + 1);
  const categoryNames = [...counts.keys()];
  const selectedCategory = counts.has(category) ? category : null;
  const storedCategory = categories.find(entry => entry.name === selectedCategory);
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const visibleItems = items.filter(item =>
    (selectedCategory === null || item.cat === selectedCategory) &&
    terms.every(term => item.name.toLowerCase().includes(term)));

  function finishCategory(saved) {
    const previous = categoryEditor.category;
    if (saved) {
      setCategories(current => current.some(entry => entry.id === saved.id)
        ? current.map(entry => entry.id === saved.id ? saved : entry)
        : [...current, saved]);
    } else {
      setCategories(current => current.filter(entry => entry.id !== previous.id));
    }
    if (previous) {
      setItems(current => current.map(item => item.categoryId === previous.id
        ? { ...item, categoryId: saved?.id ?? null, cat: saved?.name ?? "Other" }
        : item));
    }
    setCategory(saved?.name ?? null);
    setCategoryEditor(null);
  }

  function remember(saved) {
    setItems(current => current.some(item => item.id === saved.id)
      ? current.map(item => item.id === saved.id ? saved : item)
      : [...current, saved]);
  }

  async function update(item, fields) {
    setError("");
    setPending(current => [...current, item.id]);
    try {
      remember(await updateMenuItem(item.id, fields));
    } catch (failure) {
      setError(failure.message);
    } finally {
      setPending(current => current.filter(id => id !== item.id));
    }
  }

  return (
    <>
      {type && <p className="bd-muted-copy">Customers see these after scanning a QR code.</p>}
      <div className="bd-toolbar">
        <div className="bd-toolbar-actions bd-catalogue-actions">
          <select className="bd-catalogue-category" aria-label="Catalogue category"
            value={selectedCategory ?? ""} onChange={event => setCategory(event.target.value || null)}>
            <option value="">All categories ({items.length})</option>
            {categoryNames.map(name => <option key={name} value={name}>{name} ({counts.get(name)})</option>)}
          </select>
          {storedCategory && <button className="bd-ghost" type="button" onClick={() => setCategoryEditor({ category: storedCategory })}>
            <Icon name="edit" size={16} /> Edit category
          </button>}
        </div>
        <div className="bd-toolbar-actions bd-catalogue-actions">
          <button className="bd-ghost" type="button" disabled={!businessId} onClick={() => picker.current.click()}>
            <Icon name="image" size={16} /> Import from photo
          </button>
          <input hidden ref={picker} type="file" accept={cataloguePhotoTypes} onChange={event => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (file) setEditor({ file });
          }} />
          <button className="bd-ghost" type="button" disabled={!businessId} onClick={() => setCategoryEditor({})}>
            Add category
          </button>
          <button className="bd-button" type="button" disabled={!businessId} onClick={() => setEditor({})}>
            Add catalogue item
          </button>
        </div>
      </div>
      {error && <p className="bd-note" role="alert">{error}</p>}
      <ol className="bd-list bd-catalogue-list" role="list" aria-label="Catalogue items">
        {visibleItems.map((item, index) => {
          const saving = pending.includes(item.id);
          return (
            <li key={item.id} className={`bd-item${item.sold ? " is-sold" : ""}`}>
              <div className="bd-product-icon">
                {item.image ? <img src={item.image} alt="" loading="lazy" /> : <Icon name={type === "hotel" ? "bell" : "catalogue"} />}
              </div>
              <div className="bd-catalogue-item-info">
                <div className="bd-catalogue-details">
                  <b><span className="bd-catalogue-number" aria-hidden="true">{index + 1}. </span>{item.name}</b>
                  <small>{item.cat}{item.stock != null && ` · ${item.stock} in stock`}
                    {item.addons?.length > 0 && ` · Add-ons: ${item.addons.join(", ")}`}</small>
                </div>
                <label className="bd-catalogue-price">
                  <span aria-hidden="true">₦</span>
                  <input key={item.price} className="bd-price" aria-label={`Price in naira for ${item.name}`}
                    type="number" min="0" max="100000000" step="1" required
                    defaultValue={item.price} readOnly={saving} onKeyDown={event => {
                      if (event.key === "Enter") event.currentTarget.blur();
                    }} onBlur={event => {
                      const input = event.currentTarget;
                      const price = input.valueAsNumber;
                      if (!input.checkValidity() || saving || price === item.price) {
                        input.value = item.price;
                        return;
                      }
                      input.value = item.price;
                      void update(item, { price });
                    }} />
                </label>
              </div>
              <div className="bd-catalogue-row-actions">
                <button type="button" className="bd-ghost" disabled={saving} aria-label={`Edit ${item.name}`}
                  onClick={() => setEditor({ item })}><Icon name="edit" size={16} /> Edit</button>
                <div className="bd-switch-row">
                  <span>{item.sold ? (type ? "Unavailable" : "Sold out") : "Available"}</span>
                  <Toggle on={!item.sold} onChange={value => { if (!saving) void update(item, { sold: !value }); }}
                    label={`Availability of ${item.name}`} disabled={saving} />
                </div>
              </div>
            </li>
          );
        })}
      </ol>
      {!visibleItems.length && terms.length > 0 && <p className="bd-muted-copy" role="status">No items match your search.</p>}
      {!visibleItems.length && !terms.length && selectedCategory !== null && <p className="bd-muted-copy">No items in this category yet.</p>}
      {categoryEditor && <CategoryDialog businessId={businessId} {...categoryEditor}
        onClose={() => setCategoryEditor(null)} onSave={finishCategory} />}
      {editor && <CatalogueItemDialog businessId={businessId} {...editor} categories={categoryNames}
        selectedCategory={selectedCategory} onClose={() => setEditor(null)}
        onSave={saved => { remember(saved); setCategory(saved.cat); setEditor(null); }} />}
    </>
  );
}
