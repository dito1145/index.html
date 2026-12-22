// Saves on the device: every backend, every way they fail, and save codes.
import { test, describe, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {
  checkState, deleteSave, exportCode, flushSave, getGallery, getSettings, importCode, listSaves, loadSave, putSave, putSettings,
  recordEnding, resetStore, storageKind,
} from "../js/store.js";

const wait = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });
const setGlobal = (name, value) => Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });

function newState(extra = {}) {
  return {
    v: 1, id: "game-1", seed: 7, rng: 99, turn: 4, hardcore: false, scene: "hub.inn", visited: { "hub.wake": 1 }, used: {}, flags: { met: true },
    threat: 12, candor: 2, strings: 1, shards: { cinder: "destroyed", drowned: null, hollow: null }, approval: { mira: 12 }, companions: ["oren"],
    active: "oren", quests: { main: { title: "Why", status: "active" } }, notes: ["Mira keeps a ledger."], ending: null, combat: null,
    pendingLevels: 0, aiChoices: [{ label: "Taste the soup", ruling: { skill: null } }], log: [{ turn: 1, kind: "text", text: "Nine bells. \u2603" }],
    tried: {}, ai: {},
    hero: {
      name: "Cl\u00e1ude", species: "human", cls: "fighter", level: 3, xp: 260, stats: { str: 16, dex: 12, con: 14, int: 10, wis: 10, cha: 8 },
      skills: ["athletics"], saves: ["str"], abilities: ["strike"], uses: {}, hp: 20, maxHp: 24, conditions: [], gold: 31,
      items: [{ id: "healing_potion", qty: 2 }], gear: { weapon: "iron_sword" }, hitDice: 3,
    },
    ...extra,
  };
}

// ---------------------------------------------------------------- fakes

class FakeStorage {
  constructor({ quota = Infinity, broken = false } = {}) { this.map = new Map(); this.quota = quota; this.broken = broken; }
  check() { if (this.broken) throw new DOMException("denied", "SecurityError"); }
  get length() { this.check(); return this.map.size; }
  key(i) { this.check(); return [...this.map.keys()][i] ?? null; }
  getItem(k) { this.check(); return this.map.get(k) ?? null; }
  removeItem(k) { this.check(); this.map.delete(k); }
  setItem(k, v) {
    this.check();
    let size = String(v).length;
    for (const [key, value] of this.map) if (key !== k) size += value.length;
    if (size > this.quota) throw new DOMException("full", "QuotaExceededError");
    this.map.set(k, String(v));
  }
}

// Just enough IndexedDB. Options: open "never" | "error" | "throw"; quota in characters.
class FakeIndexedDB {
  constructor(options = {}) { Object.assign(this, { open_: "ok", quota: Infinity, tables: new Map(), opened: 0 }, options); }
  open() {
    if (this.open_ === "throw") throw new DOMException("denied", "SecurityError");
    const request = {};
    this.opened++;
    const connection = { stale: false };
    this.current = connection;
    const db = {
      objectStoreNames: { contains: (n) => this.tables.has(n) },
      createObjectStore: (n) => { this.tables.set(n, new Map()); },
      close() {},
      transaction: (name) => {
        if (connection.stale) throw new DOMException("closing", "InvalidStateError");
        const tx = { error: null };
        const table = this.tables.get(name);
        const later = (fn) => {
          const r = {};
          setTimeout(() => {
            try { r.result = fn(); tx.oncomplete?.(); } catch (err) { tx.error = err; r.error = err; (err.name === "QuotaExceededError" ? tx.onabort : tx.onerror)?.(); }
          }, 0);
          return r;
        };
        tx.objectStore = () => ({
          get: (id) => later(() => structuredClone(table.get(id))),
          getAll: () => later(() => [...table.values()].map((v) => structuredClone(v))),
          delete: (id) => later(() => { table.delete(id); }),
          put: (value, id) => {
            const copy = structuredClone(value);
            return later(() => {
              let size = copy.json.length;
              for (const [key, v] of table) if (key !== id) size += v.json.length;
              if (size > this.quota) throw new DOMException("full", "QuotaExceededError");
              table.set(id, copy);
            });
          },
        });
        return tx;
      },
    };
    if (this.open_ === "never") return request;
    setTimeout(() => {
      if (this.open_ === "error") return request.onerror?.();
      request.result = db;
      if (!this.tables.size) request.onupgradeneeded?.();
      request.onsuccess?.();
    }, 0);
    return request;
  }
}

