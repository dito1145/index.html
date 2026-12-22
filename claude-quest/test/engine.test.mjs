// Unit tests for the rules engine, on small fixtures. No game content is loaded here.
import { test, describe, beforeEach } from "node:test";
import assert from "node:assert/strict";
import * as E from "../js/engine/index.js";
import { makeRng } from "../js/rng.js";
import { parse, roll } from "../js/dice.js";

const ability = (o) => ({
  name: o.id, text: "t", kind: "attack", action: "main", uses: null, target: "enemy", roll: null, damage: null, hits: 1, half: false,
  scale: [], heal: null, apply: [], tags: [], passive: null, ...o,
});
const passive = (id, p) => ability({ id, kind: "passive", action: "none", target: "self", passive: p });
const move = (o) => ({ name: o.id, text: "warning", weight: 1, type: "attack", dice: "1d4", dmgType: "slash", hits: 1, apply: [], when: "always", cooldown: 0, ...o });
const foe = (o) => ({
  name: o.id, text: "t", level: 1, hp: 30, ac: 10, atk: 4, dc: 12, init: -20, size: "medium", resist: [], vulnerable: [], immune: [], boss: false,
  xp: 10, gold: [0, 0], loot: [], moves: [move({ id: "hit" })], ...o,
});

const ABILITIES = [
  ability({ id: "bolt", kind: "spell", roll: { type: "attack", stat: "int" }, damage: { dice: "1d8", stat: true, type: "fire" }, scale: [{ level: 5, dice: "2d8" }], tags: ["fire"] }),
  ability({ id: "sure", roll: null, damage: { dice: "10", stat: false, type: "force" }, uses: { n: 1, per: "short" } }),
  ability({ id: "icy", roll: null, damage: { dice: "10", stat: false, type: "cold" } }),
  ability({ id: "blast", kind: "spell", target: "all", roll: { type: "save", save: "dex", stat: "int" }, damage: { dice: "20", stat: false, type: "fire" }, half: true, uses: { n: 2, per: "long" } }),
  ability({ id: "mend", kind: "heal", action: "quick", target: "self", heal: { dice: "2d4", stat: "wis" }, uses: { n: 1, per: "short" } }),
  ability({ id: "guard", kind: "guard", action: "quick", target: "self", apply: [{ to: "self", cond: "shielded", turns: 2, value: 8 }], uses: { n: 1, per: "short" } }),
  ability({ id: "haste", kind: "buff", action: "quick", target: "self", apply: [{ to: "self", cond: "hasted", turns: 1 }] }),
  ability({ id: "stun", kind: "debuff", action: "quick", apply: [{ to: "target", cond: "stunned", turns: 1 }] }),
  ability({ id: "vanish", kind: "buff", action: "quick", target: "self", apply: [{ to: "self", cond: "hidden", turns: 2 }], tags: ["stealth"], uses: { n: 1, per: "long" } }),
  ability({ id: "many", roll: { type: "attack", stat: "str" }, damage: { dice: "1", stat: false, type: "slash" }, hits: 3 }),
  ability({ id: "chalk", action: "quick", apply: [{ to: "target", cond: "marked", turns: 3 }] }),
  ability({ id: "snap", roll: null, damage: { dice: "5", stat: false, type: "slash" }, hits: 2, combo: { cond: "marked", dice: "10", consume: true, scale: [{ level: 5, dice: "30" }] } }),
  ability({ id: "echo", roll: null, damage: { dice: "5", stat: false, type: "slash" }, hits: 2, combo: { cond: "marked", dice: "10", consume: false } }),
  ability({ id: "oops", roll: null, damage: { dice: "5", stat: false, type: "slash" }, combo: { cond: "nonsense", dice: "x" } }),
  ability({ id: "flask", roll: null, damage: { dice: "6", stat: false, type: "fire" }, apply: [{ to: "target", cond: "burning", turns: 2 }] }),
  ability({ id: "oddity", apply: [{ to: "target", cond: "nonsense", turns: 1 }], roll: null, damage: { dice: "banana", type: "x" } }),
  passive("tough", { hpPerLevel: 2 }), passive("spiky", { thorns: 3 }), passive("extra", { extraAttack: 1 }), passive("stubborn", { relentless: true }),
  passive("lucky", { lucky: true }), passive("keen", { critRange: 18 }), passive("sneaky", { sneak: "2d6" }), passive("sneakier", { sneak: "1d6" }),
  passive("fireproof", { resist: ["fire"], immune: ["poison"] }), passive("troll", { regen: 4 }), passive("bloody", { lifesteal: 0.5 }),
  passive("silver", { skillAdv: ["persuasion"] }), passive("wise", { saves: 3, ac: 1, attack: 1, damage: 2, initiative: 50, healBonus: 5 }),
];

const ENEMIES = [
  foe({ id: "dummy", moves: [move({ id: "pat", type: "buff", dice: null, apply: [{ to: "self", cond: "blessed", turns: 1 }], when: "first" }), move({ id: "tap", dice: "1" })] }),
  foe({ id: "wall", hp: 100000, ac: 0, atk: -50, moves: [move({ id: "tap", dice: "1" })] }),
  foe({ id: "weak", hp: 1, xp: 120, gold: [5, 5], loot: [{ id: "potion", chance: 1 }, { id: "ghost_item", chance: 1 }] }),
  foe({ id: "killer", hp: 9999, atk: 90, moves: [move({ id: "crush", dice: "500", dmgType: "blunt" })] }),
  foe({ id: "venom", hp: 9999, dc: 99, moves: [move({ id: "spit", type: "save", save: "con", dice: "1", apply: [{ to: "target", cond: "poisoned", turns: 2 }] })] }),
  foe({ id: "bopper", hp: 9999, dc: 99, moves: [move({ id: "bop", type: "save", save: "con", dice: "1", apply: [{ to: "target", cond: "stunned", turns: 1 }] })] }),
  foe({ id: "caller", hp: 9999, moves: [move({ id: "call", type: "summon", summon: "weak" })] }),
  foe({ id: "medic", hp: 200, moves: [move({ id: "patch", type: "heal", dice: "20" }), move({ id: "poke", dice: "1", weight: 0 })] }),
  foe({ id: "frosty", hp: 1000, resist: ["fire"], vulnerable: ["cold"], immune: ["poison", "force"] }),
  foe({ id: "fast", init: 99, moves: [move({ id: "tap", dice: "1" })] }),
  foe({ id: "tyrant", boss: true, level: 5, hp: 100 }),
  foe({ id: "broken", moves: [{ id: 5 }, null, move({ id: "eh", type: "summon", summon: "nobody" })] }),
];

const ITEMS = [
  { id: "sword", name: "Sword", kind: "weapon", price: 20, dice: "1d8", dmgType: "slash" },
  { id: "magic_sword", name: "Magic Sword", kind: "weapon", price: 200, dice: "1d8", dmgType: "slash", bonus: 2 },
  { id: "chain", name: "Chain", kind: "armor", price: 50, ac: 16, dexCap: 0 },
  { id: "coat", name: "Coat", kind: "armor", slot: "charm", price: 0, passive: { ac: 1, hpPerLevel: 1 } },
  { id: "potion", name: "Potion", kind: "potion", price: 10, use: { heal: "2d4+2" } },
  { id: "cure", name: "Cure", kind: "potion", price: 10, use: { cure: ["poisoned"] } },
  { id: "flask_item", name: "Flask", kind: "potion", price: 10, use: { ability: "flask" } },
  { id: "bad_item", name: "Bad", kind: "potion", price: 10, use: { ability: "nope" } },
  { id: "relic", name: "Relic", kind: "key", price: 0 },
  { id: "crown", name: "Crown", kind: "charm", price: 900 },
];

