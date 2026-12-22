// Bots that play the game. Story mode plays whole games from hub.wake to an ending; arena mode only fights.
//   node test/bots.mjs --runs 200 [--seed 1] [--class fighter] [--verbose]
//   node test/bots.mjs --arena [--runs 400] [--levels]
import { pathToFileURL } from "node:url";
import { makeRng } from "../js/rng.js";
import { parse } from "../js/dice.js";

export const load = async (path) => {
  try { return await import(path); } catch (error) {
    if (error.code !== "ERR_MODULE_NOT_FOUND") console.error(String(path), error.message);
    return {};
  }
};

// The real engine with the real data, or as much of the data as exists.
export async function realEngine() {
  const engine = await import("../js/engine/index.js");
  const [species, classes, abilities, enemies, items, world, ...parts] = await Promise.all([
    "../js/data/species.js", "../js/data/classes.js", "../js/data/abilities.js", "../js/data/enemies.js", "../js/data/items.js", "../js/data/world.js",
    "../js/story/hub.js", "../js/story/cinder.js", "../js/story/drowned.js", "../js/story/hollow.js", "../js/story/finale.js",
  ].map(load));
  const scenes = parts.flatMap((p) => (Array.isArray(p.default) ? p.default : []));
  engine.useData({ ...species, ...classes, ...abilities, ...enemies, ...items, ...world, SCENES: scenes });
  return { engine, scenes, missing: ["hub", "cinder", "drowned", "hollow", "finale"].filter((_, i) => !Array.isArray(parts[i].default)) };
}

// ---------------------------------------------------------------- fighting sense

const avgOf = (dice) => parse(dice).avg;
function diceAt(a, base, level) {
  let best = base;
  for (const s of a.scale || []) if (s.level <= level) best = s.dice;
  return best;
}