let local;
let database;
const oldNavigator = Object.getOwnPropertyDescriptor(globalThis, "navigator");
function use({ idb = null, storage = null } = {}) {
  database = idb;
  local = storage;
  setGlobal("indexedDB", idb ?? undefined);
  setGlobal("localStorage", storage ?? undefined);
  resetStore();
}
beforeEach(() => use());
afterEach(() => { if (oldNavigator) Object.defineProperty(globalThis, "navigator", oldNavigator); });

const KINDS = {
  indexeddb: () => ({ idb: new FakeIndexedDB(), storage: new FakeStorage() }),
  local: () => ({ storage: new FakeStorage() }),
  memory: () => ({}),
};

// ---------------------------------------------------------------- the same behaviour everywhere

for (const [kind, make] of Object.entries(KINDS)) {
  describe(`saves in ${kind}`, () => {
    beforeEach(() => use(make()));

    test("put, load, list, delete", async () => {
      assert.equal(await storageKind(), kind);
      const state = newState();
      const result = await putSave(state);
      assert.deepEqual([result.ok, result.kind], [kind !== "memory", kind]);
      assert.deepEqual(await loadSave("game-1"), state);
      await wait(2);
      await putSave(newState({ id: "game-2", scene: "cinder.gate", turn: 9 }));
      const list = await listSaves();
      assert.deepEqual(list.map((s) => s.id), ["game-2", "game-1"], "latest first");
      const { savedAt, ...row } = list[0];
      assert.ok(savedAt > 0);
      assert.deepEqual(row, { id: "game-2", name: "Cl\u00e1ude", species: "human", cls: "fighter", level: 3, scene: "cinder.gate", turn: 9, threat: 12, hardcore: false, ending: null });
      assert.equal(await deleteSave("game-2"), true);
      assert.equal(await loadSave("game-2"), null);
      assert.equal((await listSaves()).length, 1);
      assert.equal(await loadSave("never"), null);
    });

    test("saves made in a burst land in order", async () => {
      await Promise.all(Array.from({ length: 12 }, (_, i) => putSave(newState({ turn: i }))));
      assert.equal((await loadSave("game-1")).turn, 11);
    });

    test("a save is a copy", async () => {
      const state = newState();
      const saving = putSave(state);
      state.turn = 999;
      await saving;
      assert.equal((await loadSave("game-1")).turn, 4);
    });

    test("settings and gallery", async () => {
      assert.deepEqual(await getSettings({ sound: true, size: 1 }), { sound: true, size: 1 });
      await putSettings({ sound: false });
      assert.deepEqual(await getSettings({ sound: true, size: 1 }), { sound: false, size: 1 });
      assert.deepEqual(await getGallery(), []);
      await recordEnding(newState({ ending: "dawn" }));
      await recordEnding(newState({ ending: "dawn" }));
      await recordEnding(newState({ ending: "death", id: "game-2" }));
      await recordEnding(newState());
      assert.deepEqual((await getGallery()).map((e) => [e.ending, e.id]), [["dawn", "game-1"], ["death", "game-2"]]);
      assert.equal((await listSaves()).length, 0, "the gallery is not a save");
    });

    test("nonsense is turned away without a throw", async () => {
      const loop = newState();
      loop.flags.self = loop;
      for (const bad of [null, undefined, 7, "x", {}, { v: 1 }, newState({ hero: null }), newState({ v: 2 }), loop]) {
        assert.equal((await putSave(bad)).ok, false);
      }
      assert.deepEqual(await listSaves(), []);
      await putSettings(null);
      await putSettings(loop);
      assert.deepEqual(await getSettings({ a: 1 }), { a: 1 });
      assert.deepEqual(await recordEnding(null), []);
    });
  });
}

// ---------------------------------------------------------------- when storage misbehaves

