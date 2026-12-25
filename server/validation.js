export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export function invalid(message) {
  throw new HttpError(400, message);
}

export function object(value, label = "Request body") {
  if (!value || typeof value !== "object" || Array.isArray(value)) invalid(`${label} must be an object.`);
  return value;
}

export function string(value, label, max, required = false) {
  if (value == null && !required) return null;
  if (typeof value !== "string" || value.length > max || value.includes("\0") || (required && !value.trim())) {
    invalid(`Enter a valid ${label} (up to ${max} characters).`);
  }
  return value.trim();
}

export function integer(value, label, min, max) {
  if (!Number.isSafeInteger(value) || value < min || value > max) invalid(`Invalid ${label}.`);
  return value;
}

export const isSlug = (value) => typeof value === "string" && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value) && value.length <= 100;
export const slug = (value) => isSlug(value) ? value : invalid("Invalid business slug.");
export const maxId = 2147483647;

export function id(value, label = "ID") {
  if (typeof value === "string" && /^[1-9]\d{0,9}$/.test(value)) value = Number(value);
  return integer(value, label, 1, maxId);
}

export function strings(value, label, count, length) {
  if (!Array.isArray(value) || value.length > count) invalid(`Invalid ${label}.`);
  return value.map((entry) => string(entry, label, length, true));
}

export function choice(value, options, label) {
  if (!options.includes(value)) invalid(`Invalid ${label}.`);
  return value;
}

export function bool(value, label) {
  if (typeof value !== "boolean") invalid(`Invalid ${label}.`);
  return Number(value);
}
