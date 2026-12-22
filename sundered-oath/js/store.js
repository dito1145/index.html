// Saves, settings and the gallery of endings, kept on this device.
// IndexedDB when it works, else localStorage, else memory. Nothing here throws.
//
//   putSave(state)     -> { ok, kind, reason }   ok false: kept in memory only, tell the player
//   loadSave(id)       -> state | null
//   listSaves()        -> [{ id, name, species, cls, level, scene, turn, threat, hardcore, ending, savedAt }]
//   flushSave(state)   -> boolean                synchronous, for pagehide
//   exportCode(state)  -> "CQ1D.<data>.<checksum>"
//   importCode(code)   -> { ok: true, state } | { ok: false, error }   does not save by itself

const DB_NAME = "sundered-oath";
const TABLES = ["saves", "kv"];
const LOCAL_PREFIX = "cq.";
const OPEN_TIMEOUT_MS = 3000;
const MAX_CODE_CHARS = 600000;
const MAX_JSON_BYTES = 3000000;
const EXPORT_LOG = 40;
const SLIM_LOG = 12;

// ---------------------------------------------------------------- backends

// Reading these globals can itself throw in sandboxed frames.
function globalOrNull(name) {
  try { return globalThis[name] ?? null; } catch { return null; }
}

function memoryBackend() {
  const maps = Object.fromEntries(TABLES.map((t) => [t, new Map()]));
  return {
    kind: "memory",
    async get(table, id) { return maps[table].get(id) ?? null; },
    async put(table, id, record) { maps[table].set(id, record); },
    async del(table, id) { maps[table].delete(id); },
    async all(table) { return [...maps[table].values()]; },
  };
}

function localBackend() {
  const storage = globalOrNull("localStorage");
  if (!storage) return null;
  try {
    storage.setItem(`${LOCAL_PREFIX}probe`, "1");
    storage.removeItem(`${LOCAL_PREFIX}probe`);
  } catch { return null; }
  const slot = (table, id) => `${LOCAL_PREFIX}${table}.${id}`;
  const parse = (text) => {
    try {
      const record = JSON.parse(text);
      return record && typeof record === "object" ? record : null;
    } catch { return null; }
  };
  return {
    kind: "local",
    async get(table, id) { return parse(storage.getItem(slot(table, id))); },
    async put(table, id, record) { storage.setItem(slot(table, id), JSON.stringify(record)); },
    async del(table, id) { storage.removeItem(slot(table, id)); },
    async all(table) {
      const keys = [];
      for (let i = 0; i < storage.length; i++) {
        const key = storage.key(i);
        if (key?.startsWith(slot(table, ""))) keys.push(key);
      }
      return keys.map((key) => parse(storage.getItem(key))).filter(Boolean);
    },
  };
}

function openDatabase() {
  return new Promise((resolve) => {
    const factory = globalOrNull("indexedDB");
    if (!factory) return resolve(null);
    let settled = false;
    const settle = (db) => {
      if (settled) return db?.close?.(); // answered after we gave up
      settled = true;
      clearTimeout(timer);
      resolve(db);
    };
    const timer = setTimeout(settle, OPEN_TIMEOUT_MS, null); // some private modes never answer
    try {
      const request = factory.open(DB_NAME, 1);
      request.onupgradeneeded = () => {
        for (const table of TABLES) {
          if (!request.result.objectStoreNames.contains(table)) request.result.createObjectStore(table);
        }
      };
      request.onsuccess = () => settle(request.result);
      request.onerror = () => settle(null);
      request.onblocked = () => settle(null);
    } catch { settle(null); }
  });
}

async function databaseBackend() {
  let db = await openDatabase();
  if (!db) return null;

  const once = (table, mode, work) => new Promise((resolve, reject) => {
    const tx = db.transaction(table, mode);
    const request = work(tx.objectStore(table));
    tx.oncomplete = () => resolve(request.result);
    tx.onerror = () => reject(tx.error ?? request.error ?? new Error("storage"));
    tx.onabort = () => reject(tx.error ?? new Error("storage"));
  });
  // iOS drops the connection while the app is in the background: open it again, once.
  const run = async (table, mode, work) => {
    try { return await once(table, mode, work); } catch (err) {
      if (err?.name === "QuotaExceededError") throw err;
      const fresh = await openDatabase();
      if (!fresh) throw err;
      db = fresh;
      return once(table, mode, work);
    }
  };
  const backend = {
    kind: "indexeddb",
    async get(table, id) { return (await run(table, "readonly", (s) => s.get(id))) ?? null; },
    async put(table, id, record) { await run(table, "readwrite", (s) => s.put(record, id)); },
    async del(table, id) { await run(table, "readwrite", (s) => s.delete(id)); },
    async all(table) { return (await run(table, "readonly", (s) => s.getAll())) ?? []; },
  };
  try {
    await backend.put("kv", "probe", { id: "probe", at: 0, json: "1" });
    await backend.del("kv", "probe");
  } catch { return null; }
  return backend;
}

