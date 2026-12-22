// Everything about the hero that can be worked out from the hero alone.
import { arr, clamp, isObj, num, cleanText, own } from "./util.js";
import { db, STATS, SKILL_STAT, BAL, XP, MAX_LEVEL, profAt, scaled } from "./data.js";
import { parse, average } from "../dice.js";
import { makeRng } from "../rng.js";

export const modOf = (score) => Math.floor((num(score, 10) - 10) / 2);
export const STANDARD = Object.freeze([15, 14, 13, 12, 10, 8]);
export const SLOT_NAMES = ["weapon", "armor", "charm"];

export function slotOf(item) {
  if (!item) return null;
  if (SLOT_NAMES.includes(item.slot)) return item.slot;
  return SLOT_NAMES.includes(item.kind) ? item.kind : null;
}

const NO_PASSIVES = () => ({
  ac: 0, attack: 0, damage: 0, damageDice: [], critRange: 20, hpPerLevel: 0, extraAttack: 0, sneak: [], saves: 0,
  initiative: 0, skillAdv: [], resist: [], immune: [], regen: 0, relentless: false, lifesteal: 0, thorns: 0,
  healBonus: 0, firstTurn: null, lucky: false,
  // What the weapon in hand adds, which only helps attacks made with it.
  arm: { attack: 0, damage: 0, critRange: 20, sneak: [] },
});

// Sums every passive the hero carries: traits, class abilities and worn gear.
export function passivesOf(hero) {
  const p = NO_PASSIVES();
  for (const id of new Set(arr(hero.abilities))) {
    const a = db.abilities.get(id);
    if (a && isObj(a.passive)) merge(p, a.passive, a, hero.level);
  }
  const worn = new Set(SLOT_NAMES.map((s) => hero.gear && hero.gear[s]).filter(Boolean));
  for (const id of worn) {
    const item = db.items.get(id);
    if (!item || !isObj(item.passive)) continue;
    if (id !== (hero.gear && hero.gear.weapon)) { merge(p, item.passive, item, hero.level); continue; }
    const { attack, damage, critRange, sneak, ...rest } = item.passive;
    merge(p, rest, item, hero.level);
    merge(p.arm, { attack, damage, critRange, sneak }, item, hero.level);
  }
  return p;
}

function merge(p, x, source, level) {
  for (const k of ["ac", "attack", "damage", "hpPerLevel", "saves", "initiative", "regen", "thorns", "healBonus", "lifesteal"]) if (num(x[k])) p[k] += x[k];
  if (typeof x.damage === "string") p.damageDice.push(x.damage);
  const crit = num(x.critRange);
  if (crit) p.critRange = clamp(Math.min(p.critRange, crit > 9 ? crit : 20 - crit), 15, 20);
  if (x.extraAttack) p.extraAttack += num(x.extraAttack, 1);
  if (x.sneak) {
    const dice = scaled(source, x.sneak, level);
    if (parse(dice).ok) p.sneak.push(dice);
  }
  for (const k of ["skillAdv", "resist", "immune"]) {
    for (const v of arr(x[k])) if (typeof v === "string" && !p[k].includes(v)) p[k].push(v);
  }
  if (x.relentless) p.relentless = true;
  if (x.lucky) p.lucky = true;
  if (x.firstTurn) p.firstTurn = "advantage";
}

export function weaponOf(hero) {
  const item = db.items.get(hero.gear && hero.gear.weapon);
  const cls = db.classes.get(hero.cls);
  const s = hero.stats || {};
  let stat = num(s.dex, 10) > num(s.str, 10) ? "dex" : "str";
  const main = cls && cls.primary;
  if (["int", "wis", "cha"].includes(main) && num(s[main], 10) > num(s[stat], 10)) stat = main;
  if (!item || !parse(item.dice).ok) return { id: null, name: "Bare hands", dice: "1d4", type: "blunt", bonus: 0, stat, ranged: false };
  return { id: item.id, name: item.name, dice: item.dice, type: item.dmgType || "slash", bonus: num(item.bonus), stat, ranged: !!item.ranged };
}