const scene = (id, o) => ({ id, title: id, text: ["Text."], choices: [{ id: "back", label: "Back", goto: "hub.square" }], ...o });
const pit = (id, enemies, o = {}) => scene("pit." + id, { region: "hub", combat: { enemies, win: "hub.won", lose: "hub.lost", ...o }, choices: undefined });
const SCENES = [
  scene("hub.wake", {
    text: ["You are {name}, a {species} {class}.", { if: { flag: "met" }, text: "Met." }, { if: { not: { flag: "met" } }, text: "Not met." }],
    choices: [
      { id: "go", label: "Go, {name}", goto: "hub.square" },
      { id: "once", label: "Once", once: true, do: [{ flag: "met" }, { xp: 5 }], text: "Done." },
      { id: "locked", label: "Locked", if: { level: 9 }, goto: "hub.square" },
      { id: "talk", label: "Talk", approach: "honest", check: { skill: "persuasion", dc: 12, tags: ["stealth", "fire"] }, success: { text: "Yes.", goto: "hub.won" }, fail: { text: "No.", do: [{ damage: "500", type: "fire" }] } },
      { id: "pull", label: "Pull", approach: "pull", check: { stat: "str", dc: 15 }, success: {}, fail: {} },
      { id: "lost", label: "Lost", goto: "no.where" },
    ],
  }),
  scene("hub.square", { choices: [{ id: "c", label: "Cinder", goto: "cinder.arrive" }, { id: "f", label: "Finale", if: { shards: 3 }, goto: "finale.arrive" }, { id: "m", label: "Market", goto: "hub.market" }] }),
  scene("hub.market"), scene("hub.infirmary"), scene("hub.won"), scene("hub.lost"), scene("hub.wake_again"),
  scene("hub.crossroads", { choices: [{ id: "d", label: "Drowned", goto: "drowned.arrive" }, { id: "h", label: "Hollow", if: { flag: "hollow_open" }, goto: "hollow.arrive" }] }),
  scene("drowned.arrive", {}),
  scene("hollow.arrive", {}),
  scene("cinder.arrive", { first: [{ flag: "first" }], enter: [{ if: { flag: "first" }, do: [{ gold: 1 }] }] }),
  scene("finale.arrive"), scene("finale.eclipse"),
  scene("hub.effects", {
    enter: [
      { flag: "a" }, { flag: "b" }, { unflag: "b" }, { xp: 100 }, { gold: 7 }, { item: "potion", qty: 2 }, { item: "potion", qty: -1 }, { item: "nope" },
      { approval: ["ann", 5] }, { approval: ["nobody", 5] }, { threat: 7 }, { shard: ["cinder", "located"] }, { shard: ["cinder", "claimed"] }, { shard: ["cinder", "located"] },
      { damage: "3", type: "fire", text: "Hot." }, { heal: "1" }, { cond: "poisoned", turns: 3 }, { cond: "gibberish", turns: 3 }, { cond: "burning", turns: 2 }, { cure: "burning" },
      { quest: ["q", "active", "Quest", "Do it."] }, { quest: ["q", "completed"] }, { companion: "bob" }, { companion: "zed" }, { candor: 2 }, { strings: 1 },
      { note: "A fact." }, { note: "A fact." }, { learn: "tough" }, { learn: "nope" }, { bogus: 1 }, null,
    ],
  }),
  scene("hub.end", { enter: [{ ending: "good" }], choices: [] }),
  scene("hub.trap", { choices: [{ id: "x", label: "Never", if: { level: 99 } }] }),
  pit("dummy", ["dummy"]), pit("wall", ["wall"]), pit("weak", ["weak"]), pit("two", ["weak", "weak"]), pit("killer", ["killer"]), pit("venom", ["venom"]), pit("bopper", ["bopper"]),
  pit("caller", ["caller"]), pit("medic", ["medic"]), pit("frosty", ["frosty"]), pit("fast", ["fast"]), pit("tyrant", ["tyrant"]), pit("broken", ["broken", "ghost"]),
  pit("none", ["ghost"]), pit("run", ["dummy"], { flee: "hub.square" }), pit("noexit", ["weak"], { win: "no.where" }),
];

const DATA = {
  SPECIES: [{ id: "elf", name: "Elf", bonus: { int: 2, dex: 1 }, skills: ["perception"], traits: ["keen"] }, { id: "human", name: "Human", bonus: { str: 1 }, skills: [], traits: [] }],
  CLASSES: [
    { id: "mage", name: "Mage", role: "caster", hitDie: 6, primary: "int", stats: ["int", "dex", "con", "wis", "cha", "str"], saves: ["int", "wis"], skills: ["arcana", "history", "insight", "persuasion"], armor: { base: 11, dexCap: 5 }, start: ["bolt", "mend"], choices: { 2: ["tough", "spiky"], 3: ["extra"], 4: ["troll", "lucky"], 5: [] }, gear: [{ id: "potion", qty: 1 }] },
    { id: "guard", name: "Guard", role: "guardian", hitDie: 10, primary: "str", stats: ["str", "con", "dex", "wis", "cha", "int"], saves: ["str", "con"], skills: ["athletics"], armor: { base: 14, dexCap: 2 }, start: [], choices: {}, gear: [{ id: "sword", qty: 1 }] },
  ],
  ABILITIES: Object.fromEntries(ABILITIES.map((a) => [a.id, a])),
  ENEMIES: Object.fromEntries(ENEMIES.map((a) => [a.id, a])),
  ITEMS: Object.fromEntries(ITEMS.map((a) => [a.id, a])),
  NPCS: { ann: { name: "Ann" } },
  COMPANIONS: { bob: { id: "bob", name: "Bob", text: "", assist: { name: "Help", text: "", damage: { dice: "5", type: "blunt" }, heal: { dice: "5" }, apply: [{ to: "target", cond: "marked", turns: 2 }] } } },
  SKILLS: { persuasion: { name: "Persuasion" } },
  SCENES: Object.fromEntries(SCENES.map((s) => [s.id, s])),
};

const kinds = (r) => r.events.map((e) => e.t);
const errorsOf = (r) => r.events.filter((e) => e.t === "error").map((e) => e.text);
const faults = (r) => errorsOf(r).filter((t) => t.startsWith("Engine fault"));
const game = (cls = "guard", extra = {}) => {
  const { state } = E.createGame({ name: "Test", species: "human", cls, seed: 42, id: "t" });
  return { ...state, ...extra, hero: { ...state.hero, ...(extra.hero || {}) } };
};
// Puts a hero in a scene by way of a one-choice scene.
function enter(state, id) {
  E.db.scenes.set("t.door", { id: "t.door", region: "hub", text: ["Door."], choices: [{ id: "in", label: "In", goto: id }] });
  return E.choose({ ...state, scene: "t.door" }, "in");
}
const learn = (state, ...ids) => ({ ...state, hero: { ...state.hero, abilities: [...state.hero.abilities, ...ids] } });
const use = (s, id, target) => E.act(s, { type: "ability", id, target });

beforeEach(() => E.useData(DATA));

describe("dice", () => {
  test("rng is mulberry32, resumable, in range", () => {
    const a = makeRng(1);
    const b = makeRng(1);
    for (let i = 0; i < 50; i++) assert.equal(a.next(), b.next());
    const c = makeRng(a.state());
    assert.equal(c.next(), a.next());
    for (let i = 0; i < 1000; i++) { const v = a.int(6); assert.ok(v >= 1 && v <= 6 && Number.isInteger(v)); }
    assert.equal(makeRng(1).next().toFixed(6), "0.627074");
  });
  test("parse reads every form and refuses nonsense quietly", () => {
    assert.deepEqual([parse("2d6+3").n, parse("2d6+3").sides, parse("2d6+3").bonus, parse("2d6+3").avg], [2, 6, 3, 10]);
    assert.equal(parse("d8").avg, 4.5);
    assert.equal(parse("1d6+1d4-1").avg, 5);
    assert.equal(parse("5").avg, 5);
    for (const bad of [{ toString: null }, "", "x", "2d", "2d6+", null, undefined, {}, "1d6; drop", "9".repeat(80)]) assert.equal(parse(bad).ok, false);
    assert.ok(parse("99999d99999").max <= 4000);
  });
  test("roll doubles dice but not the bonus", () => {
    const r = roll("2d6+3", makeRng(5), 2);
    assert.equal(r.dice.length, 4);
    assert.equal(r.total, r.dice.reduce((a, b) => a + b, 0) + 3);
  });
});

