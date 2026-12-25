import React, { useEffect, useId, useRef, useState } from "react";
import { createMenuItem, updateMenuItem } from "./customer/customerData.js";

async function preparePhoto(file) {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
    throw new Error("Choose a JPG, PNG, or WebP image.");
  }
  if (file.size > 10 * 1024 * 1024) throw new Error("Choose an image under 10 MB.");
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode().catch(() => { throw new Error("This image could not be opened."); });
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d", { alpha: false });
    for (const size of [640, 480, 320, 240]) {
      const scale = Math.min(1, size / Math.max(image.naturalWidth, image.naturalHeight));
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
      context.fillStyle = "#fff";
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      const photo = canvas.toDataURL("image/jpeg", 0.8);
      if (photo.startsWith("data:image/jpeg;base64,") && photo.length <= 48 * 1024) return photo;
    }
    throw new Error("Choose a smaller image.");
  } finally {
    URL.revokeObjectURL(url);
  }
}

export const cataloguePhotoTypes = "image/jpeg,image/png,image/webp";

export default function CatalogueItemDialog({ businessId, item, file, categories, selectedCategory, onSave, onClose }) {
  const modal = useRef(null);
  const titleId = useId();
  const [image, setImage] = useState(item?.image || null);
  const [reading, setReading] = useState(Boolean(file));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [photoError, setPhotoError] = useState("");

  useEffect(() => {
    const dialog = modal.current;
    const opener = document.activeElement;
    dialog.showModal();
    return () => {
      dialog.close();
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus();
    };
  }, []);

  useEffect(() => {
    if (!file) return;
    let active = true;
    preparePhoto(file).then(
      photo => { if (active) setImage(photo); },
      failure => { if (active) setPhotoError(failure.message); },
    ).finally(() => { if (active) setReading(false); });
    return () => { active = false; };
  }, [file]);

  async function choosePhoto(event) {
    const picked = event.target.files?.[0];
    event.target.value = "";
    if (!picked) return;
    setPhotoError("");
    setReading(true);
    try {
      setImage(await preparePhoto(picked));
    } catch (failure) {
      setPhotoError(failure.message);
    } finally {
      setReading(false);
    }
  }

  async function save(event) {
    event.preventDefault();
    if (busy || reading || photoError) return;
    const values = new FormData(event.currentTarget);
    const stock = values.get("stock");
    const fields = {
      name: values.get("name").trim(),
      cat: values.get("category").trim() || "Other",
      price: Number(values.get("price")),
      stock: stock === "" ? null : Number(stock),
    };
    if (!item || image !== (item.image || null)) fields.image = image;
    setBusy(true);
    setError("");
    try {
      const saved = item ? await updateMenuItem(item.id, fields) : await createMenuItem({ businessId, ...fields });
      onSave(saved);
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <dialog className="bd-catalogue-dialog" ref={modal} aria-labelledby={titleId} onCancel={event => {
      event.preventDefault();
      if (!busy) onClose();
    }}>
      <form onSubmit={save}>
        <h2 id={titleId}>{item ? "Edit catalogue item" : "Add catalogue item"}</h2>
        <div className="bd-catalogue-fields">
          <label>Item name<input name="name" maxLength={120} defaultValue={item?.name} required autoFocus /></label>
          <label>Category (optional)
            <input name="category" maxLength={120} list={`${titleId}-categories`} defaultValue={item?.cat ?? selectedCategory ?? ""} />
          </label>
          <datalist id={`${titleId}-categories`}>
            {categories.map(name => <option key={name} value={name} />)}
          </datalist>
          <label>Price (₦)<input name="price" type="number" min={0} max={100000000} step={1} defaultValue={item?.price} required /></label>
          <label>Stock (optional)<input name="stock" type="number" min={0} max={1000000} step={1} defaultValue={item?.stock ?? ""} /></label>
        </div>
        <div className="bd-catalogue-photo">
          {image && <img src={image} alt="Item photo preview" />}
          <div>
            <label>Item photo (optional)
              <input type="file" accept={cataloguePhotoTypes} disabled={reading || busy} onChange={choosePhoto} />
            </label>
            <small>JPG, PNG, or WebP, up to 10 MB</small>
            {reading && <p role="status">Preparing photo…</p>}
            {photoError && <p className="bd-note" role="alert">{photoError}</p>}
            {(image || photoError) && <button className="bd-ghost" type="button" disabled={reading || busy}
              onClick={() => { if (!photoError) setImage(null); setPhotoError(""); }}>
              {photoError ? "Dismiss photo error" : "Remove photo"}
            </button>}
          </div>
        </div>
        {error && <p className="bd-note" role="alert">{error}</p>}
        <div className="bd-toolbar-actions">
          <button className="bd-ghost" type="button" disabled={busy} onClick={onClose}>Cancel</button>
          <button className="bd-button" type="submit" disabled={busy || reading || Boolean(photoError)}>
            {busy ? "Saving…" : item ? "Save changes" : "Save catalogue item"}
          </button>
        </div>
      </form>
    </dialog>
  );
}
