// Small DOM helpers. Everything that comes from the story, a player or a model goes in as text.
// The only markup ever inserted is SVG returned by js/art.js or built in js/ui/glyphs.js.

/** Element builder. Props: class, text, dataset, style (object), on* handlers, anything else is an attribute. */
export function h(tag, props, ...kids) {
  const node = document.createElement(tag);
  if (props) {
    for (const [key, value] of Object.entries(props)) {
      if (value === undefined || value === null || value === false) continue;
      if (key === "class") node.className = value;
      else if (key === "text") node.textContent = String(value);
      else if (key === "dataset") Object.assign(node.dataset, value);
      else if (key === "style") {
        for (const [name, v] of Object.entries(value)) node.style.setProperty(name, String(v));
      } else if (key.startsWith("on") && typeof value === "function") node.addEventListener(key.slice(2), value);
      else node.setAttribute(key, value === true ? "" : String(value));
    }
  }
  add(node, ...kids);
  return node;
}

export function add(parent, ...kids) {
  for (const kid of kids.flat(3)) {
    if (kid === null || kid === undefined || kid === false) continue;
    parent.append(kid.nodeType ? kid : document.createTextNode(String(kid)));
  }
  return parent;
}

/** Trusted SVG from art.js or glyphs.js. Decorative unless a label is given. */
export function pic(svg, className = "", label = "") {
  const box = document.createElement("span");
  box.className = ("pic " + className).trim();
  if (label) {
    box.setAttribute("role", "img");
    box.setAttribute("aria-label", label);
  } else {
    box.setAttribute("aria-hidden", "true");
  }
  if (typeof svg === "string" && /^\s*<svg[\s>]/i.test(svg)) box.innerHTML = svg;
  const root = box.firstElementChild;
  if (root) {
    root.setAttribute("focusable", "false");
    if (label) root.setAttribute("aria-hidden", "true");
  }
  return box;
}

export const signed = (n) => (n >= 0 ? "+" + n : String(n));
export const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
export const wait = (ms) => new Promise((done) => setTimeout(done, ms));
export const words = (id) => String(id || "").replace(/^[a-z]+\./, "").replace(/_/g, " ");
export const titled = (id) => words(id).replace(/(^|\s)(\w)/g, (m, a, b) => a + b.toUpperCase());
export const plural = (n, one, many) => n + " " + (n === 1 ? one : many || one + "s");

/** Split into sentences for the paced reveal, keeping closing quotes with their sentence. */
export function sentences(text) {
  return String(text).match(/[^.!?]+(?:[.!?]+["')\]\u201d\u2019]*\s*|$)/g) || [String(text)];
}

/** Calls back on a long press or a right click. Returns true from `wasLong` if a click should be ignored. */
export function longPress(node, callback) {
  let timer = 0;
  let long = false;
  let x = 0;
  let y = 0;
  const cancel = () => clearTimeout(timer);
  node.addEventListener("pointerdown", (event) => {
    long = false;
    x = event.clientX;
    y = event.clientY;
    cancel();
    if (event.button) return;
    timer = setTimeout(() => { long = true; callback(); }, 480);
  });
  node.addEventListener("pointermove", (event) => {
    if (Math.hypot(event.clientX - x, event.clientY - y) > 10) cancel();
  });
  for (const name of ["pointerup", "pointercancel", "pointerleave"]) node.addEventListener(name, cancel);
  node.addEventListener("contextmenu", (event) => {
    event.preventDefault();
    cancel();
    if (!long) callback();
    long = true;
  });
  return { wasLong() { const was = long; long = false; return was; } };
}

/** A modal sheet on the native dialog element, which brings focus trapping, inertness and Escape. */
export function sheet({ title, className = "", body = [], actions = [], dismissable = true, label, onClose }) {
  const heading = title ? h("h2", { class: "sheet-title", text: title }) : null;
  const closer = dismissable
    ? h("button", { type: "button", class: "icon-btn sheet-close", "aria-label": "Close" }, cross())
    : null;
  const dialog = h("dialog", { class: ("sheet " + className).trim(), "aria-label": label || title || "Dialog" },
    h("div", { class: "sheet-box" },
      heading || closer ? h("div", { class: "sheet-head" }, heading || h("span"), closer) : null,
      h("div", { class: "sheet-body" }, body),
      actions.length ? h("div", { class: "sheet-foot" }, actions) : null));
  let settled = false;
  const api = {
    dialog,
    body: dialog.querySelector(".sheet-body"),
    foot: dialog.querySelector(".sheet-foot"),
    close(value) {
      if (settled) return;
      settled = true;
      dialog.classList.add("closing");
      const finish = () => {
        const toasts = document.getElementById("toasts");
        if (toasts && dialog.contains(toasts)) document.body.append(toasts);
        if (dialog.open) dialog.close();
        dialog.remove();
      };
      const calm = document.documentElement.classList.contains("calm");
      if (calm) finish(); else setTimeout(finish, 180);
      if (onClose) onClose(value);
      done(value);
    },
  };
  let done;
  api.closed = new Promise((resolve) => { done = resolve; });
  if (closer) closer.addEventListener("click", () => api.close());
  dialog.addEventListener("cancel", (event) => {
    event.preventDefault();
    if (dismissable) api.close();
  });
  // Chrome may close a dialog on a second Escape even when cancel was prevented.
  dialog.addEventListener("close", () => { if (!settled) api.close(); });
  if (dismissable) {
    dialog.addEventListener("pointerdown", (event) => {
      if (event.target !== dialog) return;
      dialog.addEventListener("click", (e) => { if (e.target === dialog) api.close(); }, { once: true });
    });
  }
  document.body.append(dialog);
  try { dialog.showModal(); } catch (_) { dialog.setAttribute("open", ""); }
  return api;
}

function cross() {
  return pic('<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>');
}

/** In-page replacement for confirm(). Resolves to true or false. */
export function ask({ title, text, yes = "Yes", no = "Cancel", danger = false }) {
  return new Promise((resolve) => {
    const box = sheet({
      title,
      className: "sheet-ask",
      body: [h("p", { class: "lede", text })],
      actions: [
        h("button", { type: "button", class: "btn", text: no, onclick: () => box.close(false) }),
        h("button", { type: "button", class: "btn " + (danger ? "btn-danger" : "btn-main"), text: yes, onclick: () => box.close(true) }),
      ],
      onClose: (value) => resolve(value === true),
    });
  });
}