describe("heroes", () => {
  test("stats, skills, gear and hit points", () => {
    const h = E.previewHero({ name: "  Clo\u2014ude\n ", species: "elf", cls: "mage" });
    assert.equal(h.stats.int, 17);
    assert.equal(h.stats.dex, 15);
    assert.ok(!/[\u2013\u2014\n]/.test(h.name));
    assert.deepEqual(h.skills, ["arcana", "history", "insight", "persuasion", "perception"]);
    assert.deepEqual(h.abilities, ["keen", "bolt", "mend"]);
    assert.equal(h.hp, h.maxHp);
    assert.deepEqual(h.items, [{ id: "potion", qty: 1 }]);
    assert.equal(E.previewHero({}).name, "Kevin");
    assert.equal(E.previewHero({ species: "zz", cls: "zz" }).species, "elf");
  });
  test("derived values", () => {
    const s = game("guard");
    const d = E.derived(s.hero);
    assert.equal(d.prof, 2);
    assert.equal(d.mods.str, 3);
    assert.equal(d.attack, 5);
    assert.equal(d.weapon.id, "sword");
    assert.equal(d.saveDc, 13);
    assert.equal(d.ac, 14 + d.mods.dex);
    const wise = E.derived(learn(s, "wise", "sneaky", "sneakier").hero);
    assert.equal(wise.ac, d.ac + 1);
    assert.equal(wise.attack, 6);
    assert.deepEqual(wise.passives.sneak, ["2d6", "1d6"]);
  });
  test("a caster strikes with their primary stat", () => {
    const d = E.derived(E.previewHero({ species: "elf", cls: "mage" }));
    assert.equal(d.weapon.stat, "int");
    assert.equal(d.weapon.dice, "1d4");
  });
  test("equip, unequip, hit points follow, charm-slot armor", () => {
    let s = game("guard");
    s.hero.items.push({ id: "chain", qty: 1 }, { id: "coat", qty: 1 });
    const max = s.hero.maxHp;
    s = E.equip(s, "chain").state;
    assert.equal(E.derived(s.hero).ac, 16);
    s = E.equip(s, "coat").state;
    assert.equal(s.hero.gear.charm, "coat");
    assert.equal(s.hero.maxHp, max + 1);
    assert.equal(E.derived(s.hero).ac, 17);
    s = E.equip(s, "coat").state;
    assert.equal(s.hero.gear.charm, null);
    assert.equal(s.hero.maxHp, max);
    assert.equal(errorsOf(E.equip(s, "relic")).length, 1);
    assert.equal(errorsOf(E.equip(s, "nope")).length, 1);
  });
});