// ---------------------------------------------------------------- choosing one

let opening = null;
let spare = memoryBackend(); // holds whatever the real backend refused to keep
let queue = Promise.resolve();

function open() {
  opening ??= (async () => {
    const local = localBackend();
    const database = await databaseBackend();
    if (database && local) await adoptLocal(local, database);
    return database ?? local ?? memoryBackend();
  })().catch(() => memoryBackend());
  return opening;
}

// Moves records written by flushSave, or while IndexedDB was unavailable, into the database.
async function adoptLocal(local, database) {
  for (const table of TABLES) {
    for (const record of await local.all(table).catch(() => [])) {
      try {
        const current = await database.get(table, record.id);
        if (!current || (record.at ?? 0) > (current.at ?? 0)) await database.put(table, record.id, record);
        await local.del(table, record.id);
      } catch { /* leave it where it is */ }
    }
  }
}

export async function storageKind() {
  return (await open()).kind;
}

// For tests: forget the open connection and anything held in memory.
export function resetStore() {
  opening = null;
  spare = memoryBackend();
  queue = Promise.resolve();
  askedToPersist = false;
}

let askedToPersist = false;
function askToPersist() {
  if (askedToPersist) return;
  askedToPersist = true;
  try { globalOrNull("navigator")?.storage?.persist?.()?.catch?.(() => {}); } catch { /* optional */ }
}

// Writes happen one after another, so an older save can never land on top of a newer one.
function inTurn(work) {
  const result = queue.then(work);
  queue = result.catch(() => {});
  return result;
}

async function write(table, id, json, extra = {}) {
  const record = { id, at: Date.now(), json, ...extra };
  const backend = await open();
  try {
    await backend.put(table, id, record);
    await spare.del(table, id);
    return { ok: backend.kind !== "memory", kind: backend.kind, reason: backend.kind === "memory" ? "memory" : null };
  } catch (err) {
    await spare.put(table, id, record);
    return { ok: false, kind: "memory", reason: /quota/i.test(err?.name ?? "") ? "quota" : "error" };
  }
}

async function read(table, id) {
  const held = await spare.get(table, id);
  if (held) return held;
  try { return await (await open()).get(table, id); } catch { return null; }
}

async function remove(table, id) {
  await spare.del(table, id);
  try {
    await (await open()).del(table, id);
    globalOrNull("localStorage")?.removeItem(`${LOCAL_PREFIX}${table}.${id}`);
    return true;
  } catch { return false; }
}

function parseJson(text) {
  try { return JSON.parse(text, dropUnsafe); } catch { return undefined; }
}

const dropUnsafe = (key, value) =>
  (key === "__proto__" || key === "constructor" || key === "prototype" ? undefined : value);

// ---------------------------------------------------------------- saves

const summary = (state) => ({
  id: state.id,
  name: state.hero.name,
  species: state.hero.species,
  cls: state.hero.cls,
  ...(isObject(state.hero.look) ? { look: state.hero.look } : {}),
  level: state.hero.level,
  scene: state.scene,
  turn: state.turn,
  threat: state.threat,
  hardcore: Boolean(state.hardcore),
  ending: state.ending ?? null,
});

const withLog = (state, entries) =>
  (state.log?.length > entries ? { ...state, log: state.log.slice(-entries) } : state);

export async function listSaves() {
  const byId = new Map();
  let stored = [];
  try { stored = await (await open()).all("saves"); } catch { /* show what memory has */ }
  for (const record of [...stored, ...(await spare.all("saves"))]) {
    const state = checkState(parseJson(record?.json));
    if (state) byId.set(state.id, { ...summary(state), savedAt: Number(record.at) || 0 });
  }
  return [...byId.values()].sort((a, b) => b.savedAt - a.savedAt);
}

export async function loadSave(id) {
  const record = await read("saves", String(id));
  return checkState(parseJson(record?.json));
}

