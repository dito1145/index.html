// A linter for the real game content. Failures name the file area and the id, so the owner can find them.
// Set LINT_WARN=1 to also print warnings: things that work, but are worth a look.
import { test, describe, before, after } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { SKILL_STAT, STATS, COND, DAMAGE_TYPES, SHARD_IDS, RESOLVED, APPROACHES } from "../js/engine/data.js";
import { parse } from "../js/dice.js";

const TAGS = "fire cold lightning light stealth charm fear mind force heal nature beast illusion strength speed craft lore holy shadow music truth".split(" ");
const BACKDROPS = "town crossroads tavern chapel market road forest foundry lava lake shrine underwater library archive mirror tower throne crypt camp void dawn".split(" ");
const MOODS = "calm tense eerie battle sorrow wonder triumph".split(" ");
const ARTS = "wolf bandit skeleton wraith golem cultist serpent spider knight mage beast ooze drake lich swarm tree imp statue drowned mirror".split(" ");
const FEATURES = "none horns ears tusks scales glow feathers bark gears fur fins".split(" ");
const EMBLEMS = "sword shield staff bow lute dagger leaf sun moon flame bolt gear book eye rune paw fist skull mask hourglass".split(" ");
const KINDS = ["attack", "spell", "heal", "guard", "buff", "debuff", "passive"];
const SPECIES_IDS = "wakened human elf dwarf halfling dragonborn gnome halforc tiefling goliath emberkin tidesworn thornling moonkin gearwright ravenfolk foxkin stoneborn starling hollowborn".split(" ");
const CLASS_IDS = "fighter barbarian rogue ranger monk paladin cleric druid bard wizard sorcerer warlock tinker oathbinder stormcaller witchblade runesmith dreamwalker beastbound chronicler".split(" ");
const NPC_IDS = "mira oren sable tamsin garrick isolde wren archivist pip vaelor".split(" ");
// Scenes the engine itself sends the hero to.
const ENTRIES = ["hub.wake", "hub.wake_again", "hub.infirmary", "hub.square", "finale.eclipse"];
const PASSIVE_KEYS = "ac attack damage critRange hpPerLevel extraAttack sneak saves initiative skillAdv resist immune regen relentless lifesteal thorns healBonus firstTurn lucky".split(" ");
const TESTS = "flag not all any shard shards approval below level cls species has gold threat companion active candor strings visited tag hardcore vow flaw echo".split(" ");
const EFFECTS = "flag unflag xp gold item approval threat shard heal damage cond cure quest companion leave candor strings rest note learn ending".split(" ");
const EFFECT_EXTRAS = "if do else text type turns value qty".split(" ");
const PARTS = ["hub", "cinder", "drowned", "hollow", "finale"];

const url = (p) => new URL("../js/" + p, import.meta.url);
const D = { missing: [] };
async function get(file, ...names) {
  if (!existsSync(url(file))) { D.missing.push(file); return; }
  const m = await import(url(file));
  for (const n of names) {
    if (m[n] === undefined) D.missing.push(`${file} export ${n}`);
    D[n === "default" ? file : n] = m[n];
  }
}
const list = (x) => (Array.isArray(x) ? x : Object.entries(x || {}).map(([id, v]) => ({ id, ...v })));
const arr = (v) => (Array.isArray(v) ? v : v === undefined || v === null ? [] : [v]);
const hasKey = (o, k) => !!o && Object.hasOwn(o, k);
const warnings = [];
const warn = (m) => warnings.push(m);

let scenes = [];
let byId = {};
let whole = false;
before(async () => {
  await get("data/species.js", "SPECIES");
  await get("data/origins.js", "ECHOES", "FLAWS", "VOWS");
  await get("data/classes.js", "CLASSES");
  await get("data/abilities.js", "ABILITIES");
  await get("data/enemies.js", "ENEMIES");
  await get("data/items.js", "ITEMS");
  await get("data/world.js", "NPCS", "COMPANIONS", "SHARDS", "SKILLS", "CONDITIONS", "BIBLE");
  for (const p of PARTS) await get(`story/${p}.js`, "default");
  scenes = PARTS.flatMap((p) => arr(D[`story/${p}.js`]));
  byId = Object.fromEntries(scenes.map((s) => [s.id, s]));
  whole = PARTS.every((p) => Array.isArray(D[`story/${p}.js`]));
});
after(() => {
  if (warnings.length && process.env.LINT_WARN) console.log("Warnings\n  " + warnings.join("\n  "));
});