describe("scenes", () => {
  test("a new game starts at hub.wake with words filled in", () => {
    const { state, events } = E.createGame({ name: "Ada", species: "elf", cls: "mage", seed: 1, id: "x", hardcore: true });
    assert.equal(state.scene, "hub.wake");
    assert.equal(state.hardcore, true);
    assert.equal(state.id, "x");
    assert.ok(events.some((e) => e.t === "scene" && e.id === "hub.wake"));
    const v = E.sceneView(state);
    assert.deepEqual(v.paragraphs, ["You are Ada, an elf mage.", "Not met."]);
    assert.deepEqual(v.choices.map((c) => c.id), ["go", "once", "talk", "pull", "lost"]);
    assert.equal(v.choices[0].label, "Go, Ada");
  });
  test("never mutates the state it is given", () => {
    const s = game("mage");
    const before = JSON.stringify(s);
    E.choose(s, "talk"); E.choose(s, "go"); E.rest(s, "long"); E.applyDelta(s, { gold: 5 }); E.improvise(s, { skill: "arcana", dc: 5 }); E.sceneView(s); E.useItem(s, "potion");
    assert.equal(JSON.stringify(s), before);
  });
  test("once, flags, text and xp", () => {
    const s = game();
    const r = E.choose(s, "once");
    assert.deepEqual(r.events.find((e) => e.t === "text"), { t: "text", text: "Done." });
    assert.equal(r.state.hero.xp, 5);
    assert.ok(r.state.used["hub.wake.once"]);
    const v = E.sceneView(r.state);
    assert.ok(!v.choices.some((c) => c.id === "once"));
    assert.ok(v.paragraphs.includes("Met."));
    assert.equal(errorsOf(E.choose(r.state, "once")).length, 1);
    assert.equal(errorsOf(E.choose(s, "locked")).length, 1);
    assert.equal(errorsOf(E.choose(s, "zzz")).length, 1);
  });
  test("an unknown goto is an error, not a crash", () => {
    const r = E.choose(game(), "lost");
    assert.equal(errorsOf(r).length, 1);
    assert.equal(r.state.scene, "hub.wake");
  });
  test("a scene with nothing open always offers the road back", () => {
    const r = enter(game(), "hub.trap");
    const v = E.sceneView(r.state);
    assert.deepEqual(v.choices.map((c) => c.id), ["_leave"]);
    assert.equal(E.choose(r.state, "_leave").state.scene, "hub.square");
    const lost = E.sceneView({ ...game(), scene: "gone.missing" });
    assert.equal(lost.choices.length, 1);
    assert.equal(E.choose({ ...game(), scene: "gone.missing" }, "_leave").state.scene, "hub.square");
  });
  test("the stated chance is the true chance, with advantage, luck and boosts", () => {
    const measure = (s, id, opts) => {
      let ok = 0;
      const n = 20000;
      for (let i = 0; i < n; i++) if (E.choose({ ...s, rng: i * 7919 + 1 }, id, opts).events.find((e) => e.t === "roll").ok) ok++;
      return (ok / n) * 100;
    };
    const base = game("mage");
    const check = (s, id) => E.sceneView(s).choices.find((c) => c.id === id);
    const close = (a, b) => assert.ok(Math.abs(a - b) < 1.6, `${a} against ${b}`);
    let c = check(base, "talk");
    assert.equal(c.check.adv, 0);
    assert.deepEqual(c.boosts, ["bolt"]);
    close(measure(base, "talk"), c.check.chance);
    close(measure(base, "talk", { boost: "bolt" }), c.check.boostChance);
    const gifted = learn(base, "silver", "lucky");
    c = check(gifted, "talk");
    assert.equal(c.check.adv, 1);
    assert.deepEqual(c.boosts, []);
    close(measure(gifted, "talk"), c.check.chance);
    const scared = { ...base, hero: { ...base.hero, conditions: [{ id: "frightened", turns: 3 }] } };
    c = check(scared, "talk");
    assert.equal(c.check.adv, -1);
    close(measure(scared, "talk"), c.check.chance);
  });
  test("honest raises candor, pulling lowers the dc and ties a string", () => {
    const s = game();
    const h = E.choose(s, "talk");
    assert.equal(h.state.candor, 1);
    const p = E.choose(s, "pull");
    assert.equal(p.state.strings, 1);
    assert.equal(p.events.find((e) => e.t === "roll").target, 12);
    assert.equal(E.sceneView(s).choices.find((c) => c.id === "pull").check.dc, 12);
  });
  test("a check is one attempt per visit, a boost is spent, story wounds stop at 1 hp", () => {
    const s = learn(game(), "vanish");
    let r;
    for (let i = 0; i < 200; i++) { r = E.choose({ ...s, rng: i }, "talk", { boost: "vanish" }); if (r.events.some((e) => e.t === "text" && e.text === "No.")) break; }
    assert.equal(r.state.hero.uses.vanish, 1);
    assert.equal(r.state.hero.hp, 1);
    assert.equal(r.state.scene, "hub.wake");
    assert.ok(!E.sceneView(r.state).choices.some((c) => c.id === "talk"));
    assert.equal(errorsOf(E.choose(s, "talk", { boost: "mend" })).length, 1);
  });
  test("every effect", () => {
    const s = game();
    const r = enter(s, "hub.effects");
    const n = r.state;
    assert.equal(faults(r).length, 0);
    assert.deepEqual(n.flags, { a: true });
    assert.equal(n.hero.xp, 100);
    assert.equal(n.pendingLevels, 1);
    assert.equal(n.hero.gold, 22);
    assert.equal(n.hero.items.find((i) => i.id === "potion").qty, 1);
    assert.equal(n.approval.ann, 5);
    assert.equal(n.threat, 7);
    assert.equal(n.shards.cinder, "claimed");
    assert.deepEqual(n.quests.q, { title: "Quest", status: "completed", note: "Do it." });
    assert.deepEqual(n.companions, ["bob"]);
    assert.equal(n.active, "bob");
    assert.equal(n.candor, 2);
    assert.equal(n.strings, 1);
    assert.deepEqual(n.notes, ["A fact."]);
    assert.ok(n.hero.abilities.includes("tough"));
    assert.deepEqual(n.hero.conditions.map((c) => c.id), ["poisoned"]);
    assert.equal(errorsOf(r).length, 7);
    for (const t of ["xp", "levelup", "gold", "item", "approval", "threat", "shard", "damage", "heal", "cond", "quest", "companion", "candor", "strings", "text", "info"]) assert.ok(kinds(r).includes(t), t);
  });
  test("first and enter, arrival threat", () => {
    let s = enter(game(), "cinder.arrive").state;
    assert.equal(s.threat, 3);
    assert.equal(s.hero.gold, 16);
    s = E.choose(s, "back").state;
    s = E.choose(s, "c").state;
    assert.equal(s.threat, 6);
    assert.equal(s.hero.gold, 17);
    assert.equal(s.visited["cinder.arrive"], 2);
  });
  test("conditions", () => {
    const s = { ...game("mage"), threat: 10, candor: 2, approval: { ann: 20 }, shards: { cinder: "claimed", drowned: "located", hollow: null }, companions: ["bob"], visited: { "hub.square": 1, "hub.wake": 1 }, flags: { x: true } };
    const yes = [{ flag: "x" }, { not: { flag: "y" } }, { all: [{ flag: "x" }, { level: 1 }] }, { any: [{ flag: "y" }, { gold: 15 }] }, { shard: ["cinder", "claimed"] }, { shard: ["cinder", "resolved"] }, { shards: 1 },
      { approval: ["ann", 20] }, { below: ["bob", 0] }, { cls: "mage" }, { cls: ["x", "mage"] }, { species: "human" }, { has: "potion" }, { threat: 10 }, { companion: "bob" }, { candor: 2 }, { strings: 0 }, { visited: "hub.square" }, { tag: "fire" }, { flag: "x", level: 1 }, undefined, null];
    const no = [{ flag: "toString" }, { not: { flag: "x" } }, { all: [{ flag: "x" }, { level: 2 }] }, { any: [] }, { shard: ["drowned", "resolved"] }, { shards: 2 }, { approval: ["ann", 21] }, { has: "sword" }, { visited: "hub.wake" }, { visited: "hub.won" }, { tag: "cold" }, { nonsense: 1 }, {}, "x", { flag: "x", level: 2 }];
    for (const c of yes) assert.equal(E.testCondition(s, c), true, JSON.stringify(c));
    for (const c of no) assert.equal(E.testCondition(s, c), false, JSON.stringify(c));
  });
  test("the eclipse comes once, at the next quiet scene", () => {
    const s = game("guard", { threat: 100 });
    const fight = enter(s, "pit.weak");
    assert.notEqual(fight.state.scene, "finale.eclipse");
    const r = E.choose(s, "go");
    assert.equal(r.state.scene, "finale.eclipse");
    assert.equal(E.choose(r.state, "back").state.scene, "hub.square");
  });
  test("endings", () => {
    const r = enter(game(), "hub.end");
    assert.equal(r.state.ending, "good");
    assert.ok(r.events.some((e) => e.t === "ending" && e.id === "good"));
    // Every ending but death lets the player stay in the Vale.
    assert.deepEqual(E.sceneView(r.state).choices.map((c) => c.id), ["_leave"]);
    const home = E.choose(r.state, "_leave").state;
    assert.equal(home.scene, "hub.square");
    assert.ok(E.travelTargets(home).length);
    assert.ok(enter(home, "pit.wall").state.combat);
    assert.equal(E.improvise(home, {}).outcome, "none");
    const dead = { ...home, ending: "death" };
    assert.deepEqual(E.sceneView(dead).choices, []);
    assert.deepEqual(E.travelTargets(dead), []);
    assert.equal(E.improvise(dead, {}).outcome, "blocked");
    assert.equal(errorsOf(E.rest(dead, "long")).length, 1);
  });
  test("travel", () => {
    let s = game();
    assert.deepEqual(E.travelTargets(s), []);
    s = E.choose(s, "go").state;
    assert.deepEqual(E.travelTargets(s).map((t) => t.id), ["hub.market", "hub.infirmary", "cinder.arrive"]);
    s = E.travel(s, "cinder.arrive").state;
    assert.equal(s.scene, "cinder.arrive");
    assert.deepEqual(E.travelTargets(s).map((t) => t.id), ["hub.square"]);
    assert.equal(errorsOf(E.travel(s, "finale.arrive")).length, 1);
  });
  test("roads offered at the crossroads open for fast travel once the hero has stood there", () => {
    const ids = (st) => E.travelTargets(st).map((t) => t.id);
    let s = E.choose(game(), "go").state;
    assert.ok(!ids(s).includes("drowned.arrive"));
    assert.equal(errorsOf(E.travel(s, "drowned.arrive")).length, 1);
    s = enter(enter(s, "hub.crossroads").state, "hub.square").state;
    assert.ok(ids(s).includes("drowned.arrive") && ids(s).includes("cinder.arrive"));
    assert.ok(!ids(s).includes("hollow.arrive")); // that road still has its own condition
    s.flags.hollow_open = true;
    assert.ok(ids(s).includes("hollow.arrive"));
    assert.equal(E.travel(s, "drowned.arrive").state.scene, "drowned.arrive");
  });
  test("log keeps the latest 80", () => {
    let s = game("guard", { log: Array.from({ length: 200 }, (_, i) => ({ turn: 0, kind: "text", text: "old " + i })) });
    s = E.choose(s, "once").state;
    assert.equal(s.log.length, 80);
    assert.ok(s.log.some((l) => l.kind === "choice" && l.text === "Once"));
    assert.ok(s.log.at(-1).turn >= 1);
  });
});