export async function putSave(state) {
  let json;
  let slim;
  try {
    if (!checkState(state)) return { ok: false, kind: await storageKind(), reason: "invalid" };
    json = JSON.stringify(state);
    slim = JSON.stringify(withLog(state, SLIM_LOG));
  } catch { return { ok: false, kind: await storageKind(), reason: "invalid" }; }
  const id = state.id;
  askToPersist();
  return inTurn(async () => {
    const result = await write("saves", id, json);
    if (result.reason !== "quota" || slim.length === json.length) return result;
    const second = await write("saves", id, slim); // full: keep the game, drop the old log
    if (!second.ok) await spare.put("saves", id, { id, at: Date.now(), json });
    return second;
  });
}

export async function deleteSave(id) {
  return inTurn(() => remove("saves", String(id)));
}

// The page is closing and there is no time to wait. Read back by the next open().
export function flushSave(state) {
  try {
    if (!checkState(state)) return false;
    const record = { id: state.id, at: Date.now(), json: JSON.stringify(withLog(state, SLIM_LOG)) };
    globalOrNull("localStorage").setItem(`${LOCAL_PREFIX}saves.${state.id}`, JSON.stringify(record));
    return true;
  } catch { return false; }
}

// ---------------------------------------------------------------- settings and gallery

const isObject = (v) => Boolean(v) && typeof v === "object" && !Array.isArray(v);

export async function getSettings(defaults = {}) {
  const value = parseJson((await read("kv", "settings"))?.json);
  return { ...defaults, ...(isObject(value) ? value : {}) };
}

export async function putSettings(settings) {
  let json;
  try { json = JSON.stringify(isObject(settings) ? settings : {}); } catch { return { ok: false, kind: await storageKind(), reason: "invalid" }; }
  return inTurn(() => write("kv", "settings", json));
}

export async function getGallery() {
  const value = parseJson((await read("kv", "gallery"))?.json);
  return Array.isArray(value) ? value.filter((e) => isObject(e) && typeof e.ending === "string") : [];
}

// Call when a game reaches an ending. The same game reaching the same ending counts once.
export async function recordEnding(state, ending = state?.ending) {
  if (typeof ending !== "string" || !checkState(state)) return getGallery();
  const { id, name, species, cls, level, turn } = summary(state);
  return inTurn(async () => {
    const seen = await getGallery();
    if (seen.some((e) => e.ending === ending && e.id === id)) return seen;
    const next = [...seen, { ending, id, name, species, cls, level, turn, at: Date.now() }].slice(-200);
    await write("kv", "gallery", JSON.stringify(next));
    return next;
  });
}

// ---------------------------------------------------------------- validation

const STATS = ["str", "dex", "con", "int", "wis", "cha"];
const finite = (v) => typeof v === "number" && Number.isFinite(v);
const shortText = (v, max) => typeof v === "string" && v.length > 0 && v.length <= max;
const texts = (v) => Array.isArray(v) && v.every((x) => typeof x === "string" && x.length <= 80);

const EMPTY_STATE = {
  turn: 0, hardcore: false, visited: {}, used: {}, flags: {}, threat: 0, candor: 0, strings: 0,
  shards: {}, approval: {}, companions: [], active: null, quests: {}, notes: [], ending: null,
  combat: null, pendingLevels: 0, log: [], aiChoices: [],
};
const EMPTY_HERO = {
  xp: 0, skills: [], saves: [], abilities: [], uses: {}, conditions: [], gold: 0, items: [], gear: {}, hitDice: 1,
};

function fill(target, empty) {
  const out = { ...target };
  for (const [key, blank] of Object.entries(empty)) {
    const value = out[key];
    const good = Array.isArray(blank) ? Array.isArray(value)
      : isObject(blank) ? isObject(value)
        : typeof blank === "number" ? finite(value)
          : value !== undefined;
    if (!good) out[key] = structuredCloneish(blank);
  }
  return out;
}
const structuredCloneish = (v) => (Array.isArray(v) ? [] : isObject(v) ? {} : v);