const report = (bad) => assert.ok(!bad.length, `${bad.length} problems\n  ` + bad.slice(0, 60).join("\n  "));

describe("files", () => {
  test("all content files exist and export what they should", () => report(D.missing));
  test("no long dashes in any string", () => {
    const bad = [];
    const walk = (v, path) => {
      if (typeof v === "string") { if (/[\u2012-\u2015\u2e3a\u2e3b]/.test(v)) bad.push(`${path}: ${v.slice(0, 70)}`); }
      else if (v && typeof v === "object") for (const [k, x] of Object.entries(v)) walk(x, path + "." + (x && x.id ? x.id : k));
    };
    for (const k of Object.keys(D)) if (k !== "missing") walk(D[k], k);
    report(bad);
  });
});

function checkApply(list_, bad, at) {
  for (const a of arr(list_)) {
    if (!["target", "self"].includes(a.to)) bad.push(`${at}: apply.to ${a.to}`);
    if (!COND[a.cond]) bad.push(`${at}: condition ${a.cond}`);
    if (!(a.turns >= 1 && a.turns <= 10)) bad.push(`${at}: ${a.cond} turns ${a.turns}`);
    if (a.value !== undefined && !(a.value > 0) && !parse(a.value).ok) bad.push(`${at}: ${a.cond} value ${a.value}`);
  }
}
const goodDice = (d) => parse(d).ok && parse(d).avg > 0;
function checkPassive(p, bad, at) {
  for (const k of Object.keys(p)) if (!PASSIVE_KEYS.includes(k)) bad.push(`${at}: passive key ${k}`);
  for (const s of arr(p.skillAdv)) if (!SKILL_STAT[s] && !STATS.includes(s)) bad.push(`${at}: skillAdv ${s}`);
  for (const s of [...arr(p.resist), ...arr(p.immune)]) if (!DAMAGE_TYPES.includes(s) && !COND[s]) bad.push(`${at}: resist or immune ${s}`);
  if (p.sneak && !goodDice(p.sneak)) bad.push(`${at}: sneak ${p.sneak}`);
}