describe("keeping house", () => {
  test("shop", () => {
    let s = game("guard");
    s = E.buy(s, "potion").state;
    assert.equal(s.hero.gold, 5);
    assert.equal(errorsOf(E.buy(s, "potion")).length, 1);
    assert.equal(errorsOf(E.buy({ ...s, hero: { ...s.hero, gold: 999 } }, "relic")).length, 1);
    s = E.sell(s, "sword").state;
    assert.equal(s.hero.gold, 15);
    assert.equal(s.hero.gear.weapon, null);
    assert.equal(errorsOf(E.sell(s, "sword")).length, 1);
  });
  test("rests give back what they should", () => {
    const s = game("guard", { hero: { hp: 1, uses: { sure: 1, blast: 2 }, conditions: [{ id: "poisoned", turns: 9 }] } });
    const short = E.rest(s, "short");
    assert.deepEqual(short.state.hero.uses, { blast: 2 });
    assert.ok(short.state.hero.hp > 1);
    assert.equal(short.state.hero.hitDice, 0);
    assert.equal(short.state.threat, 0);
    const long = E.rest(s, "long");
    assert.deepEqual(long.state.hero.uses, {});
    assert.equal(long.state.hero.hp, s.hero.maxHp);
    assert.equal(long.state.threat, 4);
    assert.deepEqual(long.state.hero.conditions, []);
    assert.equal(errorsOf(E.rest(s, "nap")).length, 1);
  });
  test("items outside a fight", () => {
    const s = game("mage", { hero: { hp: 1 } });
    const r = E.useItem(s, "potion");
    assert.ok(r.state.hero.hp > 1);
    assert.deepEqual(r.state.hero.items, []);
    assert.equal(errorsOf(E.useItem(game("mage"), "potion")).length, 1);
    assert.equal(E.useItem(game("mage"), "potion").state.hero.items.length, 1);
  });
  test("levels", () => {
    let s = game("mage", { pendingLevels: 3, hero: { xp: 500 } });
    let o = E.levelOptions(s);
    assert.deepEqual([o.level, o.abilities.map((a) => a.id), o.stat], [2, ["tough", "spiky"], false]);
    assert.equal(errorsOf(E.levelUp(s, {})).length, 1);
    assert.equal(errorsOf(E.levelUp(s, { ability: "extra" })).length, 1);
    const hp = s.hero.maxHp;
    s = E.levelUp(s, { ability: "tough" }).state;
    assert.equal(s.hero.level, 2);
    assert.ok(s.hero.maxHp >= hp + 4 + 4);
    assert.equal(s.hero.hp, s.hero.maxHp);
    s = E.levelUp(s, { ability: "extra" }).state;
    o = E.levelOptions(s);
    assert.equal(o.stat, true);
    assert.equal(errorsOf(E.levelUp(s, { ability: "troll" })).length, 1);
    s = E.levelUp(s, { ability: "troll", stat: "int" }).state;
    assert.equal(s.hero.stats.int, 17);
    assert.equal(E.levelOptions(s), null);
    assert.equal(errorsOf(E.levelUp(s, {})).length, 1);
    s = E.levelUp({ ...s, pendingLevels: 1 }, {}).state;
    assert.equal(s.hero.level, 5);
  });
  test("companions", () => {
    let s = enter(game(), "hub.effects").state;
    assert.equal(E.setActive(s, null).state.active, null);
    assert.equal(errorsOf(E.setActive(s, "zed")).length, 1);
    s = { ...s, hero: { ...s.hero, hp: 5 } };
    s = enter(s, "pit.wall").state;
    const key = s.combat.enemies[0].key;
    const r = E.act(s, { type: "companion", target: key });
    assert.equal(r.events.find((e) => e.t === "damage").amount, 5);
    assert.ok(r.events.some((e) => e.t === "heal" && e.who === "hero"));
    assert.equal(r.state.combat.main, 1);
    assert.equal(errorsOf(E.act(r.state, { type: "companion" })).length, 1);
    assert.equal(E.combatView(r.state).companion.used, true);
  });
});