// Rough worth of an action in hit points. Good enough to play like a person who reads the cards.
function worth(engine, view, act) {
  const { db } = engine;
  const h = view.hero;
  const foes = view.enemies.filter((e) => e.alive);
  const incoming = foes.reduce((n, e) => n + (e.conditions.some((c) => c.id === "stunned") ? 0 : (e.intent && e.intent.damage) || 6) * 0.65, 0);
  const a = act.id === "strike" ? null : db.abilities.get(act.id);
  const w = h.weapon;
  const armed = w.bonus + h.passives.arm.damage;
  const blow = avgOf(w.dice) + h.mods[w.stat] + h.passives.damage + armed;
  const myHit = blow * 0.7 * (1 + h.passives.extraAttack);
  const missing = h.maxHp - h.hp;
  const boss = foes.some((e) => e.boss);
  const pool = foes.reduce((n, e) => n + e.hp, 0);
  let best = { value: 0, target: foes[0] && foes[0].key };
  const targets = act.target === "enemy" ? foes : [foes[0]];
  for (const e of targets) {
    let v = 0;
    const hitOn = (x) => {
      const p = ((act.odds && act.odds[x.key]) ?? 100) / 100;
      let dmg = 0;
      if (!a) dmg = blow * (1 + h.passives.extraAttack);
      else if (a.damage) {
        const stat = a.damage.stat ? h.mods[(a.roll && a.roll.stat) || w.stat] : 0;
        dmg = (avgOf(diceAt(a, a.damage.dice, h.level)) + stat + h.passives.damage + (a.kind === "attack" ? armed : 0)) * (a.hits || 1);
        if (act.combo && act.combo.on.includes(x.key)) dmg += avgOf(act.combo.dice) * (act.combo.consume ? 1 : a.hits || 1);
      }
      const type = a ? a.damage && a.damage.type : w.type;
      if (x.immune.includes(type)) dmg = 0;
      else if (x.resist.includes(type)) dmg /= 2;
      else if (x.vulnerable.includes(type)) dmg *= 1.5;
      let n = Math.min(x.hp, dmg * p + (a && a.half ? (dmg * (1 - p)) / 2 : 0));
      if (n >= x.hp * 0.95) n += 4; // finishing someone is worth a little more
      const threat = ((x.intent && x.intent.damage) || 6) * 0.65;
      for (const c of (a && a.apply) || []) {
        if (c.to === "self" || x.conditions.some((y) => y.id === c.cond)) continue;
        n += p * ({ stunned: x.steady ? 0 : threat * c.turns * 1.2, weakened: threat * 0.5 * c.turns, frightened: threat * 0.25 * c.turns, poisoned: (threat * 0.25 + 2.5) * c.turns, burning: 3.5 * c.turns, marked: myHit * 0.25 * Math.min(2, c.turns), slowed: myHit * 0.1 * c.turns }[c.cond] || 0);
        // Set up a follow-up that is ready to go.
        const next = view.actions.find((o) => o.combo && o.combo.cond === c.cond && o.id !== act.id && o.left !== 0 && (o.action !== "quick" || act.action !== "quick"));
        if (next) n += p * avgOf(next.combo.dice) * 0.6;
      }
      return n;
    };
    if (act.target === "enemy") v += hitOn(e);
    else if (act.target === "all") for (const x of foes) v += hitOn(x);
    if (a && a.heal) v += Math.min(missing, avgOf(diceAt(a, a.heal.dice, h.level))) * (h.hp < h.maxHp * 0.5 ? 1.3 : 0.5);
    for (const c of (a && a.apply) || []) {
      if (c.to !== "self" || h.conditions.some((y) => y.id === c.cond)) continue;
      v += { shielded: Math.min(c.value || 8, incoming * c.turns) * 0.9, warded: incoming * 0.5 * Math.min(2, c.turns), hidden: incoming * 0.3 + myHit * 0.25, hasted: myHit * c.turns, blessed: myHit * 0.12 * c.turns + 1, regen: Math.min(missing, (c.value || 4) * c.turns), marked: -incoming * 0.25, weakened: -myHit * c.turns, burning: -3.5 * c.turns, slowed: -2 }[c.cond] || 0;
    }
    if (a && a.uses && !boss) v *= a.uses.per === "long" ? (pool > myHit * 3 ? 0.7 : 0.3) : pool > myHit * 1.5 ? 0.9 : 0.55;
    if (v > best.value) best = { value: v, target: e && e.key };
  }
  return best;
}

export function botTurn(engine, state, rng) {
  const view = engine.combatView(state);
  const h = view.hero;
  const low = h.hp < h.maxHp * 0.45;
  if (view.companion && view.companion.ready && (view.round >= 2 || low)) return { type: "companion", target: weakest(view) };
  const options = [];
  for (const act of view.actions) {
    if (!act.ready) continue;
    const w = worth(engine, view, act);
    options.push({ kind: act.action, value: w.value, move: { type: "ability", id: act.id, target: w.target } });
  }
  for (const it of view.items) {
    if (!it.ready) continue;
    const use = engine.db.items.get(it.id).use;
    if (use.heal && low) options.push({ kind: it.action, value: Math.min(h.maxHp - h.hp, avgOf(use.heal)) * 1.3, move: { type: "item", id: it.id } });
    else if (use.ability && it.target !== "self" && view.enemies.some((e) => e.boss)) options.push({ kind: it.action, value: 6, move: { type: "item", id: it.id, target: weakest(view) } });
    else if (use.cure) options.push({ kind: it.action, value: 4, move: { type: "item", id: it.id } });
  }
  options.sort((a, b) => b.value - a.value);
  const quick = options.filter((o) => o.kind === "quick" && o.value > 1.5);
  const main = options.filter((o) => o.kind === "main" && o.value > 0);
  if (quick.length && view.quick > 0) return quick[0].move;
  // The next blows are on show: guard when they could be the last.
  const coming = view.enemies.reduce((n, e) => n + (e.alive && e.intent && !e.conditions.some((c) => c.id === "stunned") ? e.intent.damage : 0), 0);
  const pool = view.enemies.reduce((n, e) => n + (e.alive ? e.hp : 0), 0);
  if (view.main === 1 && coming >= h.hp && coming < h.hp * 2 && !h.conditions.some((c) => c.id === "warded") && !(main[0] && main[0].value >= pool)) return { type: "defend" };
  if (main.length && view.main > 0) return main[main.length > 1 && rng.next() < 0.1 ? 1 : 0].move;
  return { type: "end" };
}
const weakest = (view) => view.enemies.filter((e) => e.alive).sort((a, b) => a.hp - b.hp)[0].key;