// A state the engine can load, or null. Missing containers are filled in; a broken hero is refused.
export function checkState(raw) {
  if (!isObject(raw) || raw.v !== 1) return null;
  if (!shortText(raw.id, 80) || !shortText(raw.scene, 80)) return null;
  const h = raw.hero;
  if (!isObject(h) || !shortText(h.name, 60) || !shortText(h.species, 40) || !shortText(h.cls, 40)) return null;
  if (!Number.isInteger(h.level) || h.level < 1 || h.level > 10) return null;
  if (!isObject(h.stats) || !STATS.every((s) => finite(h.stats[s]) && h.stats[s] >= 1 && h.stats[s] <= 40)) return null;
  if (!finite(h.hp) || !finite(h.maxHp) || h.maxHp < 1) return null;
  if (h.abilities !== undefined && !texts(h.abilities)) return null;
  if (Array.isArray(h.items) && !h.items.every((i) => isObject(i) && shortText(i.id, 80) && finite(i.qty))) return null;
  if (isObject(raw.combat) && !Array.isArray(raw.combat.enemies)) return null;
  const state = fill(raw, EMPTY_STATE);
  if (state.combat !== null && !isObject(state.combat)) state.combat = null;
  state.log = state.log.filter(isObject);
  state.notes = state.notes.filter((n) => typeof n === "string");
  state.hero = fill(h, EMPTY_HERO);
  state.hero.hp = Math.min(h.hp, h.maxHp);
  return state;
}

// ---------------------------------------------------------------- save codes

function crc32(bytes) {
  let crc = -1;
  for (const byte of bytes) {
    crc ^= byte;
    for (let k = 0; k < 8; k++) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
  }
  return ((crc ^ -1) >>> 0).toString(36);
}

function toBase64Url(bytes) {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(text) {
  const binary = atob(text.replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(binary, (c) => c.charCodeAt(0));
}

async function pipe(bytes, stream, limit = Infinity) {
  const reader = new Blob([bytes]).stream().pipeThrough(stream).getReader();
  const parts = [];
  let size = 0;
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > limit) {
      reader.cancel().catch(() => {});
      throw new Error("too large");
    }
    parts.push(value);
  }
  const out = new Uint8Array(size);
  let at = 0;
  for (const part of parts) { out.set(part, at); at += part.length; }
  return out;
}

// The log is cut to its last entries, so a long game still fits in a message.
export async function exportCode(state) {
  try {
    const checked = checkState(state);
    if (!checked) return null;
    const plain = new TextEncoder().encode(JSON.stringify(withLog(checked, EXPORT_LOG)));
    let mode = "P";
    let bytes = plain;
    if (typeof CompressionStream === "function") {
      try {
        bytes = await pipe(plain, new CompressionStream("deflate"));
        mode = "D";
      } catch { /* plain codes work everywhere */ }
    }
    return `CQ1${mode}.${toBase64Url(bytes)}.${crc32(bytes)}`;
  } catch { return null; }
}

const bad = (error) => ({ ok: false, error });

// knownScene(id) -> boolean, when given, sends a code from another version of the story to the
// town square instead of a scene that no longer exists.
export async function importCode(code, { knownScene } = {}) {
  try {
    const text = String(code ?? "").replace(/\s+/g, "");
    if (!text) return bad("Paste a save code first.");
    if (text.length > MAX_CODE_CHARS) return bad("That is too long to be a save code.");
    const match = /CQ(\d+)([A-Z])\.([\w-]+)\.([0-9a-z]+)/.exec(text);
    if (!match) return bad("That does not look like a save code. It should start with CQ1.");
    const [, version, mode, payload, checksum] = match;
    if (version !== "1" || !"DP".includes(mode)) return bad("That code comes from a newer version of the game.");
    const bytes = fromBase64Url(payload);
    if (crc32(bytes) !== checksum) return bad("Part of that code is missing or changed. Copy all of it and try again.");
    let plain = bytes;
    if (mode === "D") {
      if (typeof DecompressionStream !== "function") return bad("This browser is too old to open that code.");
      plain = await pipe(bytes, new DecompressionStream("deflate"), MAX_JSON_BYTES);
    }
    const state = checkState(parseJson(new TextDecoder().decode(plain)));
    if (!state) return bad("That code opened, but there is no playable save inside.");
    if (knownScene && !knownScene(state.scene)) {
      state.scene = "hub.square";
      state.combat = null;
    }
    const mine = await loadSave(state.id);
    if (mine && JSON.stringify(mine) !== JSON.stringify(state)) state.id = await freeId(state.id);
    return { ok: true, state };
  } catch { return bad("Part of that code is missing or changed. Copy all of it and try again."); }
}

// An imported save never overwrites a different one already on this device.
async function freeId(id) {
  const base = id.slice(0, 56).replace(/-c\d+$/, "");
  for (let n = 2; ; n++) {
    if (!(await loadSave(`${base}-c${n}`))) return `${base}-c${n}`;
  }
}
