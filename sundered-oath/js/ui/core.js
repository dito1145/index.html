// Shared state and services for every screen: the game, settings, saving, sound, toasts, lookups.
import * as engine from "../engine.js";
import * as store from "../store.js";
import * as platform from "../platform.js";
import * as art from "../art.js";
import { SPECIES } from "../data/species.js";
import { CLASSES } from "../data/classes.js";
import { ABILITIES } from "../data/abilities.js";
import { ENEMIES } from "../data/enemies.js";
import { ITEMS } from "../data/items.js";
import { NPCS, COMPANIONS, SHARDS, CONDITIONS, SKILLS, SHOP } from "../data/world.js";
import { h, pic, titled } from "./dom.js";
import { GLYPHS } from "./glyphs.js";

export { engine, store, platform, art, SPECIES, CLASSES, ABILITIES, ENEMIES, ITEMS, NPCS, COMPANIONS, SHARDS, CONDITIONS, SKILLS, SHOP };

export const DEFAULTS = {
  liveDm: null, narrate: false, volume: 0.8, music: true, sfx: true, haptics: true,
  fastDice: false, handRoll: true, shake: false, instantText: false,
  textSize: 1, calm: null, fightWords: false, endings: {}, lastGame: null,
};

export const app = {
  state: null,
  settings: { ...DEFAULTS },
  transport: null,
  screen: null,
  storageOk: true,
  busy: false,
};

// ------------------------------------------------------------ lookups that never throw
const asList = (v) => (Array.isArray(v) ? v : Object.entries(v || {}).map(([id, o]) => ({ id, ...o })));
const byId = (source, id) => (Array.isArray(source) ? source.find((x) => x.id === id) : (source || {})[id]);
export const speciesOf = (id) => byId(SPECIES, id) || { id, name: titled(id), text: "", look: {} };
export const classOf = (id) => byId(CLASSES, id) || { id, name: titled(id), text: "", color: "#ff7a3c" };
export const abilityOf = (id) => byId(ABILITIES, id) || { id, name: titled(id), text: "", tags: [] };
export const itemOf = (id) => byId(ITEMS, id) || { id, name: titled(id), text: "", kind: "junk" };
export const enemyOf = (id) => byId(ENEMIES, id) || { id, name: titled(id), text: "" };
export const npcOf = (id) => ({ id, name: titled(id), ...(byId(NPCS, id) || {}), ...(byId(COMPANIONS, id) || {}) });
export const conditionOf = (id) => ({ id, name: titled(id), text: "", ...(byId(CONDITIONS, id) || {}) });
export const shardOf = (id) => ({ id, name: titled(id) + " Shard", ...(byId(SHARDS, id) || {}) });
export const shardList = () => asList(SHARDS);
export const skillOf = (id) => ({ id, name: titled(id), ...(typeof byId(SKILLS, id) === "object" ? byId(SKILLS, id) : {}) });

/** An icon by name: the art module's if it has one, otherwise the interface glyph. */
export function ico(name, className = "", label = "") {
  let svg = "";
  if (!GLYPHS[name]) {
    try { svg = art.icon(name) || ""; } catch (_) { svg = ""; }
  }
  return pic(svg || GLYPHS[name] || GLYPHS.spark, "ico " + className, label);
}

/** Calls an art function and falls back to an empty string, so a missing picture never stops play. */
export function draw(fn, ...args) {
  try { return art[fn](...args) || ""; } catch (error) { console.warn("art", fn, error); return ""; }
}

// ------------------------------------------------------------ sound, voice and touch
// Sound arrives after the page does, and the game plays the same if it never comes.
let sound = null;
const wanted = {};
const sing = (name, ...args) => { try { if (sound) sound[name](...args); } catch (_) { /* silence is fine */ } };
const keep = (name) => (value) => { wanted[name] = value; sing(name, value); };
export const audio = {
  unlock() { wanted.unlock = true; sing("unlock"); },
  setVolume: keep("setVolume"), setMusic: keep("setMusic"), setSfx: keep("setSfx"), mood: keep("mood"),
  play: (name) => sing("play", name),
  async load() {
    try { sound = (await import("../audio.js")).createAudio(); } catch (_) { return; }
    for (const [name, value] of Object.entries(wanted)) sing(name, value);
  },
};
export const sfx = (name) => audio.play(name);
export function buzz(pattern) {
  if (!app.settings.haptics) return;
  try { platform.haptic(pattern); } catch (_) { /* no vibration here */ }
}
export function narrateAloud(text) {
  if (!app.settings.narrate || !text) return;
  try { platform.speak(text); } catch (_) { /* no voice here */ }
}
export function hush() { try { platform.stopSpeaking(); } catch (_) { /* nothing speaking */ } }