export const problems = (events) => events.filter((e) => e.t === "error");

// ---------------------------------------------------------------- arena

function takeLevels(engine, state, rng) {
  while (state.pendingLevels > 0) {
    const o = engine.levelOptions(state);
    if (!o) break;
    const cls = engine.db.classes.get(state.hero.cls);
    const stat = o.stat ? (cls.stats || []).find((s) => state.hero.stats[s] < 20) || "con" : undefined;
    const ability = o.abilities.length ? o.abilities[rng.int(o.abilities.length) - 1].id : undefined;
    const r = engine.levelUp(state, { ability, stat });
    if (problems(r.events).length) throw new Error("levelUp: " + problems(r.events)[0].text);
    state = r.state;
  }
  return state;
}

// Spends roughly what a hero of this level would have earned.
export function outfit(engine, state, budget) {
  const { db } = engine;
  const best = (kind, score) => [...db.items.values()].filter((i) => i.kind === kind && i.price > 0 && i.price <= budget).sort((a, b) => score(b) - score(a))[0];
  const tryOn = (id) => {
    if (!id) return;
    const h = { ...state.hero, items: [...state.hero.items, { id, qty: 1 }] };
    const next = engine.equip({ ...state, hero: h }, id).state;
    const before = engine.derived(state.hero);
    const after = engine.derived(next.hero);
    const score = (d) => d.ac * 1.5 + d.attack * 1.5 + avgOf(d.weapon.dice) + d.weapon.bonus + d.passives.damage + d.passives.arm.damage;
    if (score(after) > score(before)) state = next;
  };
  tryOn((best("weapon", (i) => avgOf(i.dice) + 2 * (i.bonus || 0)) || {}).id);
  for (const i of db.items.values()) if (i.kind === "armor" && i.price > 0 && i.price <= budget && i.ac) tryOn(i.id);
  const potion = db.items.has("healing_potion") ? "healing_potion" : null;
  if (potion) state = { ...state, hero: { ...state.hero, items: [...state.hero.items.filter((i) => i.id !== potion), { id: potion, qty: 2 }] } };
  return state;
}

/** With --made: thrown scores put where they do most good, and an echo, a vow and a fault, as a player would have. */
const MADE = process.argv.includes("--made");
function madeBy(engine, cls, species, seed) {
  if (!MADE) return {};
  const usual = engine.previewHero({ cls, species }).stats;
  const order = Object.keys(usual).sort((a, b) => usual[b] - usual[a]);
  const totals = engine.rollScores(seed).map((t) => t.total).sort((a, b) => b - a);
  const pick = (map, k) => [...map.keys()][(seed * 7 + k) % map.size];
  return { scores: Object.fromEntries(order.map((k, i) => [k, totals[i]])), echo: pick(engine.db.echoes, 1), flaw: pick(engine.db.flaws, 3), vow: "I'll ask why before I say yes." };
}

export function heroAt(engine, cls, species, level, rng, seed) {
  const { XP } = engine;
  let { state } = engine.createGame({ name: "Bot", cls, species, seed, ...madeBy(engine, cls, species, seed) });
  state.combat = null;
  state.pendingLevels = level - 1;
  state.hero.xp = XP[level - 1];
  state = takeLevels(engine, state, rng);
  state = outfit(engine, state, 25 + 32 * (level - 1));
  state.hero.hp = state.hero.maxHp;
  return state;
}

