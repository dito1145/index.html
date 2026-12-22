// The working context every engine call runs in, plus dice checks, conditions and hero damage.
import { arr, clamp, clone, isObj, num, own } from "./util.js";
import { db, COND, SKILL_STAT, STATS, RESOLVED, SHARD_IDS, MAX_LEVEL, profAt, skillName } from "./data.js";
import { makeRng } from "../rng.js";
import { roll } from "../dice.js";
import { cond, modOf, passivesOf, itemQty, earnedLevel } from "./hero.js";

const LOG_MAX = 80;

const BLANK = () => ({
  v: 1, id: "game", seed: 1, rng: 1, turn: 0, hardcore: false, scene: "hub.wake", visited: {}, used: {}, tried: {}, flags: {},
  threat: 0, candor: 0, strings: 0, shards: { cinder: null, drowned: null, hollow: null }, approval: {},
  companions: [], active: null, quests: {}, notes: [], ending: null, combat: null, pendingLevels: 0, log: [],
  aiChoices: [], ai: {}, hero: null,
});
export { BLANK };

// A private, complete copy of a state. Fills anything an older or damaged save is missing.
export function thaw(state) {
  const blank = BLANK();
  const s = { ...blank, ...(isObj(state) ? clone(state) : {}) };
  for (const k of Object.keys(blank)) {
    const want = blank[k];
    if (Array.isArray(want) ? !Array.isArray(s[k]) : isObj(want) ? !isObj(s[k]) : false) s[k] = want;
    if (typeof want === "number" && (typeof s[k] !== "number" || !Number.isFinite(s[k]))) s[k] = want;
  }
  const h = (s.hero = isObj(s.hero) ? s.hero : {});
  for (const k of ["abilities", "conditions", "items", "skills", "saves"]) if (!Array.isArray(h[k])) h[k] = [];
  for (const k of ["stats", "uses", "gear"]) if (!isObj(h[k])) h[k] = {};
  h.level = clamp(Math.trunc(num(h.level, 1)), 1, MAX_LEVEL);
  for (const k of ["xp", "gold", "hitDice"]) h[k] = Math.max(0, num(h[k]));
  h.maxHp = Math.max(1, num(h.maxHp, 10));
  h.hp = clamp(num(h.hp, h.maxHp), 0, h.maxHp);
  if (s.combat && !(isObj(s.combat) && Array.isArray(s.combat.enemies))) s.combat = null;
  return s;
}

// Runs one engine call on a copy of the state. The generator is read from the state and written back at the end.
export function run(state, fn) {
  let s;
  try {
    s = thaw(state);
    const ctx = { s, ev: [], rng: makeRng(s.rng), depth: 0 };
    const extra = fn(ctx) || {};
    s.rng = ctx.rng.state();
    writeLog(ctx);
    return { state: s, events: ctx.ev, ...extra };
  } catch (error) {
    // Last line of defence: the player keeps the state they had.
    return { state: thaw(state), events: [{ t: "error", text: "Engine fault: " + (error && error.message) }] };
  }
}

export const emit = (ctx, t, data) => ctx.ev.push({ t, ...data });
export const fail = (ctx, text) => emit(ctx, "error", { text });
export const info = (ctx, text, data) => emit(ctx, "info", { text, ...data });

const signedText = (n) => (n > 0 ? "+" + n : String(n));

function logLine(ctx, e) {
  switch (e.t) {
    case "text": return ["text", e.text];
    case "scene": return ["scene", e.title || e.id];
    case "roll":
      if (e.who !== "hero" || e.vs !== "DC") return null;
      return ["roll", `${e.label}: ${e.total} against ${e.target}, ${e.ok ? "success" : "failure"}`];
    case "combat": return ["combat", { start: "A fight begins.", win: "The fight is won.", lose: "The fight is lost.", flee: "You get away." }[e.phase]];
    case "defeat": return ["combat", e.name + " is defeated."];
    case "down": return ["combat", "You fall."];
    case "death": return ["combat", "You die."];
    case "xp": return ["gain", `${e.amount} experience`];
    case "gold": return e.delta ? ["gain", `${signedText(e.delta)} gold`] : null;
    case "item": return ["gain", `${e.name || e.id} ${signedText(e.qty)}`];
    case "levelup": return ["gain", "Level " + e.level];
    case "rest": return ["rest", e.kind === "long" ? "A long rest." : "A short rest."];
    case "shard": return ["shard", `The ${e.id} shard: ${e.status}`];
    case "quest": return ["quest", `${e.title}: ${e.status}`];
    case "companion": return ["companion", `${e.name || e.id} ${e.joined ? "joins you" : "leaves"}`];
    case "ending": return ["ending", e.id];
    case "info": return e.quiet ? null : [e.who ? "combat" : "info", e.text];
    default: return null;
  }
}