describe("storage that fails", () => {
  test("IndexedDB that throws, errors or refuses writes gives way to localStorage", async () => {
    for (const open_ of ["throw", "error"]) {
      use({ idb: new FakeIndexedDB({ open_ }), storage: new FakeStorage() });
      assert.equal(await storageKind(), "local", open_);
    }
    use({ idb: new FakeIndexedDB({ quota: 0 }), storage: new FakeStorage() });
    assert.equal(await storageKind(), "local");
  });

  test("IndexedDB that never answers is given up on", { timeout: 8000 }, async () => {
    use({ idb: new FakeIndexedDB({ open_: "never" }), storage: new FakeStorage() });
    assert.equal(await storageKind(), "local");
  });

  test("private mode with everything blocked plays from memory and says so", async () => {
    use({ idb: new FakeIndexedDB({ open_: "throw" }), storage: new FakeStorage({ broken: true }) });
    assert.equal(await storageKind(), "memory");
    assert.deepEqual(await putSave(newState()), { ok: false, kind: "memory", reason: "memory" });
    assert.equal((await loadSave("game-1")).turn, 4);
    assert.equal(flushSave(newState()), false);
  });

  test("globals that throw when touched are survived", async () => {
    for (const name of ["indexedDB", "localStorage"]) {
      Object.defineProperty(globalThis, name, { get() { throw new DOMException("sandboxed", "SecurityError"); }, configurable: true });
    }
    resetStore();
    assert.equal(await storageKind(), "memory");
    assert.equal((await putSave(newState())).ok, false);
    assert.equal(await deleteSave("game-1"), true);
  });

  test("a full disk first drops the old log, then falls back to memory", async () => {
    const log = Array.from({ length: 80 }, (_, i) => ({ turn: i, kind: "text", text: "A long night, retold at length. ".repeat(4) }));
    const big = newState({ log });
    for (const make of [(quota) => ({ idb: new FakeIndexedDB({ quota }) }), (quota) => ({ storage: new FakeStorage({ quota }) })]) {
      use(make(6000));
      const kept = await putSave(big);
      assert.equal(kept.ok, true);
      const back = await loadSave("game-1");
      assert.equal(back.log.length, 12);
      assert.equal(back.log.at(-1).turn, 79);

      use(make(500));
      const lost = await putSave(big);
      assert.deepEqual(lost, { ok: false, kind: "memory", reason: "quota" });
      assert.equal((await loadSave("game-1")).log.length, 80, "still playable in this session");
      assert.equal((await listSaves()).length, 1);
    }
  });

  test("once there is room again, the newest save wins", async () => {
    use({ idb: new FakeIndexedDB({ quota: 500 }) });
    await putSave(newState({ turn: 5 }));
    database.quota = Infinity;
    assert.equal((await putSave(newState({ turn: 6 }))).ok, true);
    assert.equal((await loadSave("game-1")).turn, 6);
    resetStore();
    assert.equal((await loadSave("game-1")).turn, 6);
  });

  test("a connection dropped in the background is opened again", async () => {
    use({ idb: new FakeIndexedDB(), storage: new FakeStorage() });
    await putSave(newState());
    database.current.stale = true;
    assert.equal((await putSave(newState({ turn: 8 }))).ok, true);
    assert.equal((await loadSave("game-1")).turn, 8);
    assert.equal(database.opened, 2);
  });

  test("corrupt records are skipped, not fatal", async () => {
    use({ storage: new FakeStorage() });
    await putSave(newState());
    local.setItem("cq.saves.a", "{not json");
    local.setItem("cq.saves.b", JSON.stringify({ id: "b", at: 1, json: "{\"v\":1" }));
    local.setItem("cq.saves.c", JSON.stringify({ id: "c", at: 1, json: "{\"v\":1,\"id\":\"c\"}" }));
    local.setItem("cq.saves.d", "null");
    local.setItem("cq.kv.settings", "\u0000");
    local.setItem("cq.kv.gallery", JSON.stringify({ id: "gallery", at: 1, json: "{\"a\":1}" }));
    assert.deepEqual((await listSaves()).map((s) => s.id), ["game-1"]);
    for (const id of ["a", "b", "c", "d"]) assert.equal(await loadSave(id), null);
    assert.deepEqual(await getSettings({ a: 1 }), { a: 1 });
    assert.deepEqual(await getGallery(), []);
  });

  test("a save flushed while the page closes is picked up next time", async () => {
    use({ idb: new FakeIndexedDB(), storage: new FakeStorage() });
    await putSave(newState());
    await wait(3);
    assert.equal(flushSave(newState({ turn: 20 })), true);
    resetStore();
    assert.equal((await loadSave("game-1")).turn, 20);
    assert.equal(local.length, 0, "moved into the database");
    local.setItem("cq.saves.game-1", JSON.stringify({ id: "game-1", at: 5, json: JSON.stringify(newState({ turn: 1 })) }));
    resetStore();
    assert.equal((await loadSave("game-1")).turn, 20, "an older flush never wins");
  });

  test("asks once to keep the data", async () => {
    let asked = 0;
    setGlobal("navigator", { storage: { persist: async () => { asked++; throw new Error("no"); } } });
    use({ storage: new FakeStorage() });
    await putSave(newState());
    await putSave(newState());
    assert.equal(asked, 1);
  });
});

