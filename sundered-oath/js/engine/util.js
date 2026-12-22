export const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
export const isObj = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
export const arr = (v) => (Array.isArray(v) ? v : v === null || v === undefined ? [] : [v]);
export const num = (v, d = 0) => (typeof v === "number" && Number.isFinite(v) ? v : d);
export const own = (o, k) => (isObj(o) && Object.prototype.hasOwnProperty.call(o, k) ? o[k] : undefined);
export const signed = (n) => (n >= 0 ? "+" + n : String(n));

// State is plain JSON, so a JSON round trip is both the clone and the proof that a reload is identical.
export const clone = (v) => JSON.parse(JSON.stringify(v));

// Untrusted input: whatever arrives, hand back plain JSON or an empty object.
export function plain(v) {
  try {
    const out = JSON.parse(JSON.stringify(v));
    return isObj(out) ? out : {};
  } catch {
    return {};
  }
}

const ID = /^[a-z0-9][a-z0-9_.-]{0,59}$/i;
export const safeId = (v) => typeof v === "string" && ID.test(v) && !(v in Object.prototype);

// One tidy line of text from an untrusted string.
export function cleanText(v, max) {
  if (typeof v !== "string") return "";
  return v
    .slice(0, max * 4)
    .replace(/[\u2012-\u2015]/g, ", ")
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/g, " ")
    .replace(/\s+/g, " ")
    .replace(/ ,/g, ",")
    .trim()
    .slice(0, max)
    .trim();
}