export const isCalm = () => app.settings.calm ?? matchMedia("(prefers-reduced-motion: reduce)").matches;

// ------------------------------------------------------------ settings and saves
export async function loadSettings() {
  try { app.settings = { ...DEFAULTS, ...((await store.getSettings()) || {}) }; } catch (_) { app.storageOk = false; }
  applySettings();
}

export function applySettings() {
  const root = document.documentElement;
  root.style.setProperty("--fs", String(app.settings.textSize || 1));
  root.classList.toggle("calm", !!isCalm());
  audio.setVolume(app.settings.volume);
  audio.setMusic(app.settings.music);
  audio.setSfx(app.settings.sfx);
}

export async function changeSettings(patch) {
  Object.assign(app.settings, patch);
  applySettings();
  try { await store.putSettings({ ...app.settings }); } catch (_) { /* settings last for this visit */ }
}

let saving = Promise.resolve();
/** Adopts a new state and autosaves it. Saves run one after another so the newest always wins. */
export function commit(state) {
  app.state = state;
  saving = saving.then(async () => {
    try {
      const result = await store.putSave(state);
      if (result && result.ok === false) storageTrouble();
      if (app.settings.lastGame !== state.id) await changeSettings({ lastGame: state.id });
    } catch (_) { storageTrouble(); }
  });
  return saving;
}
export const saved = () => saving;

function storageTrouble() {
  if (!app.storageOk) return;
  app.storageOk = false;
  toast("This browser will not keep saves. Copy a backup code from Settings before you leave.", { glyph: "info", ms: 6000 });
}

// ------------------------------------------------------------ messages
export function toast(text, { glyph, tone = "", ms = 2600 } = {}) {
  let host = document.getElementById("toasts");
  // Dialogs live in the top layer, so the toast has to join the topmost one to be seen.
  const open = [...document.querySelectorAll("dialog[open]")].pop();
  const parent = open || document.body;
  if (host.parentNode !== parent) parent.append(host);
  const node = h("div", { class: "toast " + tone, role: "status" }, glyph ? ico(glyph) : null, h("span", { text }));
  host.append(node);
  while (host.children.length > 3) host.firstElementChild.remove();
  setTimeout(() => { node.classList.add("gone"); setTimeout(() => node.remove(), 300); }, ms);
}
export function announce(text) {
  const live = document.getElementById("live");
  if (!live || !text) return;
  live.append(h("p", { text }));
  while (live.children.length > 6) live.firstElementChild.remove();
}

// ------------------------------------------------------------ screens
const screens = {};
export function screen(name, render) { screens[name] = render; }
export function go(name, args = {}) {
  hush();
  const host = document.getElementById("screen");
  if (app.mark) app.mark(name !== "title" && name !== "create" && app.state ? app.state.id : null);
  if (app.leave) { try { app.leave(); } catch (_) { /* leaving anyway */ } }
  app.leave = null;
  app.screen = name;
  document.body.dataset.screen = name;
  const node = screens[name](args);
  host.replaceChildren(node);
  if (!document.querySelector("dialog[open]")) {
    const target = node.querySelector("[data-focus]");
    if (target) target.focus({ preventScroll: true });
  }
}

/** Opens the right screen for the current game: a fight, the story, or its ending. */
export function resume(args = {}) {
  const s = app.state;
  if (!s) return go("title");
  if (s.combat) return go("combat", args);
  return go("story", args);
}

export function report(error, fallback = "Something went wrong. Nothing was lost.") {
  console.error(error);
  toast(fallback, { glyph: "info", tone: "bad", ms: 4200 });
}