function writeLog(ctx) {
  const s = ctx.s;
  for (const e of ctx.ev) {
    if (e.log) {
      s.log.push({ turn: s.turn, kind: e.log, text: e.text });
      continue;
    }
    const line = logLine(ctx, e);
    if (line && line[1]) s.log.push({ turn: s.turn, kind: line[0], text: String(line[1]).slice(0, 600) });
  }
  if (s.log.length > LOG_MAX) s.log = s.log.slice(-LOG_MAX);
}

export function note(ctx, kind, text) {
  ctx.s.log.push({ turn: ctx.s.turn, kind, text });
}

// ---------------------------------------------------------------- the condition language

export function test(s, c) {
  if (c === undefined || c === null || c === true) return true;
  if (c === false) return false;
  if (Array.isArray(c)) return c.every((x) => test(s, x));
  if (!isObj(c)) return false;
  const keys = Object.keys(c);
  return keys.length > 0 && keys.every((k) => testKey(s, k, c[k]));
}

const resolvedCount = (s) => SHARD_IDS.filter((id) => RESOLVED.includes(s.shards[id])).length;

function testKey(s, k, v) {
  const h = s.hero;
  switch (k) {
    case "flag": return !!own(s.flags, v);
    case "not": return !test(s, v);
    case "all": return arr(v).every((x) => test(s, x));
    case "any": return arr(v).some((x) => test(s, x));
    case "shard": {
      const now = own(s.shards, arr(v)[0]) || "unknown";
      const want = arr(v)[1];
      return want === "resolved" ? RESOLVED.includes(now) : now === want;
    }
    case "shards": return resolvedCount(s) >= num(v);
    case "approval": return num(own(s.approval, arr(v)[0])) >= num(arr(v)[1]);
    case "below": return num(own(s.approval, arr(v)[0])) <= num(arr(v)[1]);
    case "level": return h.level >= num(v);
    case "cls": return arr(v).includes(h.cls);
    case "species": return arr(v).includes(h.species);
    case "echo": return arr(v).includes(h.echo);
    case "flaw": return arr(v).includes(h.flaw);
    case "vow": return !!h.vow === !!v;
    case "has": return itemQty(h, v) > 0;
    case "gold": return h.gold >= num(v);
    case "threat": return s.threat >= num(v);
    case "companion": return s.companions.includes(v);
    case "active": return s.active === v;
    case "candor": return s.candor >= num(v);
    case "strings": return s.strings >= num(v);
    // Inside its own scene, "visited" means before this visit.
    case "visited": return num(own(s.visited, v) === true ? 1 : own(s.visited, v)) >= (s.scene === v ? 2 : 1);
    case "tag": return h.abilities.some((id) => arr((db.abilities.get(id) || {}).tags).includes(v));
    case "hardcore": return s.hardcore === !!v;
    default: return false;
  }
}

// ---------------------------------------------------------------- d20

// adv is -1, 0 or 1. A lucky hero rerolls a natural 1 once.
export function d20(ctx, adv, lucky) {
  const one = () => {
    const v = ctx.rng.int(20);
    return v === 1 && lucky ? ctx.rng.int(20) : v;
  };
  const dice = adv ? [one(), one()] : [one()];
  const kept = adv > 0 ? Math.max(...dice) : adv < 0 ? Math.min(...dice) : dice[0];
  return { dice, kept };
}

// A check succeeds on a natural 20, fails on a natural 1, and otherwise compares the total.
const passes = (die, mod, target) => die === 20 || (die !== 1 && die + mod >= target);