export function fight(engine, state, enemies, rng) {
  const rec = { rounds: 0, win: false, hp: 0, errors: [], turns: 0, over: false };
  engine.useData({ SCENES: ARENA(enemies) });
  let r = engine.choose({ ...state, scene: "pit", combat: null }, "go");
  rec.errors.push(...problems(r.events));
  let s = r.state;
  while (s.combat && rec.turns++ < 400) {
    rec.rounds = s.combat.round;
    r = engine.act(s, botTurn(engine, s, rng));
    rec.errors.push(...problems(r.events));
    if (problems(r.events).length) { r = engine.act(r.state, { type: "end" }); }
    s = r.state;
  }
  rec.over = !s.combat;
  rec.level = s.hero.level;
  rec.win = s.scene === "won";
  rec.hp = rec.win ? s.hero.hp / s.hero.maxHp : 0;
  return rec;
}
const ARENA = (enemies) => [
  { id: "pit", text: ["Sand."], choices: [{ id: "go", label: "Go", goto: "ring" }] },
  { id: "ring", text: ["Sand."], combat: { enemies, win: "won", lose: "lost" } },
  { id: "won", text: ["Quiet."], choices: [] }, { id: "lost", text: ["Quiet."], choices: [] },
  { id: "hub.wake", text: ["Quiet."], choices: [] }, { id: "hub.wake_again", text: ["Quiet."], choices: [] },
];

class Tally {
  constructor() { this.n = 0; this.w = 0; this.r = 0; this.h = 0; this.l = 0; this.f = 0; }
  add(x) { this.n++; this.r += x.rounds; this.l += x.level || 0; this.f += x.from || 1; if (x.win) { this.w++; this.h += x.hp; } }
  get row() { return { fights: this.n, win: pct(this.w / this.n), hpLeft: pct(this.h / Math.max(1, this.w)), rounds: +(this.r / this.n).toFixed(1), level: (this.l / this.n).toFixed(1), from: pct(this.f / this.n) }; }
}
const pct = (x) => Math.round(x * 100) + "%";
const bump = (map, k, x) => { if (!map.has(k)) map.set(k, new Tally()); map.get(k).add(x); };
const table = (title, map, sort = true) => {
  console.log("\n" + title);
  const rows = [...map.entries()];
  if (sort) rows.sort((a, b) => a[1].w / a[1].n - b[1].w / b[1].n);
  const wide = Math.max(8, ...rows.map(([k]) => k.length));
  for (const [k, t] of rows) {
    const r = t.row;
    console.log(`  ${k.padEnd(wide)}  ${String(r.fights).padStart(5)} fights  win ${r.win.padStart(4)}  hp left ${r.hpLeft.padStart(4)}  rounds ${String(r.rounds).padEnd(4)}  hero level ${r.level}, starting at ${r.from}`);
  }
};

// The fights the story really stages, by hero level; or plausible ones when the story is missing.
function arenaGroups(engine, scenes, level) {
  const { db } = engine;
  const lv = (id) => (db.enemies.get(id) || { level: 1 }).level;
  const foes = [...db.enemies.values()].filter((e) => !e.boss);
  const near = (lo, hi) => foes.filter((e) => e.level >= lo && e.level <= hi).map((e) => e.id);
  const pick = (list, rng) => list[rng.int(list.length) - 1];
  return (rng) => {
    const staged = scenes.filter((s) => s.combat && !s.combat.enemies.some((id) => (db.enemies.get(id) || {}).boss) && Math.abs(Math.max(...s.combat.enemies.map(lv)) - level) <= 1);
    if (staged.length > 3 && rng.next() < 0.6) return pick(staged, rng).combat.enemies;
    const n = rng.int(3);
    if (n === 1) return [pick(near(Math.min(level, 7), level + 1), rng)];
    if (n === 2) return [pick(near(level - 1, level), rng) || pick(near(5, 8), rng), pick(near(level - 2, level), rng) || pick(near(5, 8), rng)];
    const small = near(Math.max(1, level - 2), Math.max(1, level - 1));
    return [0, 1, 2].map(() => pick(small.length ? small : near(5, 7), rng));
  };
}