// ---------------------------------------------------------------- save codes

describe("save codes", () => {
  const compression = Object.getOwnPropertyDescriptor(globalThis, "CompressionStream");
  const expansion = Object.getOwnPropertyDescriptor(globalThis, "DecompressionStream");
  afterEach(() => {
    Object.defineProperty(globalThis, "CompressionStream", compression);
    Object.defineProperty(globalThis, "DecompressionStream", expansion);
  });

  test("round trip, compressed and plain", async () => {
    const state = newState();
    const code = await exportCode(state);
    assert.match(code, /^CQ1D\.[\w-]+\.[0-9a-z]+$/);
    assert.deepEqual(await importCode(code), { ok: true, state });
    setGlobal("CompressionStream", undefined);
    const plain = await exportCode(state);
    assert.match(plain, /^CQ1P\./);
    assert.ok(code.length < plain.length);
    assert.deepEqual((await importCode(plain)).state, state);
  });

  test("survives being pasted from a chat", async () => {
    const code = await exportCode(newState());
    const broken = code.replace(/(.{40})/g, "$1\n  ");
    assert.equal((await importCode(`  ${broken} \n`)).ok, true);
    assert.equal((await importCode(`My save: ${code}`)).ok, true);
  });

  test("a long game still makes a short code", async () => {
    const log = Array.from({ length: 80 }, (_, i) => ({ turn: i, kind: "dm", text: `Turn ${i}. The lamp gutters and somebody laughs about it.` }));
    const code = await exportCode(newState({ log }));
    assert.ok(code.length < 4000, `${code.length}`);
    const { state } = await importCode(code);
    assert.equal(state.log.length, 40);
    assert.equal(state.log.at(-1).turn, 79);
  });

  test("damaged and foreign codes are explained, never thrown", async () => {
    const code = await exportCode(newState());
    const [head, body, sum] = code.split(".");
    const flip = (s, i) => s.slice(0, i) + (s[i] === "A" ? "B" : "A") + s.slice(i + 1);
    const bad = [
      "", null, undefined, 42, "hello", "CQ1D", "CQ1D..", `${head}.${body}`, `${head}.${body}.zzz`, `${head}.${flip(body, 20)}.${sum}`,
      `${head}.${body.slice(0, -9)}.${sum}`, `CQ9D.${body}.${sum}`, `CQ1X.${body}.${sum}`, `CQ1P.${body}.${sum}`, "x".repeat(700000),
    ];
    for (const c of bad) {
      const out = await importCode(c);
      assert.equal(out.ok, false, String(c).slice(0, 30));
      assert.ok(out.error.length > 10 && !/[\u2012-\u2015]/.test(out.error));
    }
    for (let i = 0; i < body.length; i += 7) assert.equal((await importCode(`${head}.${flip(body, i)}.${sum}`)).ok, false);
    setGlobal("DecompressionStream", undefined);
    assert.match((await importCode(code)).error, /browser/);
  });

  const pack = async (value) => {
    setGlobal("CompressionStream", undefined);
    const real = JSON.stringify;
    try {
      JSON.stringify = (v, ...rest) => (v?.id === "game-1" ? real(value, ...rest) : real(v, ...rest));
      return await exportCode(newState());
    } finally { JSON.stringify = real; }
  };

  test("a well formed code with a bad save inside is refused", async () => {
    const hero = newState().hero;
    const bad = [
      [], {}, { v: 1 }, newState({ v: 3 }), newState({ id: "" }), newState({ id: 5 }), newState({ scene: "" }), newState({ hero: { ...hero, level: 99 } }),
      newState({ hero: { ...hero, stats: { str: 9999 } } }), newState({ hero: { ...hero, hp: "lots" } }), newState({ hero: { ...hero, items: [null] } }),
      newState({ combat: { enemies: 5 } }),
    ];
    for (const value of bad) assert.equal((await importCode(await pack(value))).ok, false, JSON.stringify(value).slice(0, 60));
  });

  test("missing parts are filled in, hostile keys dropped", async () => {
    const { v, id, scene, hero } = newState();
    const code = await pack(JSON.parse(`{"v":${v},"id":"${id}","scene":"${scene}","hero":${JSON.stringify(hero)},"log":"x","notes":[1,"a"],"constructor":{"x":1}}`));
    const { ok, state } = await importCode(code);
    assert.equal(ok, true);
    assert.deepEqual([state.log, state.notes, state.flags, state.combat, state.threat], [[], ["a"], {}, null, 0]);
    assert.ok(!Object.hasOwn(state, "constructor"));
  });

  test("an import never overwrites a different game", async () => {
    use({ storage: new FakeStorage() });
    const code = await exportCode(newState());
    await putSave(newState({ turn: 50 }));
    const { state } = await importCode(code);
    assert.equal(state.id, "game-1-c2");
    await putSave(state);
    assert.deepEqual((await listSaves()).map((s) => s.turn).sort(), [4, 50]);
    assert.equal((await importCode(code)).state.id, "game-1-c3");
    await putSave(newState());
    assert.equal((await importCode(code)).state.id, "game-1", "the very same game keeps its place");
  });

  test("a scene this version does not have becomes the town square", async () => {
    const code = await exportCode(newState({ scene: "hub.old_mill", combat: { enemies: [] } }));
    const { state } = await importCode(code, { knownScene: (id) => id !== "hub.old_mill" });
    assert.deepEqual([state.scene, state.combat], ["hub.square", null]);
  });

  test("exporting nonsense gives null", async () => {
    for (const bad of [null, {}, newState({ hero: 3 })]) assert.equal(await exportCode(bad), null);
  });
});