// The true chance of the roll above, 0 to 1. extraDie is a d4 from blessings.
export function chanceOf(mod, target, adv = 0, lucky = false, extraDie = false) {
  const spread = extraDie ? [1, 2, 3, 4] : [0];
  let total = 0;
  for (const x of spread) {
    let p = 0;
    for (let d = 1; d <= 20; d++) {
      if (!passes(d, mod + x, target)) continue;
      p += lucky ? 1 / 20 + 1 / 400 : 1 / 20;
    }
    total += adv > 0 ? 1 - (1 - p) * (1 - p) : adv < 0 ? p * p : p;
  }
  return total / spread.length;
}

export const net = (plus, minus) => (plus && !minus ? 1 : minus && !plus ? -1 : 0);

// What a skill or stat check would look like for this hero right now.
export function checkOdds(s, check, { approach, boosted = false, adv = 0 } = {}) {
  const h = s.hero;
  const p = passivesOf(h);
  const skill = own(SKILL_STAT, check.skill) ? check.skill : null;
  const stat = skill ? SKILL_STAT[skill] : STATS.includes(check.stat) ? check.stat : "wis";
  const mod = modOf(h.stats[stat]) + (skill && h.skills.includes(skill) ? profAt(h.level) : 0);
  const dc = clamp(Math.round(num(check.dc, 12)) - (approach === "pull" ? 3 : 0), 1, 40);
  const known = check.adv !== undefined && check.adv !== null && test(s, check.adv);
  const gifted = p.skillAdv.some((x) => x === skill || x === stat || x === "all");
  const lean = net(known || gifted || boosted || adv > 0, !!cond(h, "frightened") || adv < 0);
  return {
    label: skillName(skill || stat), skill, stat, dc, mod, adv: lean, lucky: p.lucky,
    chance: Math.round(chanceOf(mod, dc, lean, p.lucky) * 100),
  };
}

export function rollCheck(ctx, odds) {
  const { dice, kept } = d20(ctx, odds.adv, odds.lucky);
  const total = kept + odds.mod;
  const ok = passes(kept, odds.mod, odds.dc);
  emit(ctx, "roll", {
    who: "hero", label: odds.label, dice, kept, mod: odds.mod, total, target: odds.dc, vs: "DC",
    ok, crit: kept === 20, fumble: kept === 1, adv: odds.adv,
  });
  return ok;
}

// ---------------------------------------------------------------- conditions on a body

const who = (body) => (body.key ? { who: "enemy", key: body.key } : { who: "hero" });
const IMMUNE_BY = { poisoned: "poison", burning: "fire" };

export function addCond(ctx, body, id, turns, value) {
  const def = own(COND, id);
  if (!def) return fail(ctx, "Unknown condition: " + id), false;
  const immune = body.key ? arr((db.enemies.get(body.id) || {}).immune) : passivesOf(body).immune;
  if (!def.good && (immune.includes(id) || (IMMUNE_BY[id] && immune.includes(IMMUNE_BY[id])))) {
    info(ctx, `${nameOf(body)} ${body.key ? "is" : "are"} immune to ${def.name.toLowerCase()}.`, who(body));
    return false;
  }
  if (id === "stunned" && num(body.steady) > 0) {
    info(ctx, `${nameOf(body)} ${body.key ? "shrugs" : "shrug"} off the stun.`, who(body));
    return false;
  }
  const t = clamp(Math.round(num(turns, 2)), 1, 20);
  let v;
  if (id === "shielded" || id === "regen") {
    const fallback = id === "shielded" ? 4 + 2 * num(body.level, 1) : 1 + Math.ceil(num(body.level, 1) / 2);
    v = typeof value === "string" ? roll(value, ctx.rng).total : num(value, fallback);
    v = Math.max(1, Math.round(v * (body.key ? num(body.power, 1) : 1)));
  }
  const old = cond(body, id);
  if (old) {
    old.turns = Math.max(num(old.turns), t);
    if (v !== undefined) old.value = Math.max(num(old.value), v);
  } else {
    body.conditions.push(v === undefined ? { id, turns: t } : { id, turns: t, value: v });
  }
  emit(ctx, "cond", { ...who(body), cond: id, on: true });
  return true;
}