export function armorClass(hero, passives = passivesOf(hero)) {
  const dex = modOf(own(hero.stats, "dex"));
  const wear = (base, cap) => num(base, 10) + (typeof cap === "number" ? Math.min(dex, cap) : dex);
  const cls = db.classes.get(hero.cls);
  let best = wear(10, null);
  if (cls && isObj(cls.armor)) best = Math.max(best, wear(cls.armor.base, cls.armor.dexCap));
  let extra = passives.ac;
  for (const slot of SLOT_NAMES) {
    const item = db.items.get(hero.gear && hero.gear[slot]);
    if (!item) continue;
    if (num(item.ac) >= 9) best = Math.max(best, wear(item.ac, item.dexCap) + (slot === "armor" ? num(item.bonus) : 0));
    else extra += num(item.ac);
  }
  return best + extra;
}

export function maxHpOf(hero, passives = passivesOf(hero)) {
  const cls = db.classes.get(hero.cls);
  const die = cls ? num(cls.hitDie, 8) : 8;
  const con = modOf(own(hero.stats, "con"));
  const level = clamp(num(hero.level, 1), 1, MAX_LEVEL);
  const hp = BAL.hpBase + die + con + (level - 1) * (Math.floor(die / 2) + 1 + con) + level * passives.hpPerLevel;
  return Math.max(level, Math.floor(hp));
}

// Brings maxHp back in line after a level, a new ability or a change of gear.
export function refit(hero) {
  const max = maxHpOf(hero);
  const gain = max - num(hero.maxHp, max);
  hero.maxHp = max;
  hero.hp = clamp(num(hero.hp, max) + Math.max(0, gain), 0, max);
}

export function derived(hero) {
  const passives = passivesOf(hero);
  const prof = profAt(num(hero.level, 1));
  const mods = {};
  for (const s of STATS) mods[s] = modOf(own(hero.stats, s));
  const weapon = weaponOf(hero);
  const cls = db.classes.get(hero.cls);
  const main = cls && STATS.includes(cls.primary) ? cls.primary : weapon.stat;
  const saves = {};
  for (const s of STATS) saves[s] = mods[s] + (arr(hero.saves).includes(s) ? prof : 0) + passives.saves;
  const skills = {};
  for (const [id, stat] of Object.entries(SKILL_STAT)) skills[id] = mods[stat] + (arr(hero.skills).includes(id) ? prof : 0);
  return {
    ac: armorClass(hero, passives),
    attack: mods[weapon.stat] + prof + passives.attack + passives.arm.attack + weapon.bonus,
    saveDc: 8 + prof + mods[main],
    prof, mods, passives, weapon, saves, skills,
    initiative: mods.dex + passives.initiative,
    maxHp: maxHpOf(hero, passives),
  };
}

const NAME_MAX = 24;
const VOW_MAX = 120;
const COMMON = ["perception", "history", "survival", "medicine", "athletics", "arcana"]; // for someone who knew it all already

/**
 * Six scores the old way: four six-sided dice each, the lowest left out. A hopeless hand is thrown again, by the old
 * rule: nothing above 13, or modifiers that add up to nothing.
 */
export function rollScores(seed) {
  const rng = makeRng(seed);
  for (let hand = 0; ; hand++) {
    const throws = STATS.map(() => {
      const dice = [0, 0, 0, 0].map(() => rng.int(6));
      const drop = dice.indexOf(Math.min(...dice));
      return { dice, drop, total: dice.reduce((a, b) => a + b, 0) - dice[drop] };
    });
    const totals = throws.map((t) => t.total);
    const hopeless = Math.max(...totals) <= 13 || totals.reduce((a, b) => a + modOf(b), 0) <= 0;
    if (!hopeless || hand > 50) return throws;
  }
}

// All six, each a score four dice could show, or none of them.
const fairScores = (scores) => isObj(scores) && STATS.every((s) => Number.isInteger(own(scores, s)) && scores[s] >= 3 && scores[s] <= 18);