test("checkState leaves a good save alone", () => {
  const state = newState();
  assert.deepEqual(checkState(state), state);
  assert.equal(checkState(newState({ hero: { ...state.hero, hp: 900 } })).hero.hp, 24);
});

const ready = ["hub", "cinder", "drowned", "hollow", "finale"].every((f) => fs.existsSync(new URL(`../js/story/${f}.js`, import.meta.url)));
test("a real game goes out and comes back the same, and plays on", { skip: ready ? false : "js/story is not complete yet" }, async () => {
  const engine = await import("../js/engine.js");
  let { state } = engine.createGame({ name: "Claude", species: "human", cls: "wizard", seed: 11 });
  for (let i = 0; i < 30 && !state.ending; i++) {
    if (state.combat) break;
    const open = engine.sceneView(state).choices.filter((c) => !c.blocked);
    if (!open.length) break;
    state = engine.choose(state, open[i % open.length].id).state;
  }
  const plain = JSON.parse(JSON.stringify(state));
  const code = await exportCode(state);
  const back = await importCode(code);
  assert.deepEqual({ ...back.state, log: [] }, { ...plain, log: [] });
  assert.ok(code.length < 12000, `${code.length} characters`);
  assert.deepEqual(engine.sceneView(back.state), engine.sceneView(state));
  use(KINDS.indexeddb());
  await putSave(state);
  assert.deepEqual(await loadSave(state.id), plain);
});