async function arena({ runs, seed, only }) {
  const { engine, scenes } = await realEngine();
  const { db } = engine;
  const rng = makeRng(seed);
  const classes = [...db.classes.keys()].filter((c) => !only || c === only);
  const species = [...db.species.keys()];
  const normal = { all: new Map(), cls: new Map(), level: new Map(), size: new Map(), foe: new Map() };
  const boss = { all: new Map(), cls: new Map(), foe: new Map() };
  const errors = new Map();
  const bosses = [...db.enemies.values()].filter((e) => e.boss);
  const one = (cls, level, group) => {
    const s = heroAt(engine, cls, species[rng.int(species.length) - 1], level, rng, rng.int(1e9));
    const r = fight(engine, s, group, rng);
    for (const e of r.errors) errors.set(e.text, (errors.get(e.text) || 0) + 1);
    if (!r.over) errors.set("endless fight", (errors.get("endless fight") || 0) + 1);
    return r;
  };
  for (const cls of classes) {
    for (let i = 0; i < runs; i++) {
      const level = rng.int(9);
      const group = arenaGroups(engine, scenes, level)(rng);
      const r = one(cls, level, group);
      bump(normal.all, "normal", r);
      bump(normal.cls, cls, r);
      bump(normal.level, "level " + level, r);
      bump(normal.size, group.length + (group.length > 1 ? " foes" : " foe"), r);
      for (const id of new Set(group)) bump(normal.foe, id, r);
    }
    for (let i = 0; i < runs / 2; i++) {
      const b = bosses[rng.int(bosses.length) - 1];
      const r = one(cls, b.level, [b.id]);
      bump(boss.all, "boss", r);
      bump(boss.cls, cls, r);
      bump(boss.foe, b.id, r);
    }
  }
  table("Normal fights", normal.all);
  table("Normal, by class", normal.cls);
  table("Normal, by level", new Map([...normal.level].sort()), false);
  table("Normal, by number of foes", normal.size, false);
  table("Normal, by foe", normal.foe);
  table("Bosses", boss.all);
  table("Bosses, by class", boss.cls);
  table("Bosses, by boss", boss.foe);
  if (errors.size) console.log("\nErrors", Object.fromEntries(errors));
  else console.log("\nNo errors.");
}

// ---------------------------------------------------------------- whole games