describe("fights", () => {
  test("start, view, win, spoils", () => {
    const s = enter(game("guard"), "pit.two").state;
    const v = E.combatView(s);
    assert.equal(v.round, 1);
    assert.deepEqual(v.enemies.map((e) => e.name), ["weak 1", "weak 2"]);
    assert.ok(v.enemies.every((e) => e.intent && e.intent.text === "warning"));
    assert.equal(v.actions[0].id, "strike");
    assert.equal(v.hero.attack, 5);
    assert.equal(v.canFlee, false);
    assert.deepEqual(E.sceneView(s).choices, []);
    let r = { state: s, events: [] };
    const all = [];
    for (let i = 0; i < 60 && r.state.combat; i++) { r = E.act(r.state, { type: "ability", id: "strike" }); all.push(...r.events); }
    assert.equal(r.state.scene, "hub.won");
    assert.equal(r.state.hero.xp, 240);
    assert.equal(r.state.pendingLevels, 1);
    assert.equal(r.state.hero.gold, 25);
    assert.equal(r.state.hero.items.find((i) => i.id === "potion").qty, 2);
    assert.equal(all.filter((e) => e.t === "defeat").length, 2);
    assert.ok(all.some((e) => e.t === "combat" && e.phase === "win"));
    assert.equal(faults({ events: all }).length, 0);
  });
  test("actions, uses and automatic turn end", () => {
    let s = enter(learn(game("guard"), "sure", "guard"), "pit.wall").state;
    let r = use(s, "guard");
    assert.equal(r.state.combat.quick, 0);
    assert.equal(r.state.combat.round, 1);
    r = use(r.state, "sure");
    assert.equal(r.state.combat.round, 2);
    assert.ok(r.events.some((e) => e.t === "turn" && e.round === 2));
    s = r.state;
    const row = E.combatView(s).actions.find((a) => a.id === "sure");
    assert.deepEqual([row.left, row.max, row.ready, row.why], [0, 1, false, "Needs a rest"]);
    assert.equal(errorsOf(use(s, "sure")).length, 1);
    assert.deepEqual(use(s, "sure").state.combat, s.combat);
    // A usable quick action holds the turn open until the player ends it.
    s = enter(learn(game("guard"), "guard"), "pit.wall").state;
    r = use(s, "strike");
    assert.equal(r.state.combat.round, 1);
    assert.equal(errorsOf(use(r.state, "strike")).length, 1);
    assert.equal(E.act(r.state, { type: "end" }).state.combat.round, 2);
  });
  test("haste gives another main action now", () => {
    const s = enter(learn(game("guard"), "haste"), "pit.wall").state;
    const r = use(s, "haste");
    assert.equal(r.state.combat.main, 2);
    const next = use(use(r.state, "strike").state, "strike");
    assert.equal(next.state.combat.round, 2);
    assert.equal(next.state.combat.main, 1);
  });
  test("extra attack strikes twice, hits strike three times, sneak needs advantage", () => {
    const s = enter(learn(game("guard"), "extra", "many", "sneaky", "vanish"), "pit.wall").state;
    assert.equal(use(s, "strike").events.filter((e) => e.t === "roll" && e.who === "hero" && e.vs === "AC").length, 2);
    assert.equal(use(s, "many").events.filter((e) => e.t === "roll" && e.who === "hero" && e.vs === "AC").length, 3);
    assert.ok(!use(s, "strike").events.some((e) => e.source === "sneak"));
    const hid = use(s, "vanish").state;
    const r = use(hid, "strike");
    assert.ok(r.events.filter((e) => e.t === "roll" && e.who === "hero" && e.vs === "AC").every((e) => e.adv === 1));
    assert.ok(r.events.filter((e) => e.source === "sneak").length <= 1);
    assert.ok(!r.state.hero.conditions.some((c) => c.id === "hidden"));
  });
  test("resist, vulnerable, immune, half on a save, scaling", () => {
    const s = enter(learn(game("mage", { hero: { level: 5 } }), "sure", "icy", "blast"), "pit.frosty").state;
    const hurt = (r) => r.events.find((e) => e.t === "damage" && e.who === "enemy");
    assert.deepEqual([hurt(use(s, "sure")).amount, hurt(use(s, "sure")).note], [0, "immune"]);
    assert.deepEqual([hurt(use(s, "icy")).amount, hurt(use(s, "icy")).note], [15, "vulnerable"]);
    const seen = new Set();
    for (let i = 0; i < 60; i++) seen.add(hurt(use({ ...s, rng: i }, "blast")).amount);
    assert.deepEqual([...seen].sort((a, b) => a - b), [5, 10]);
    for (let i = 0; i < 40; i++) { const e = hurt(use({ ...s, rng: i }, "bolt")); if (e && !e.crit) assert.equal(e.dice.length, 2); }
  });
  test("shield soaks, defend halves, thorns answer, lifesteal and regen mend", () => {
    let s = enter(learn(game("guard", { hero: { hp: 10 } }), "guard", "spiky", "troll"), "pit.killer").state;
    s.combat.enemies[0].power = 0.02; // ten points a hit
    let r = use(s, "guard");
    r = E.act(r.state, { type: "defend" });
    const hit = r.events.filter((e) => e.t === "damage");
    assert.equal(hit[0].amount, 0);
    assert.equal(hit[0].note, "absorbed");
    assert.deepEqual([hit[1].who, hit[1].amount, hit[1].source], ["enemy", 3, "thorns"]);
    assert.ok(r.events.some((e) => e.t === "heal" && e.who === "hero" && e.amount === 4));
    assert.equal(r.state.hero.conditions.find((c) => c.id === "shielded").value, 3);
    s = enter(learn(game("guard", { hero: { hp: 1 } }), "bloody", "icy"), "pit.wall").state;
    assert.equal(use(s, "icy").events.find((e) => e.t === "heal").amount, 5);
  });
  test("poison ticks twice and hinders, immunity refuses it", () => {
    let r = enter(game("guard"), "pit.venom");
    r = E.act(r.state, { type: "end" });
    assert.ok(r.state.hero.conditions.some((c) => c.id === "poisoned"));
    assert.ok(r.events.some((e) => e.t === "damage" && e.type === "poison"));
    assert.equal(use(r.state, "strike").events.find((e) => e.t === "roll").adv, -1);
    r = enter(learn(game("guard"), "fireproof"), "pit.venom");
    r = E.act(r.state, { type: "end" });
    assert.ok(!r.state.hero.conditions.length);
  });
  test("a combo needs its condition, pays once when it is used up, and shows as primed", () => {
    const s = enter(learn(game("guard"), "chalk", "snap", "echo", "oops"), "pit.wall").state;
    const key = s.combat.enemies[0].key;
    const row = (st, id, target) => E.combatView(st, target).actions.find((a) => a.id === id);
    const hits = (r) => r.events.filter((e) => e.t === "damage" && e.who === "enemy").map((e) => [e.amount, e.combo]);
    assert.deepEqual(row(s, "snap").combo, { cond: "marked", dice: "10", consume: true, on: [], primed: false });
    assert.equal(row(s, "strike").combo, undefined);
    assert.equal(row(s, "oops").combo, undefined);
    assert.deepEqual(hits(use(s, "snap")), [[5, undefined], [5, undefined]]);
    assert.deepEqual(hits(use(s, "oops")), [[5, undefined]]);
    const lit = use(s, "chalk").state;
    assert.equal(row(lit, "snap").combo.primed, true);
    assert.deepEqual(row(lit, "snap", key).combo.on, [key]);
    const once = use(lit, "snap");
    assert.deepEqual(hits(once), [[15, "marked"], [5, undefined]]);
    assert.ok(once.events.some((e) => e.t === "cond" && e.cond === "marked" && e.on === false));
    assert.deepEqual(hits(use(lit, "echo")), [[15, "marked"], [15, "marked"]]);
    const grown = use(enter(learn(game("guard", { hero: { level: 5 } }), "chalk", "snap"), "pit.wall").state, "chalk").state;
    assert.equal(hits(use(grown, "snap"))[0][0], 35);
  });
  test("wards grow with the hero", () => {
    const ward = (level) => {
      const s = enter(learn(game("guard", { hero: { level } }), "guard"), "pit.wall").state;
      return use(s, "guard").state.hero.conditions.find((c) => c.id === "shielded").value;
    };
    assert.equal(ward(1), 8);
    assert.equal(ward(6), 12);
  });
  test("a stun costs one turn and cannot be chained", () => {
    let s = enter(game("guard"), "pit.bopper").state;
    const r = E.act(s, { type: "end" });
    const turns = r.events.filter((e) => e.t === "turn").map((e) => e.round);
    assert.deepEqual(turns, [2, 3]);
    assert.ok(!r.state.hero.conditions.some((c) => c.id === "stunned"));
    s = enter(learn(game("guard"), "stun"), "pit.wall").state;
    const e = E.act(use(s, "stun").state, { type: "end" });
    assert.ok(e.events.some((x) => /stunned and loses/.test(x.text || "")));
    assert.ok(!e.events.some((x) => x.t === "roll" && x.who === "enemy"));
    assert.ok(!e.state.combat.enemies[0].conditions.length);
  });
  test("summons are limited and pay nothing, healers heal, fast foes open", () => {
    let s = enter(game("guard", { hero: { maxHp: 9999, hp: 9999 } }), "pit.caller").state;
    for (let i = 0; i < 12; i++) s = E.act(s, { type: "end" }).state;
    assert.equal(s.combat.enemies.length, 4);
    assert.ok(s.combat.enemies.slice(1).every((e) => e.called));
    s = enter(learn(game("guard"), "icy"), "pit.medic").state;
    let r = use(s, "icy");
    r = use(r.state, "icy");
    assert.ok(E.combatView(r.state).enemies[0].hp <= r.state.combat.enemies[0].maxHp);
    r = enter(game("guard"), "pit.fast");
    assert.ok(r.events.some((e) => e.initiative === "enemy"));
    assert.ok(r.events.some((e) => e.t === "roll" && e.who === "enemy"));
    assert.equal(r.state.combat.round, 1);
    for (let i = 0; i < 60; i++) assert.ok(enter({ ...game("guard", { hero: { hp: 1 } }), rng: i }, "pit.fast").state.hero.hp === 1, "an opening blow never fells the hero");
    r = enter(learn(game("guard"), "wise"), "pit.fast");
    assert.equal(r.state.combat.turn, "hero");
  });
  test("weaker foes scale up, stronger ones down", () => {
    const hp = (level, id) => enter(game("guard", { hero: { level } }), id).state.combat.enemies[0];
    assert.ok(hp(5, "pit.dummy").hp > hp(1, "pit.dummy").hp * 1.6);
    assert.equal(hp(5, "pit.dummy").atk, 4 + E.BAL.aim + 2); // one point for every two levels
    assert.ok(hp(1, "pit.tyrant").hp < hp(5, "pit.tyrant").hp);
  });
  test("defeat: death saves lead to the lose scene, the brand, or a hardcore end", () => {
    const seen = new Set();
    for (let i = 0; i < 120; i++) {
      for (const hardcore of [false, true]) {
        const s = enter({ ...game("guard", { hardcore, threat: 20 }), rng: i }, "pit.killer").state;
        const r = E.act(s, { type: "end" });
        assert.equal(faults(r).length, 0);
        if (!r.events.some((e) => e.t === "down")) continue; // a natural 1 still misses
        assert.ok(r.events.filter((e) => e.label === "Death save").every((e) => e.vs === "DC" && e.target === 10));
        if (r.state.combat) { seen.add("up"); assert.ok(r.state.hero.hp > 0); continue; }
        if (r.state.scene === "hub.lost") { seen.add("lost"); assert.ok(r.state.hero.hp > 0); assert.ok(r.events.some((e) => e.phase === "lose")); continue; }
        assert.ok(r.events.some((e) => e.t === "death"));
        if (hardcore) {
          seen.add("dead");
          assert.equal(r.state.ending, "death");
          assert.equal(r.state.hero.hp, 0);
          assert.deepEqual(E.sceneView(r.state).choices, []);
          assert.equal(errorsOf(E.choose(r.state, "back")).length, 1);
        } else {
          seen.add("brand");
          assert.equal(r.state.scene, "hub.wake_again");
          assert.equal(r.state.threat, 30);
          assert.ok(r.state.hero.hp > 0);
        }
      }
    }
    assert.deepEqual([...seen].sort(), ["brand", "dead", "lost", "up"]);
  });
  test("relentless holds once", () => {
    const s = enter(learn(game("guard"), "stubborn"), "pit.killer").state;
    const r = E.act(s, { type: "end" });
    assert.equal(r.state.hero.hp, 1);
    assert.ok(!r.events.some((e) => e.t === "down"));
    assert.ok(E.act(r.state, { type: "end" }).events.some((e) => e.t === "down"));
  });
  test("fleeing", () => {
    const s = enter(game("guard"), "pit.run").state;
    assert.equal(E.combatView(s).canFlee, true);
    const seen = new Set();
    for (let i = 0; i < 60; i++) {
      const r = E.act({ ...s, rng: i }, { type: "flee" });
      if (r.state.combat) seen.add("caught");
      else { seen.add("away"); assert.equal(r.state.scene, "hub.square"); }
    }
    assert.equal(seen.size, 2);
    assert.equal(errorsOf(E.act(enter(game("guard"), "pit.dummy").state, { type: "flee" })).length, 1);
  });
  test("items in a fight", () => {
    let s = game("guard", { hero: { hp: 3, items: [{ id: "potion", qty: 1 }, { id: "flask_item", qty: 1 }, { id: "bad_item", qty: 1 }, { id: "relic", qty: 1 }] } });
    s = enter(s, "pit.wall").state;
    assert.deepEqual(E.combatView(s).items.map((i) => [i.id, i.action, i.ready]), [["potion", "quick", true], ["flask_item", "main", true]]);
    let r = E.act(s, { type: "item", id: "potion" });
    assert.ok(r.state.hero.hp > 3);
    assert.equal(r.state.combat.quick, 0);
    r = E.act(r.state, { type: "item", id: "flask_item" });
    assert.ok(r.events.some((e) => e.t === "damage" && e.who === "enemy" && e.amount === 6));
    assert.ok(r.events.some((e) => e.t === "cond" && e.cond === "burning" && e.key));
    assert.equal(errorsOf(E.act(s, { type: "item", id: "bad_item" })).length, 1);
    assert.equal(errorsOf(E.act(s, { type: "item", id: "zzz" })).length, 1);
  });
  test("bad content never throws", () => {
    let r = enter(learn(game("guard"), "oddity"), "pit.broken");
    assert.equal(faults(r).length, 0);
    assert.equal(r.state.combat.enemies.length, 1);
    for (let i = 0; i < 5 && r.state.combat; i++) { r = use(r.state, "oddity"); assert.equal(faults(r).length, 0); }
    r = enter(game("guard"), "pit.none");
    assert.equal(r.state.scene, "hub.won");
    r = enter(game("guard"), "pit.noexit");
    for (let i = 0; i < 40 && r.state.combat; i++) r = use(r.state, "strike");
    assert.equal(r.state.scene, "hub.square");
    for (const bad of [null, undefined, 5, "x", {}, { type: "ability" }, { type: "ability", id: "constructor" }, { type: "item", id: {} }, { type: "zap" }]) {
      const x = E.act(enter(game("guard"), "pit.wall").state, bad);
      assert.ok(errorsOf(x).length >= 1);
      assert.equal(faults(x).length, 0);
    }
    for (const broken of [{}, null, { hero: null }, { hero: { hp: "x" }, combat: { enemies: 3 } }]) {
      for (const f of [(s) => E.choose(s, "x"), (s) => E.act(s, {}), (s) => E.applyDelta(s, {}), (s) => E.improvise(s, {}), (s) => E.rest(s, "long")]) assert.ok(f(broken).state.hero);
    }
  });
  test("a save made mid-fight continues exactly the same", () => {
    const script = (i) => [{ type: "ability", id: "guard" }, { type: "ability", id: "strike" }, { type: "ability", id: "vanish" }, { type: "defend" }, { type: "end" }][i % 5];
    const s = enter(learn(game("guard", { hero: { maxHp: 400, hp: 400 } }), "guard", "vanish", "extra", "troll"), "pit.two").state;
    s.combat.enemies.forEach((e) => { e.hp = e.maxHp = 150; });
    let a = s;
    let b = s;
    for (let i = 0; i < 60; i++) {
      const x = E.act(a, script(i));
      const y = E.act(JSON.parse(JSON.stringify(b)), script(i));
      assert.deepEqual(x, y);
      a = x.state;
      b = y.state;
      if (!a.combat) break;
    }
    assert.deepEqual(JSON.parse(JSON.stringify(a)), a);
  });
  test("same seed, same game", () => {
    const play = () => {
      let r = E.createGame({ name: "A", species: "elf", cls: "mage", seed: 99, id: "a" });
      const out = [r.events];
      for (const id of ["talk", "pull", "once", "go"]) { r = E.choose(r.state, id); out.push(r.events); }
      return JSON.stringify([out, r.state]);
    };
    assert.equal(play(), play());
  });
});