const LOOK = ["skin", "hair", "style", "eyes", "beard"];
function cleanLook(look) {
  if (!isObj(look)) return null;
  const out = {};
  for (const k of LOOK) if (Number.isInteger(own(look, k)) && look[k] >= 0 && look[k] < 64) out[k] = look[k];
  return Object.keys(out).length ? out : null;
}
function cleanVow(vow) {
  const text = cleanText(vow, VOW_MAX).replace(/["\u201c\u201d]/g, "");
  return !text ? "" : /[.!?]$/.test(text) ? text : text + ".";
}

/** A new hero. Only name, species and cls are needed; scores, echo, vow, flaw and look come from making one by hand. */
export function previewHero({ name, species, cls, scores, echo, vow, flaw, look } = {}) {
  const sp = db.species.get(species) || db.species.values().next().value || { id: "wakened", bonus: {}, skills: [], traits: [] };
  const cl = db.classes.get(cls) || db.classes.values().next().value || { id: "fighter", stats: STATS, saves: [], skills: [], start: [], gear: [], hitDie: 8 };
  const stats = {};
  const order = [...new Set([...arr(cl.stats), ...STATS])].filter((s) => STATS.includes(s));
  order.forEach((s, i) => (stats[s] = STANDARD[i]));
  if (fairScores(scores)) for (const s of STATS) stats[s] = scores[s];
  for (const s of STATS) stats[s] = clamp(stats[s] + num(own(sp.bonus, s)), 3, 20);
  const hero = {
    name: cleanText(name, NAME_MAX) || "Kevin",
    species: sp.id,
    cls: cl.id,
    level: 1,
    xp: 0,
    stats,
    hp: 1,
    maxHp: 1,
    skills: [...new Set([...arr(cl.skills), ...arr(sp.skills)])].filter((s) => s in SKILL_STAT),
    saves: arr(cl.saves).filter((s) => STATS.includes(s)),
    abilities: [...new Set([...arr(sp.traits), ...arr(cl.start)])].filter((id) => db.abilities.has(id)),
    uses: {},
    conditions: [],
    gold: 15,
    items: [],
    gear: { weapon: null, armor: null, charm: null },
    hitDice: 1,
  };
  for (const g of arr(cl.gear)) {
    const id = isObj(g) ? g.id : g;
    const item = db.items.get(id);
    if (!item) continue;
    addItem(hero, id, isObj(g) ? num(g.qty, 1) : 1);
    const slot = slotOf(item);
    if (slot && !hero.gear[slot]) hero.gear[slot] = id;
  }
  const known = db.echoes.get(echo);
  if (known) {
    hero.echo = known.id;
    const extra = [...new Set([...arr(known.skills), ...arr(known.spare), ...COMMON])].filter((s) => s in SKILL_STAT && !hero.skills.includes(s));
    hero.skills.push(...extra.slice(0, 2));
    for (const g of arr(known.items)) if (db.items.has(g.id)) addItem(hero, g.id, num(g.qty, 1));
  }
  if (db.flaws.has(flaw)) hero.flaw = flaw;
  const sworn = cleanVow(vow);
  if (sworn) hero.vow = sworn;
  const seen = cleanLook(look);
  if (seen) hero.look = seen;
  hero.maxHp = maxHpOf(hero);
  hero.hp = hero.maxHp;
  return hero;
}

export const itemQty = (hero, id) => num((arr(hero.items).find((x) => x.id === id) || {}).qty);

// Adds or removes, never below zero. Returns the change that really happened.
export function addItem(hero, id, qty) {
  const have = itemQty(hero, id);
  const next = clamp(have + Math.trunc(num(qty, 1)), 0, 99);
  const row = hero.items.find((x) => x.id === id);
  if (row) row.qty = next;
  else if (next > 0) hero.items.push({ id, qty: next });
  if (next === 0) {
    hero.items = hero.items.filter((x) => x.id !== id);
    for (const s of SLOT_NAMES) if (hero.gear[s] === id) hero.gear[s] = null;
  }
  return next - have;
}

export const cond = (who, id) => arr(who && who.conditions).find((c) => c.id === id);

// How many levels the hero's xp has earned beyond the ones already taken.
export function earnedLevel(xp) {
  let level = 1;
  while (level < MAX_LEVEL && num(xp) >= XP[level]) level++;
  return level;
}

export function usesLeft(hero, ability) {
  if (!ability || !isObj(ability.uses)) return null;
  return Math.max(0, num(ability.uses.n, 1) - num(own(hero.uses, ability.id)));
}

export function heroUses(state) {
  const hero = state.hero;
  return arr(hero.abilities)
    .map((id) => db.abilities.get(id))
    .filter((a) => a && isObj(a.uses) && a.action !== "none")
    .map((ability) => ({ ability, id: ability.id, left: usesLeft(hero, ability), max: num(ability.uses.n, 1), per: ability.uses.per }));
}