describe("data", () => {
  test("abilities", () => {
    const bad = [];
    for (const [id, a] of Object.entries(D.ABILITIES || {})) {
      const at = "ability " + id;
      if (a.id !== id) bad.push(`${at}: id is ${a.id}`);
      if (!a.name || !a.text) bad.push(`${at}: needs a name and text`);
      if ((a.text || "").length >= 110) bad.push(`${at}: text is ${a.text.length} characters`);
      if (!KINDS.includes(a.kind)) bad.push(`${at}: kind ${a.kind}`);
      if (!["main", "quick", "none"].includes(a.action)) bad.push(`${at}: action ${a.action}`);
      if ((a.kind === "passive") !== (a.action === "none")) bad.push(`${at}: passive and action disagree`);
      if (a.kind === "passive" && !a.passive) bad.push(`${at}: passive does nothing`);
      if (!["enemy", "all", "self"].includes(a.target)) bad.push(`${at}: target ${a.target}`);
      if (a.uses && !(a.uses.n > 0 && ["short", "long"].includes(a.uses.per))) bad.push(`${at}: uses`);
      if (a.roll) {
        if (!["attack", "save"].includes(a.roll.type) || !STATS.includes(a.roll.stat)) bad.push(`${at}: roll`);
        if (a.roll.type === "save" && !STATS.includes(a.roll.save)) bad.push(`${at}: save ${a.roll.save}`);
        if (a.target === "self") bad.push(`${at}: rolls against self`);
      }
      if (a.damage && (!goodDice(a.damage.dice) || !DAMAGE_TYPES.includes(a.damage.type))) bad.push(`${at}: damage ${JSON.stringify(a.damage)}`);
      if (a.damage && a.target === "self") bad.push(`${at}: damages self`);
      if (a.heal && !goodDice(a.heal.dice)) bad.push(`${at}: heal ${JSON.stringify(a.heal)}`);
      for (const s of arr(a.scale)) if (!(s.level > 1 && s.level <= 10) || !goodDice(s.dice)) bad.push(`${at}: scale ${JSON.stringify(s)}`);
      if (a.combo) {
        if (!COND[a.combo.cond] || COND[a.combo.cond].good) bad.push(`${at}: combo condition ${a.combo.cond}`);
        if (!goodDice(a.combo.dice) || typeof a.combo.consume !== "boolean") bad.push(`${at}: combo ${JSON.stringify(a.combo)}`);
        for (const s of arr(a.combo.scale)) if (!(s.level > 1 && s.level <= 10) || !goodDice(s.dice)) bad.push(`${at}: combo scale ${JSON.stringify(s)}`);
        if (!a.damage || a.target === "self") bad.push(`${at}: a combo needs damage and a foe`);
      }
      for (const t of arr(a.tags)) if (!TAGS.includes(t)) bad.push(`${at}: tag ${t}`);
      checkApply(a.apply, bad, at);
      if (a.passive) checkPassive(a.passive, bad, at);
      if (a.kind !== "passive" && !a.damage && !a.heal && !arr(a.apply).length) bad.push(`${at}: does nothing`);
    }
    report(bad);
  });
  test("species", () => {
    const bad = SPECIES_IDS.filter((id) => !list(D.SPECIES).some((s) => s.id === id)).map((id) => "missing species " + id);
    for (const s of list(D.SPECIES)) {
      const at = "species " + s.id;
      for (const k of Object.keys(s.bonus || {})) if (!STATS.includes(k)) bad.push(`${at}: bonus ${k}`);
      for (const k of arr(s.skills)) if (!SKILL_STAT[k]) bad.push(`${at}: skill ${k}`);
      for (const k of arr(s.traits)) if (!hasKey(D.ABILITIES, k)) bad.push(`${at}: trait ${k}`);
      if (!s.look || !FEATURES.includes(s.look.feature) || !arr(s.look.skin).length) bad.push(`${at}: look`);
    }
    report(bad);
  });
  test("every class can set up and land a combo by level 3", () => {
    const bad = [];
    for (const c of list(D.CLASSES)) {
      const early = [...arr(c.start).map((id) => [id, 1]), ...[2, 3].flatMap((n) => arr((c.choices || {})[n]).map((id) => [id, n]))];
      const works = early.some(([id, n]) => {
        const combo = (D.ABILITIES[id] || {}).combo;
        return combo && early.some(([other, m]) => other !== id && (m === 1 || m !== n) && arr((D.ABILITIES[other] || {}).apply).some((x) => x.to === "target" && x.cond === combo.cond));
      });
      if (!works) bad.push(`class ${c.id}: no combo it can set up itself by level 3`);
    }
    report(bad);
  });
  test("classes have choices at every level from 2 to 10", () => {
    const bad = CLASS_IDS.filter((id) => !list(D.CLASSES).some((s) => s.id === id)).map((id) => "missing class " + id);
    for (const c of list(D.CLASSES)) {
      const at = "class " + c.id;
      if ([...arr(c.stats)].sort().join() !== [...STATS].sort().join()) bad.push(`${at}: stats ${arr(c.stats)}`);
      if (!STATS.includes(c.primary)) bad.push(`${at}: primary ${c.primary}`);
      if (arr(c.saves).length !== 2 || arr(c.saves).some((s) => !STATS.includes(s))) bad.push(`${at}: saves`);
      if (arr(c.skills).length !== 4 || arr(c.skills).some((s) => !SKILL_STAT[s])) bad.push(`${at}: skills ${arr(c.skills)}`);
      if (!(c.hitDie >= 6 && c.hitDie <= 12)) bad.push(`${at}: hitDie`);
      if (!c.armor || !(c.armor.base >= 10 && c.armor.base <= 18)) bad.push(`${at}: armor`);
      if (!EMBLEMS.includes(c.emblem)) bad.push(`${at}: emblem ${c.emblem}`);
      if (!/^#[0-9a-f]{6}$/i.test(c.color || "")) bad.push(`${at}: color ${c.color}`);
      if (arr(c.start).length < 3 || arr(c.start).length > 4) bad.push(`${at}: ${arr(c.start).length} starting abilities`);
      for (const k of arr(c.start)) if (!hasKey(D.ABILITIES, k)) bad.push(`${at}: start ${k}`);
      for (const g of arr(c.gear)) if (!hasKey(D.ITEMS, g.id)) bad.push(`${at}: gear ${g.id}`);
      const seen = new Set(c.start);
      for (let l = 2; l <= 10; l++) {
        const ids = arr((c.choices || {})[l]);
        if (ids.length < 2 || ids.length > 3) bad.push(`${at}: level ${l} offers ${ids.length}`);
        for (const k of ids) {
          if (!hasKey(D.ABILITIES, k)) bad.push(`${at}: level ${l} offers unknown ${k}`);
          if (seen.has(k)) bad.push(`${at}: ${k} is offered twice`);
          seen.add(k);
        }
      }
      if (!arr(c.start).some((k) => { const a = (D.ABILITIES || {})[k]; return a && a.action === "main" && a.damage && !a.uses; })) warn(`${at}: no at will main attack at level 1`);
    }
    report(bad);
  });
  test("enemies", () => {
    const bad = [];
    for (const [id, e] of Object.entries(D.ENEMIES || {})) {
      const at = "enemy " + id;
      if (e.id !== id) bad.push(`${at}: id is ${e.id}`);
      for (const k of ["level", "hp", "ac", "atk", "dc", "xp"]) if (!(e[k] > 0)) bad.push(`${at}: ${k} ${e[k]}`);
      if (typeof e.init !== "number") bad.push(`${at}: init`);
      if (!ARTS.includes(e.art)) bad.push(`${at}: art ${e.art}`);
      if (!["small", "medium", "large", "huge"].includes(e.size)) bad.push(`${at}: size ${e.size}`);
      for (const t of [...arr(e.resist), ...arr(e.vulnerable), ...arr(e.immune)]) if (!DAMAGE_TYPES.includes(t) && !COND[t]) bad.push(`${at}: damage type ${t}`);
      for (const l of arr(e.loot)) if (!hasKey(D.ITEMS, l.id) || !(l.chance > 0 && l.chance <= 1)) bad.push(`${at}: loot ${JSON.stringify(l)}`);
      if (!(e.gold && e.gold[0] >= 0 && e.gold[1] >= e.gold[0])) bad.push(`${at}: gold`);
      if (!arr(e.moves).some((m) => (m.type === "attack" || m.type === "save") && (m.when || "always") === "always")) bad.push(`${at}: no basic attack`);
      const ids = new Set();
      for (const m of arr(e.moves)) {
        const on = `${at} move ${m.id}`;
        if (ids.has(m.id)) bad.push(`${on}: id used twice`);
        ids.add(m.id);
        if (!m.name || !m.text) bad.push(`${on}: needs a name and text`);
        if (!["attack", "save", "buff", "heal", "summon"].includes(m.type)) bad.push(`${on}: type ${m.type}`);
        if (!["always", "bloodied", "first", undefined].includes(m.when)) bad.push(`${on}: when ${m.when}`);
        if (m.type === "attack" && !goodDice(m.dice)) bad.push(`${on}: dice ${m.dice}`);
        if (m.dice && !goodDice(m.dice)) bad.push(`${on}: dice ${m.dice}`);
        if (m.dice && m.type !== "heal" && !DAMAGE_TYPES.includes(m.dmgType)) bad.push(`${on}: dmgType ${m.dmgType}`);
        if (m.type === "save" && !STATS.includes(m.save)) bad.push(`${on}: save ${m.save}`);
        if (m.type === "summon" && !hasKey(D.ENEMIES, m.summon)) bad.push(`${on}: summons ${m.summon}`);
        checkApply(m.apply, bad, on);
      }
    }
    report(bad);
  });
  test("items", () => {
    const bad = [];
    for (const [id, i] of Object.entries(D.ITEMS || {})) {
      const at = "item " + id;
      if (i.id !== id) bad.push(`${at}: id is ${i.id}`);
      if (!i.name || !i.text) bad.push(`${at}: needs a name and text`);
      if (!["weapon", "armor", "charm", "potion", "scroll", "key", "junk"].includes(i.kind)) bad.push(`${at}: kind ${i.kind}`);
      if (typeof i.price !== "number") bad.push(`${at}: price`);
      if (i.kind === "weapon" && (!goodDice(i.dice) || !DAMAGE_TYPES.includes(i.dmgType))) bad.push(`${at}: weapon dice`);
      if (i.kind === "armor" && !i.slot && !(i.ac >= 10)) bad.push(`${at}: armor ac`);
      if (i.passive) checkPassive(i.passive, bad, at);
      if (i.use) {
        if (i.use.ability && !hasKey(D.ABILITIES, i.use.ability)) bad.push(`${at}: uses unknown ability ${i.use.ability}`);
        if (i.use.heal && !goodDice(i.use.heal)) bad.push(`${at}: heals ${i.use.heal}`);
        for (const c of arr(i.use.cure)) if (!COND[c]) bad.push(`${at}: cures ${c}`);
      } else if (["potion", "scroll"].includes(i.kind)) bad.push(`${at}: a ${i.kind} with no use`);
    }
    report(bad);
  });
  test("people, companions, skills and conditions", () => {
    const bad = [];
    for (const id of NPC_IDS) if (!hasKey(D.NPCS, id) && !list(D.NPCS).some((n) => n.id === id)) bad.push("missing npc " + id);
    for (const id of ["oren", "sable", "isolde", "pip"]) if (!list(D.COMPANIONS).some((n) => n.id === id)) bad.push("missing companion " + id);
    for (const c of list(D.COMPANIONS)) {
      const a = c.assist || {};
      if (!a.name || !a.text) bad.push(`companion ${c.id}: assist needs a name and text`);
      if (a.damage && !goodDice(a.damage.dice || a.damage)) bad.push(`companion ${c.id}: damage`);
      if (a.heal && !goodDice(a.heal.dice || a.heal)) bad.push(`companion ${c.id}: heal`);
      checkApply(a.apply, bad, `companion ${c.id}`);
    }
    for (const id of Object.keys(SKILL_STAT)) if (!list(D.SKILLS).some((s) => s.id === id)) bad.push("missing skill " + id);
    for (const id of Object.keys(COND)) if (!list(D.CONDITIONS).some((s) => s.id === id)) bad.push("missing condition " + id);
    for (const id of SHARD_IDS) if (!list(D.SHARDS).some((s) => s.id === id)) bad.push("missing shard " + id);
    report(bad);
  });
});

// ---------------------------------------------------------------- story

const flagsSet = new Set();
const flagsRead = new Map();
const person = (id) => hasKey(D.NPCS, id) || list(D.NPCS).some((n) => n.id === id) || list(D.COMPANIONS).some((n) => n.id === id);
const companion = (id) => list(D.COMPANIONS).some((n) => n.id === id);

function checkCond(c, bad, at) {
  if (c === undefined || c === null) return;
  if (Array.isArray(c) || typeof c !== "object") return void bad.push(`${at}: condition ${JSON.stringify(c)}`);
  if (!Object.keys(c).length) bad.push(`${at}: empty condition`);
  for (const [k, v] of Object.entries(c)) {
    if (!TESTS.includes(k)) bad.push(`${at}: unknown condition ${k}`);
    else if (k === "not") checkCond(v, bad, at);
    else if (k === "all" || k === "any") arr(v).forEach((x) => checkCond(x, bad, at));
    else if (k === "flag") flagsRead.set(v, at);
    else if (k === "shard") { if (!SHARD_IDS.includes(v[0]) || !["located", "resolved", ...RESOLVED].includes(v[1])) bad.push(`${at}: shard ${v}`); }
    else if (k === "approval" || k === "below") { if (!person(v[0]) || typeof v[1] !== "number") bad.push(`${at}: ${k} ${v}`); }
    else if (k === "cls") arr(v).forEach((x) => list(D.CLASSES).some((y) => y.id === x) || bad.push(`${at}: class ${x}`));
    else if (k === "species") arr(v).forEach((x) => list(D.SPECIES).some((y) => y.id === x) || bad.push(`${at}: species ${x}`));
    else if (k === "flaw" || k === "echo") arr(v).forEach((x) => D[k === "flaw" ? "FLAWS" : "ECHOES"].some((y) => y.id === x) || bad.push(`${at}: ${k} ${x}`));
    else if (k === "vow") { if (v !== true) bad.push(`${at}: vow ${v}`); }
    else if (k === "has") { if (!hasKey(D.ITEMS, v)) bad.push(`${at}: has unknown item ${v}`); }
    else if (k === "companion" || k === "active") { if (!companion(v)) bad.push(`${at}: companion ${v}`); }
    else if (k === "visited") { if (whole && !byId[v]) bad.push(`${at}: visited unknown scene ${v}`); }
    else if (k === "tag") { if (!TAGS.includes(v)) bad.push(`${at}: tag ${v}`); }
    else if (["shards", "level", "gold", "threat", "candor", "strings"].includes(k) && typeof v !== "number") bad.push(`${at}: ${k} ${v}`);
  }
}

function checkEffects(list_, bad, at) {
  if (list_ !== undefined && !Array.isArray(list_)) bad.push(`${at}: effects are not a list`);
  for (const e of arr(list_)) {
    if (!e || typeof e !== "object") { bad.push(`${at}: effect ${e}`); continue; }
    if (e.if !== undefined) checkCond(e.if, bad, at);
    if (e.do) checkEffects(e.do, bad, at);
    if (e.else) checkEffects(e.else, bad, at);
    const keys = Object.keys(e);
    for (const k of keys) if (!EFFECTS.includes(k) && !EFFECT_EXTRAS.includes(k)) bad.push(`${at}: unknown effect ${k}`);
    if (!keys.some((k) => EFFECTS.includes(k) || k === "do" || k === "text")) bad.push(`${at}: empty effect ${JSON.stringify(e)}`);
    if (e.flag) flagsSet.add(e.flag);
    if (e.item !== undefined && !hasKey(D.ITEMS, e.item)) bad.push(`${at}: unknown item ${e.item}`);
    if (e.approval && (!person(e.approval[0]) || typeof e.approval[1] !== "number")) bad.push(`${at}: approval ${e.approval}`);
    if (e.shard && (!SHARD_IDS.includes(e.shard[0]) || !["located", ...RESOLVED].includes(e.shard[1]))) bad.push(`${at}: shard ${e.shard}`);
    if (e.heal !== undefined && e.heal !== "full" && !goodDice(e.heal)) bad.push(`${at}: heal ${e.heal}`);
    if (e.damage !== undefined && (!goodDice(e.damage) || (e.type && !DAMAGE_TYPES.includes(e.type)))) bad.push(`${at}: damage ${e.damage} ${e.type}`);
    if (e.cond !== undefined && !COND[e.cond]) bad.push(`${at}: condition ${e.cond}`);
    if (e.cure !== undefined && arr(e.cure).some((c) => !COND[c])) bad.push(`${at}: cure ${e.cure}`);
    if (e.quest && (!e.quest[0] || !["active", "completed", "failed"].includes(e.quest[1]))) bad.push(`${at}: quest ${e.quest}`);
    for (const k of ["companion", "leave"]) if (e[k] !== undefined && !companion(e[k])) bad.push(`${at}: ${k} ${e[k]}`);
    if (e.rest !== undefined && !["short", "long"].includes(e.rest)) bad.push(`${at}: rest ${e.rest}`);
    if (e.learn !== undefined && !hasKey(D.ABILITIES, e.learn)) bad.push(`${at}: learn ${e.learn}`);
    for (const k of ["xp", "gold", "threat", "candor", "strings"]) if (e[k] !== undefined && typeof e[k] !== "number") bad.push(`${at}: ${k} ${e[k]}`);
  }
}

const exits = (s) => [
  ...(s.combat ? [s.combat.win, s.combat.lose, s.combat.flee] : []),
  ...arr(s.choices).flatMap((c) => [c.goto, c.success && c.success.goto, c.fail && c.fail.goto]),
].filter(Boolean);
const endsHere = (effects) => arr(effects).some((e) => e && e.ending && !e.if);

describe("story", () => {
  test("scenes are well formed and every id they name exists", () => {
    const bad = [];
    const ids = new Set();
    for (const s of scenes) {
      if (ids.has(s.id)) bad.push(`scene ${s.id} is defined twice`);
      ids.add(s.id);
      if (!PARTS.includes(s.region) || s.id.split(".")[0] !== s.region) bad.push(`${s.id}: region ${s.region}`);
      if (!s.title) bad.push(`${s.id}: no title`);
      if (!BACKDROPS.includes(s.backdrop)) bad.push(`${s.id}: backdrop ${s.backdrop}`);
      if (!MOODS.includes(s.mood)) bad.push(`${s.id}: mood ${s.mood}`);
      if (s.speaker !== undefined && !person(s.speaker)) bad.push(`${s.id}: speaker ${s.speaker}`);
      if (!arr(s.text).length) bad.push(`${s.id}: no text`);
      for (const t of arr(s.text)) if (typeof t !== "string") { checkCond(t.if, bad, s.id + " text"); if (!t.text) bad.push(`${s.id}: empty conditional text`); }
      const words = arr(s.text).map((t) => (typeof t === "string" ? t : arr(t.text).join(" "))).join(" ");
      for (const m of words.match(/\{[^}]*\}/g) || []) if (!["{name}", "{species}", "{class}", "{vow}"].includes(m)) bad.push(`${s.id}: placeholder ${m}`);
      checkEffects(s.enter, bad, s.id + " enter");
      checkEffects(s.first, bad, s.id + " first");
      if (s.combat) {
        if (!arr(s.combat.enemies).length) bad.push(`${s.id}: a fight with nobody`);
        for (const e of arr(s.combat.enemies)) if (!hasKey(D.ENEMIES, e)) bad.push(`${s.id}: unknown enemy ${e}`);
        if (!s.combat.win) bad.push(`${s.id}: a fight that leads nowhere`);
        if (arr(s.choices).length) bad.push(`${s.id}: a fight with choices, which are never shown`);
      }
      const seen = new Set();
      for (const c of arr(s.choices)) {
        const at = `${s.id} choice ${c.id}`;
        if (!c.id || seen.has(c.id)) bad.push(`${at}: missing or repeated id`);
        seen.add(c.id);
        if (!c.label || c.label.length >= 60) bad.push(`${at}: label is ${(c.label || "").length} characters`);
        if (c.approach !== undefined && !APPROACHES.includes(c.approach)) bad.push(`${at}: approach ${c.approach}`);
        checkCond(c.if, bad, at);
        checkEffects(c.do, bad, at);
        if (c.check) {
          const k = c.check;
          if (k.skill !== undefined ? !SKILL_STAT[k.skill] : !STATS.includes(k.stat)) bad.push(`${at}: check ${k.skill || k.stat}`);
          if (!(k.dc >= 5 && k.dc <= 25)) bad.push(`${at}: dc ${k.dc}`);
          for (const t of arr(k.tags)) if (!TAGS.includes(t)) bad.push(`${at}: tag ${t}`);
          checkCond(k.adv, bad, at + " adv");
          if (!c.success || !c.fail) bad.push(`${at}: a check needs success and fail`);
          for (const b of ["success", "fail"]) if (c[b]) {
            checkEffects(c[b].do, bad, `${at} ${b}`);
            if (!c[b].text && !c[b].goto) warn(`${at}: ${b} says nothing and goes nowhere`);
          }
          if (c.success && !c.once && !c.if && !c.success.goto && arr(c.success.do).some((e) => e.xp > 0 || e.gold > 0 || e.item)) warn(`${at}: reward can be repeated on each visit, wants once`);
        } else {
          if (c.success || c.fail) bad.push(`${at}: outcomes without a check`);
          if (!c.goto && !c.once && !c.if && arr(c.do).some((e) => !e.if && (e.xp > 0 || e.gold > 0 || (e.item && !(e.qty < 0))))) warn(`${at}: free reward without once`);
        }
      }
    }
    report(bad);
  });
  test("every goto leads somewhere", () => {
    const bad = [];
    for (const s of scenes) for (const id of exits(s)) if (!byId[id] && (whole || D[`story/${id.split(".")[0]}.js`])) bad.push(`${s.id} leads to ${id}, which does not exist`);
    report(bad);
  });
  test("every scene has a guaranteed way out", () => {
    const bad = [];
    for (const s of scenes) {
      if (s.combat || endsHere(s.enter) || endsHere(s.first)) continue;
      if (!arr(s.choices).some((c) => c.if === undefined && !c.check && !c.once && c.goto)) {
        const loose = arr(s.choices).some((c) => c.if === undefined && !c.check && (c.goto || arr(c.do).some((e) => e.ending)));
        const checked = arr(s.choices).some((c) => c.if === undefined && c.check && c.success && c.success.goto && c.fail && c.fail.goto);
        const ends = arr(s.choices).some((c) => arr(c.do).some((e) => e.ending));
        if (loose || checked || ends) warn(`${s.id}: its only sure way out is a check, a once choice or an ending`);
        else bad.push(s.id);
      }
    }
    report(bad);
  });
  test("every scene can be reached", () => {
    if (!whole) return;
    const seen = new Set();
    const queue = ENTRIES.filter((id) => byId[id]);
    while (queue.length) {
      const id = queue.pop();
      if (seen.has(id)) continue;
      seen.add(id);
      for (const n of exits(byId[id])) if (byId[n] && !seen.has(n)) queue.push(n);
    }
    report(scenes.map((s) => s.id).filter((id) => !seen.has(id)));
  });
  test("the scenes the engine needs are there, and home is always reachable", () => {
    if (!whole) return;
    const bad = [...ENTRIES, "hub.market", "hub.inn", "hub.board", "cinder.arrive", "drowned.arrive", "hollow.arrive", "finale.arrive"].filter((id) => !byId[id]);
    const reach = (from) => {
      const seen = new Set([from]);
      const queue = [from];
      while (queue.length) for (const n of exits(byId[queue.pop()])) if (byId[n] && !seen.has(n)) { seen.add(n); queue.push(n); }
      return seen;
    };
    for (const s of scenes) {
      if (s.region === "finale") continue;
      if (!reach(s.id).has("hub.square")) bad.push(`${s.id} has no road back to hub.square`);
    }
    report(bad);
  });
  test("the game can end, and flags that are read are set somewhere", () => {
    if (!whole) return;
    const text = JSON.stringify(scenes);
    assert.ok(/"ending":/.test(text), "no ending anywhere");
    for (const id of SHARD_IDS) assert.ok(RESOLVED.some((r) => text.includes(`"shard":["${id}","${r}"]`)), `the ${id} shard can never be resolved`);
    report([...flagsRead].filter(([f]) => !flagsSet.has(f) && f !== "eclipse_called").map(([f, at]) => `${at} reads flag ${f}, which nothing sets`));
  });
});