export function playStory(engine, { cls, species, seed, maxSteps = 900 }) {
  const rng = makeRng(seed);
  const rec = { cls, species, steps: 0, ending: null, stuck: null, errors: [], visited: new Set(), fights: [], deaths: 0, level: 1, threat: 0, taken: new Map(), rests: 0 };
  let r = engine.createGame({ name: "Bot", cls, species, seed, ...madeBy(engine, cls, species, seed) });
  let s = r.state;
  let current = null;
  const watch = (res, where) => {
    for (const e of res.events) {
      if (e.t === "error") rec.errors.push(where + ": " + e.text);
      if (e.t === "scene") rec.visited.add(e.id);
      if (e.t === "death") rec.deaths++;
      if (e.t === "combat" && e.phase === "start") current = { group: (e.enemies || []).map((k) => k.replace(/_\d+$/, "")), scene: res.state.scene, level: s.hero.level, rounds: 1, from: s.hero.hp / s.hero.maxHp };
      if (e.t === "combat" && e.phase !== "start" && current) {
        rec.fights.push({ ...current, win: e.phase === "win", fled: e.phase === "flee", hp: res.state.hero.hp / res.state.hero.maxHp, boss: current.group.some((id) => (engine.db.enemies.get(id) || {}).boss) });
        current = null;
      }
    }
    if (res.state.combat && current) { current.rounds = res.state.combat.round; }
    s = res.state;
  };
  watch(r, "createGame");
  while (rec.steps++ < maxSteps && !s.ending) {
    if (s.combat) { watch(engine.act(s, botTurn(engine, s, rng)), "fight at " + s.scene); continue; }
    if (s.pendingLevels > 0) {
      const o = engine.levelOptions(s);
      if (!o) { rec.errors.push("no options for a pending level"); break; }
      s = takeLevels(engine, s, rng);
      continue;
    }
    if (s.scene === "hub.market" || (s.scene === "hub.square" && s.hero.gold > 60)) s = shop(engine, s, rng);
    const view = engine.sceneView(s);
    // Whatever is on offer must be accepted.
    if (rec.steps % 5 === 0) for (const c of view.choices) for (const e of problems(engine.choose(s, c.id, c.boosts.length ? { boost: c.boosts[0] } : {}).events)) rec.errors.push(`offered but refused, ${s.scene}.${c.id}: ${e.text}`);
    if (!view.paragraphs.length) rec.errors.push("nothing to read in " + s.scene);
    if (!view.choices.length) { rec.stuck = s.scene; break; }
    if (view.choices[0].id === "_leave") rec.errors.push("no way out of " + s.scene);
    // Between scenes: patch up, dress up.
    const frac = s.hero.hp / s.hero.maxHp;
    if (frac < 0.6 && s.hero.hitDice > 0) { watch(engine.rest(s, "short"), "rest"); rec.rests++; continue; }
    if (frac < 0.45 && s.hero.hitDice === 0) { watch(engine.rest(s, "long"), "rest"); rec.rests++; continue; }
    for (const { id } of s.hero.items) {
      const item = engine.db.items.get(id);
      const slot = engine.slotOf(item);
      if (slot && s.hero.gear[slot] !== id) s = better(engine, s, id);
    }
    const scored = view.choices.map((c) => {
      const n = rec.taken.get(s.scene + "." + c.id) || 0;
      const raw = (engine.db.scenes.get(s.scene).choices || []).find((x) => x.id === c.id) || {};
      const seen = raw.goto && rec.visited.has(raw.goto) ? 0.45 : 1;
      return { c, w: (seen * (c.check ? 0.4 + c.check.chance / 100 : 1)) / (1 + 3 * n * n) + 0.001 };
    });
    let pick = rng.next() * scored.reduce((n, x) => n + x.w, 0);
    const { c } = scored.find((x) => (pick -= x.w) < 0) || scored[0];
    rec.taken.set(s.scene + "." + c.id, (rec.taken.get(s.scene + "." + c.id) || 0) + 1);
    watch(engine.choose(s, c.id, c.boosts.length && rng.next() < 0.6 ? { boost: c.boosts[0] } : {}), s.scene + "." + c.id);
  }
  rec.ending = s.ending;
  rec.level = s.hero.level;
  rec.threat = s.threat;
  rec.turns = s.turn;
  rec.gold = s.hero.gold;
  if (!s.ending && !rec.stuck) rec.stuck = "step limit at " + s.scene;
  return rec;
}

function better(engine, s, id) {
  const next = engine.equip(s, id).state;
  const score = (d) => d.ac * 1.5 + d.attack * 1.5 + avgOf(d.weapon.dice) + d.weapon.bonus + d.passives.damage + d.passives.arm.damage + d.passives.regen + d.passives.resist.length + d.maxHp / 6;
  return score(engine.derived(next.hero)) > score(engine.derived(s.hero)) ? next : s;
}

function shop(engine, s) {
  const potion = engine.db.items.get("healing_potion");
  while (potion && s.hero.gold >= potion.price && (s.hero.items.find((i) => i.id === potion.id) || { qty: 0 }).qty < 2) s = engine.buy(s, potion.id).state;
  for (const i of engine.db.items.values()) {
    if (!["armor", "weapon"].includes(i.kind) || !(i.price > 0) || i.price > s.hero.gold || s.hero.items.some((x) => x.id === i.id)) continue;
    if (i.price > 120 && !i.bonus) continue;
    const owned = engine.buy(s, i.id).state;
    const worn = better(engine, owned, i.id);
    if (worn !== owned) s = worn;
  }
  return s;
}