export function dropCond(ctx, body, id) {
  if (!cond(body, id)) return false;
  body.conditions = body.conditions.filter((c) => c.id !== id);
  emit(ctx, "cond", { ...who(body), cond: id, on: false });
  return true;
}

// Boons lose a turn as the bearer's turn starts, banes as it ends.
export function tickConds(ctx, body, good) {
  for (const c of [...body.conditions]) {
    if (!own(COND, c.id) || COND[c.id].good !== good) continue;
    c.turns = num(c.turns, 1) - 1;
    if (c.turns <= 0) dropCond(ctx, body, c.id);
  }
}

export const nameOf = (body) => (body.key ? body.name : "You");

// ---------------------------------------------------------------- hurting and healing the hero

// Returns the damage that got through. Never decides what happens at 0 hp: the caller does.
export function hurtHero(ctx, amount, type, { crit = false, dice = [], floor = 0 } = {}) {
  const h = ctx.s.hero;
  const p = passivesOf(h);
  let n = Math.max(0, Math.floor(amount));
  let why;
  if (type && p.immune.includes(type)) { n = 0; why = "immune"; }
  else if (n > 0 && (p.resist.includes(type) || cond(h, "warded"))) { n = Math.max(1, Math.floor(n / 2)); why = "resisted"; }
  n = soak(ctx, h, n, (w) => (why = w));
  const before = h.hp;
  h.hp = Math.max(Math.min(Math.max(floor, ctx.mercy || 0), before), before - n);
  emit(ctx, "damage", { who: "hero", dice, amount: n, type: type || "blunt", crit, ...(why ? { note: why } : {}) });
  return before - h.hp;
}

export function soak(ctx, body, n, say) {
  const shield = cond(body, "shielded");
  if (!shield || n <= 0) return n;
  const taken = Math.min(num(shield.value), n);
  shield.value = num(shield.value) - taken;
  if (taken) say("absorbed");
  if (shield.value <= 0) dropCond(ctx, body, "shielded");
  return n - taken;
}

export function healHero(ctx, amount) {
  const h = ctx.s.hero;
  const n = clamp(Math.floor(amount), 0, h.maxHp - h.hp);
  h.hp += n;
  emit(ctx, "heal", { who: "hero", amount: n });
  return n;
}

// ---------------------------------------------------------------- growth

export function gainXp(ctx, amount) {
  const s = ctx.s;
  const n = Math.max(0, Math.round(num(amount)));
  if (!n) return;
  const before = s.hero.level + s.pendingLevels;
  s.hero.xp += n;
  emit(ctx, "xp", { amount: n });
  const now = Math.max(before, earnedLevel(s.hero.xp));
  s.pendingLevels = now - s.hero.level;
  for (let l = before + 1; l <= now; l++) emit(ctx, "levelup", { level: l });
}

export function restHero(ctx, kind) {
  const s = ctx.s;
  const h = s.hero;
  const long = kind === "long";
  for (const id of Object.keys(h.uses)) {
    const a = db.abilities.get(id);
    if (long || !a || !isObj(a.uses) || a.uses.per !== "long") delete h.uses[id];
  }
  emit(ctx, "rest", { kind: long ? "long" : "short" });
  for (const c of [...h.conditions]) dropCond(ctx, h, c.id);
  if (long) {
    h.hitDice = h.level;
    healHero(ctx, h.maxHp);
    addThreat(ctx, 4);
    return;
  }
  // A short rest spends hit dice until the wounds are closed or half the dice are gone.
  const cls = db.classes.get(h.cls);
  const die = cls ? num(cls.hitDie, 8) : 8;
  let spend = Math.min(h.hitDice, Math.ceil(h.level / 2));
  let total = 0;
  while (spend > 0 && h.hp + total < h.maxHp) {
    total += Math.max(1, ctx.rng.int(die) + modOf(h.stats.con)) + passivesOf(h).healBonus;
    h.hitDice--;
    spend--;
  }
  if (total) healHero(ctx, total);
}

export function addThreat(ctx, delta) {
  const s = ctx.s;
  const next = clamp(s.threat + Math.round(num(delta)), 0, 100);
  const d = next - s.threat;
  s.threat = next;
  if (d) emit(ctx, "threat", { delta: d, total: next });
}