// A stream of nasty values for anything that arrives from the live DM.
const NASTY = [
  null, undefined, NaN, Infinity, -Infinity, 0, -1, 1e308, 1.5, "", "x", "__proto__", "constructor", "hub.square", "cinder_shard", true, [], {}, [[]], [null], { id: null }, { id: "__proto__", qty: 1 },
  "9".repeat(5000), "\u202e\u0000\u2014evil", { toString: null }, { toJSON() { throw new Error("no"); } }, () => 1, Symbol("s"), 10n, new Date(NaN), { valueOf() { throw new Error("no"); } },
  { id: "potion", qty: 1e9 }, { id: "crown", qty: 1 }, { id: "relic", qty: 1 }, { npc: "ann", delta: 1e9 }, { npc: "__proto__", delta: 5 }, { id: "q", title: "T", status: "active", note: "n" },
  { id: "toString", title: "T", status: "active" }, "2d6", "999d999", ["wall"], ["tyrant", "killer", "wall", "wall", "wall", "wall"], "long", "short", { ability: "blast" }, { item: "potion" }, { ability: "__proto__" },
];
const pickFrom = (rng, list) => list[rng.int(list.length) - 1];

describe("the live DM's door", () => {
  test("applyDelta gives what is allowed and nothing more", () => {
    let s = E.choose(game("guard"), "go").state;
    const r = E.applyDelta(s, {
      xp: 500, gold: 500, items: [{ id: "potion", qty: 50 }, { id: "relic", qty: 1 }, { id: "crown", qty: 1 }, { id: "nope", qty: 1 }], approval: [{ npc: "ann", delta: 99 }, { npc: "ann", delta: 99 }, { npc: "zed", delta: 1 }],
      notes: ["A \u2014 b", 5, "x".repeat(900)], quests: [{ id: "find_cat", title: "Find the cat", status: "active", note: "It is grey." }, { id: "q", title: "Hijack", status: "failed" }], threat: 50, goto: "cinder.arrive",
      shards: { cinder: "claimed" }, ending: "x", hp: 999, level: 10, hero: { level: 10 }, flags: { a: true },
    });
    const n = r.state;
    assert.equal(n.hero.xp, 60);
    assert.equal(n.hero.gold, 76); // 60 at most, and one coin lying at the gate
    assert.deepEqual(n.hero.items.map((i) => [i.id, i.qty]), [["sword", 1], ["potion", 2]]);
    assert.deepEqual(n.approval, { ann: 10 });
    assert.equal(n.threat, 3 + 3);
    assert.equal(n.scene, "cinder.arrive");
    assert.equal(n.notes[0], "A, b");
    assert.ok(n.notes.every((x) => x.length <= 200));
    assert.deepEqual(Object.keys(n.quests), ["find_cat"]);
    assert.deepEqual([n.shards.cinder, n.ending, n.hero.level, n.flags.a], [null, null, 1, undefined]);
    s = E.applyDelta(s, { xp: 60 }).state;
    s = E.applyDelta(s, { xp: 60 }).state;
    s = E.applyDelta(s, { xp: 60 }).state;
    assert.equal(s.hero.xp, 120);
    assert.equal(E.applyDelta(s, { goto: "finale.arrive" }).state.scene, "hub.square");
    assert.equal(E.applyDelta(s, { gold: -99999 }).state.hero.gold, 0);
  });
  test("applyDelta survives hostile input", () => {
    const rng = makeRng(123);
    const keys = ["xp", "gold", "items", "approval", "notes", "quests", "threat", "goto", "shards", "ending", "hero", "__proto__", "state"];
    const base = [game("guard"), E.choose(game("mage"), "go").state, enter(game("guard"), "pit.wall").state];
    for (const v of NASTY) for (const s of base) sound(E.applyDelta(s, v), s);
    for (let i = 0; i < 6000; i++) {
      const s = pickFrom(rng, base);
      const d = {};
      for (const k of keys) if (rng.next() < 0.4) d[k] = rng.next() < 0.5 ? pickFrom(rng, NASTY) : [pickFrom(rng, NASTY), pickFrom(rng, NASTY), pickFrom(rng, NASTY)];
      sound(E.applyDelta(s, d), s);
    }
    function sound(r, s) {
      assert.equal(faults(r).length, 0, faults(r)[0]);
      const h = r.state.hero;
      assert.deepEqual(r.state.shards, s.shards);
      assert.equal(r.state.ending, s.ending);
      assert.equal(h.level, s.hero.level);
      assert.equal(h.hp, s.hero.hp);
      assert.ok(h.xp >= s.hero.xp && h.xp <= s.hero.xp + 60);
      assert.ok(h.gold >= 0 && h.gold <= s.hero.gold + 60);
      assert.ok(h.items.every((i) => E.db.items.has(i.id) && i.qty > 0 && i.qty < 100));
      assert.ok(!h.items.some((i) => ["relic", "crown"].includes(i.id)));
      assert.ok(Object.values(r.state.approval).every((v) => Math.abs(v) <= 10));
      assert.ok(r.state.threat - s.threat <= 6);
      assert.ok(!Object.hasOwn(r.state.quests, "q"));
      assert.deepEqual(JSON.parse(JSON.stringify(r.state)), r.state);
      assert.equal({}.polluted, undefined);
    }
  });
  test("improvise: rolls, clamps and outcomes", () => {
    const s = E.choose(game("guard"), "go").state;
    let r = E.improvise(s, { skill: "persuasion", dc: 900, approach: "honest" });
    assert.equal(r.events.find((e) => e.t === "roll").target, 25);
    assert.equal(r.state.candor, 1);
    r = E.improvise(s, { skill: "persuasion", dc: -5, approach: "pull" });
    assert.equal(r.events.find((e) => e.t === "roll").target, 2);
    assert.equal(r.state.strings, 1);
    assert.equal(E.improvise(s, {}).outcome, "none");
    assert.equal(E.improvise(s, null).outcome, "none");
    assert.equal(E.improvise(s, { spend: { ability: "blast" } }).outcome, "blocked");
    assert.equal(E.improvise(s, { spend: { item: "relic" } }).outcome, "blocked");
    assert.equal(E.improvise({ ...s, ending: "death" }, {}).outcome, "blocked");
    const outcomes = new Set();
    for (let i = 0; i < 100; i++) {
      r = E.improvise({ ...s, rng: i }, { stat: "str", dc: 12, onFail: { damage: "50d6" } });
      outcomes.add(r.outcome);
      assert.ok(r.state.hero.hp >= 1);
      const hit = r.events.find((e) => e.t === "damage");
      assert.equal(!!hit, r.outcome === "fail");
      if (hit) assert.ok(hit.amount <= 6);
    }
    assert.deepEqual([...outcomes].sort(), ["fail", "success"]);
  });
  test("improvise: spending, resting, fighting", () => {
    let s = E.choose(learn(game("guard", { hero: { hp: 4 } }), "vanish", "mend"), "go").state;
    s.hero.items.push({ id: "potion", qty: 1 });
    let r = E.improvise(s, { skill: "stealth", dc: 10, spend: { ability: "vanish" } });
    assert.equal(r.events.find((e) => e.t === "roll").adv, 1);
    assert.equal(r.state.hero.uses.vanish, 1);
    assert.equal(E.improvise(r.state, { skill: "stealth", spend: { ability: "vanish" } }).outcome, "blocked");
    r = E.improvise(s, { spend: { item: "potion" } });
    assert.ok(r.state.hero.hp > 4);
    assert.ok(!r.state.hero.items.some((i) => i.id === "potion"));
    assert.ok(E.improvise(s, { spend: { ability: "mend" } }).state.hero.hp > 4);
    assert.equal(E.improvise(s, { rest: "long" }).state.threat, 4);
    r = E.improvise(s, { fight: ["weak", "tyrant", "nope", "weak", "weak", "weak", "weak"] });
    assert.equal(r.state.combat.enemies.length, 4);
    assert.equal(E.combatView(r.state).canFlee, true);
    let g = r;
    for (let i = 0; i < 80 && g.state.combat; i++) g = E.act(g.state, { type: "ability", id: "strike" });
    if (g.events.some((e) => e.phase === "win")) {
      assert.equal(g.state.scene, "hub.square");
      assert.equal(g.state.visited["hub.square"], s.visited["hub.square"]);
    }
  });
  test("improvise in a fight costs the main action and can win it", () => {
    let s = enter(learn(game("guard"), "guard"), "pit.wall").state;
    let r;
    for (let i = 0; i < 40; i++) { r = E.improvise({ ...s, rng: i }, { skill: "athletics", dc: 5, damage: "99d99", dmgType: "blunt", target: s.combat.enemies[0].key }); if (r.outcome === "success") break; }
    const hit = r.events.find((e) => e.t === "damage" && e.who === "enemy");
    assert.ok(hit.amount > 0 && hit.amount <= 12);
    assert.equal(r.state.combat.main, 0);
    assert.equal(E.improvise(r.state, { skill: "athletics" }).outcome, "blocked");
    s = enter(game("guard"), "pit.weak").state;
    for (let i = 0; i < 40; i++) { r = E.improvise({ ...s, rng: i }, { skill: "athletics", dc: 5, damage: "2d6" }); if (r.outcome === "success") break; }
    assert.equal(r.state.scene, "hub.won");
  });
  test("improvise survives hostile input", () => {
    const rng = makeRng(77);
    const keys = ["skill", "stat", "dc", "adv", "approach", "damage", "dmgType", "target", "onFail", "spend", "fight", "rest", "__proto__"];
    const base = [E.choose(learn(game("mage"), "blast"), "go").state, enter(learn(game("guard", { hero: { maxHp: 900, hp: 900 } }), "blast"), "pit.wall").state];
    for (let i = 0; i < 6000; i++) {
      const s = pickFrom(rng, base);
      const d = {};
      for (const k of keys) if (rng.next() < 0.5) d[k] = rng.next() < 0.6 ? pickFrom(rng, NASTY) : k === "skill" ? "arcana" : { damage: pickFrom(rng, NASTY), ability: pickFrom(rng, NASTY), item: pickFrom(rng, NASTY) };
      const r = E.improvise(s, rng.next() < 0.1 ? pickFrom(rng, NASTY) : d);
      assert.equal(faults(r).length, 0, faults(r)[0]);
      assert.ok(["none", "success", "fail", "blocked"].includes(r.outcome));
      assert.ok(Number.isFinite(r.state.hero.hp) && r.state.hero.hp >= 0);
      assert.ok(!r.state.combat || r.state.combat.enemies.length <= 4);
      assert.deepEqual(JSON.parse(JSON.stringify(r.state)), r.state);
      for (const e of r.events) if (e.t === "roll" && e.vs === "DC" && !e.save && e.label !== "Death save") assert.ok(e.target >= 2 && e.target <= 25);
    }
  });
});