async function story({ runs, seed, only, verbose }) {
  const { engine, scenes, missing } = await realEngine();
  if (missing.length) console.log("Missing story files:", missing.join(", "));
  const { db } = engine;
  const rng = makeRng(seed);
  const classes = [...db.classes.keys()].filter((c) => !only || c === only);
  const species = [...db.species.keys()];
  const visited = new Set();
  const byClass = new Map();
  const byGroup = new Map();
  const bosses = new Map();
  const endings = {};
  const stuck = {};
  const errors = {};
  let turns = 0;
  let deaths = 0;
  let levels = 0;
  let done = 0;
  let threat = 0;
  let fights = 0;
  const games = [];
  for (let i = 0; i < runs; i++) {
    const cls = classes[i % classes.length];
    const rec = playStory(engine, { cls, species: species[rng.int(species.length) - 1], seed: rng.int(1e9) });
    games.push(rec);
    for (const id of rec.visited) visited.add(id);
    for (const f of rec.fights) {
      if (f.fled) continue;
      bump(byClass, cls, f);
      bump(f.boss ? bosses : byGroup, [...f.group].sort().join(" + ") || f.scene, f);
    }
    for (const e of new Set(rec.errors)) errors[e] = (errors[e] || 0) + 1;
    if (rec.stuck) stuck[rec.stuck] = (stuck[rec.stuck] || 0) + 1;
    else { endings[rec.ending] = (endings[rec.ending] || 0) + 1; done++; }
    turns += rec.turns;
    deaths += rec.deaths;
    levels += rec.level;
    threat += rec.threat;
    fights += rec.fights.length;
    if (verbose) console.log(cls, rec.species, "level", rec.level, "turns", rec.turns, "deaths", rec.deaths, "ending", rec.ending, rec.stuck || "");
  }
  table("Fights by class", byClass);
  table("Fights by group", byGroup);
  table("Boss fights", bosses);
  console.log("\nGames", runs, "finished", done, "average turns", Math.round(turns / runs), "fights", (fights / runs).toFixed(1), "deaths", (deaths / runs).toFixed(2), "final level", (levels / runs).toFixed(1), "final threat", Math.round(threat / runs));
  console.log("Endings", endings);
  console.log("Stuck", stuck);
  console.log("Errors", errors);
  console.log("Unvisited scenes", scenes.map((s) => s.id).filter((id) => !visited.has(id)));
}

if (process.env.NODE_TEST_CONTEXT && import.meta.url === pathToFileURL(process.argv[1] || "").href) {
  // Under `node --test` this file is a quick smoke test: one short game for each class.
  const { test } = await import("node:test");
  test("bots play without errors", async () => {
    const { engine } = await realEngine();
    const bad = [];
    const species = [...engine.db.species.keys()];
    [...engine.db.classes.keys()].forEach((cls, i) => {
      const rec = playStory(engine, { cls, species: species[i % species.length], seed: 100 + i, maxSteps: 150 });
      if (rec.stuck && !rec.stuck.startsWith("step limit")) bad.push(`${cls}: stuck in ${rec.stuck}`);
      bad.push(...new Set(rec.errors));
    });
    if (bad.length) throw new Error(bad.join("\n"));
  });
} else if (import.meta.url === pathToFileURL(process.argv[1] || "").href) {
  const arg = (name, fallback) => {
    const i = process.argv.indexOf("--" + name);
    return i < 0 ? fallback : process.argv[i + 1] === undefined || process.argv[i + 1].startsWith("--") ? true : process.argv[i + 1];
  };
  const options = { runs: Number(arg("runs", arg("arena", false) ? 120 : 200)) || 100, seed: Number(arg("seed", 7)), only: arg("class", null), verbose: !!arg("verbose", false) };
  await (arg("arena", false) ? arena : story)(options);
}
