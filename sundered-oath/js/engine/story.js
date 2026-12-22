// Scenes, choices, effects, travel, shops and rests.
import { arr, clamp, isObj, num, own, safeId, signed } from "./util.js";
import { db, COND, RESOLVED, SHARD_IDS, XP, MAX_LEVEL, STATS, scaled } from "./data.js";
import { roll } from "../dice.js";
import { toSeed } from "../rng.js";
import {
  BLANK, run, emit, fail, info, note, test, checkOdds, rollCheck, addCond, dropCond, tickConds, hurtHero, healHero,
  gainXp, restHero, addThreat,
} from "./core.js";
import { previewHero, addItem, itemQty, refit, slotOf, usesLeft, passivesOf, modOf } from "./hero.js";
import { startCombat } from "./combat.js";

const HOME = ["hub.square", "hub.wake"];
export const DOORS = ["cinder.arrive", "drowned.arrive", "hollow.arrive", "finale.arrive"];
const HUB_PLACES = ["hub.square", "hub.market", "hub.inn", "hub.infirmary", "hub.board"];
const LEAVE = "_leave";
const LEARNED_MAX = 60;

export const sceneOf = (id) => (typeof id === "string" ? db.scenes.get(id) : undefined);
export const regionOf = (scene) => scene.region || String(scene.id).split(".")[0];
export const firstScene = (...ids) => [...ids, ...HOME].find((id) => sceneOf(id));
export const isDead = (s) => s.ending === "death";

// ---------------------------------------------------------------- words

export function fillText(s, text) {
  if (typeof text !== "string") return "";
  if (!text.includes("{")) return text;
  const names = {
    name: () => s.hero.name,
    species: () => ((db.species.get(s.hero.species) || {}).name || s.hero.species || "stranger").toLowerCase(),
    vow: () => s.hero.vow || "",
    class: () => ((db.classes.get(s.hero.cls) || {}).name || s.hero.cls || "wanderer").toLowerCase(),
  };
  return text
    .replace(/\b([Aa]) \{(species|class)\}/g, (_, a, k) => (/^[aeiou]/.test(names[k]()) ? a + "n" : a) + " " + names[k]())
    .replace(/(^|[.!?]["']? )\{(species|class)\}/g, (_, lead, k) => lead + names[k]()[0].toUpperCase() + names[k]().slice(1))
    .replace(/\{(name|species|class|vow)\}/g, (_, k) => names[k]());
}

const say = (ctx, text) => {
  for (const t of arr(text)) if (typeof t === "string" && t) emit(ctx, "text", { text: fillText(ctx.s, t) });
};

// ---------------------------------------------------------------- effects

export function applyEffects(ctx, effects) {
  for (const e of arr(effects)) {
    if (!isObj(e)) { fail(ctx, "Bad effect: " + JSON.stringify(e)); continue; }
    if (e.if !== undefined && !test(ctx.s, e.if)) { if (e.else) applyEffects(ctx, e.else); continue; }
    if (e.do !== undefined) applyEffects(ctx, e.do);
    applyOne(ctx, e);
  }
}

const KNOWN = [
  "flag", "unflag", "xp", "gold", "item", "approval", "threat", "shard", "heal", "damage", "cond", "cure", "quest",
  "companion", "leave", "candor", "strings", "rest", "note", "learn", "ending",
];

function applyOne(ctx, e) {
  const s = ctx.s;
  const h = s.hero;
  const kinds = KNOWN.filter((k) => own(e, k) !== undefined);
  if (!kinds.length) {
    if (e.text !== undefined) say(ctx, e.text);
    else if (e.do === undefined) fail(ctx, "Unknown effect: " + JSON.stringify(e).slice(0, 80));
    return;
  }
  if (e.text) say(ctx, e.text);
  for (const k of kinds) {
    const v = e[k];
    switch (k) {
      case "flag": for (const f of arr(v)) if (safeId(f)) s.flags[f] = true; break;
      case "unflag": for (const f of arr(v)) delete s.flags[f]; break;
      case "xp": gainXp(ctx, v); break;
      case "gold": changeGold(ctx, num(v)); break;
      case "item": giveItem(ctx, v, num(e.qty, 1)); break;
      case "approval": changeApproval(ctx, arr(v)[0], num(arr(v)[1])); break;
      case "threat": addThreat(ctx, v); break;
      case "shard": setShard(ctx, arr(v)[0], arr(v)[1]); break;
      case "heal":
        healHero(ctx, v === "full" ? h.maxHp : roll(v, ctx.rng).total);
        break;
      case "damage": {
        // Outside a fight, wounds stop at 1 hp: the story decides who dies, not a stray stair.
        const r = roll(v, ctx.rng);
        hurtHero(ctx, r.total, e.type || "blunt", { dice: r.dice, floor: 1 });
        break;
      }
      case "cond": addCond(ctx, h, v, e.turns, e.value); break;
      case "cure": for (const c of arr(v)) dropCond(ctx, h, c); break;
      case "quest": setQuest(ctx, arr(v)); break;
      case "companion": join(ctx, v); break;
      case "leave": part(ctx, v); break;
      case "candor":
      case "strings": {
        const next = clamp(s[k] + Math.round(num(v)), 0, 99);
        if (next !== s[k]) emit(ctx, k, { delta: next - s[k], total: next });
        s[k] = next;
        break;
      }
      case "rest": restHero(ctx, v); break;
      case "note": addNote(ctx, v); break;
      case "learn": learn(ctx, v); break;
      case "ending":
        s.ending = String(v);
        emit(ctx, "ending", { id: s.ending });
        break;
    }
  }
}

export function changeGold(ctx, delta) {
  const h = ctx.s.hero;
  const next = clamp(h.gold + Math.round(delta), 0, 99999);
  const d = next - h.gold;
  h.gold = next;
  if (d) emit(ctx, "gold", { delta: d, total: next });
}

export function giveItem(ctx, id, qty) {
  const item = db.items.get(id);
  if (!item) return fail(ctx, "Unknown item: " + id);
  const d = addItem(ctx.s.hero, id, qty);
  refit(ctx.s.hero);
  if (d) emit(ctx, "item", { id, qty: d, name: item.name });
}

export function changeApproval(ctx, npc, delta) {
  if (!db.npcs.has(npc) && !db.companions.has(npc)) return fail(ctx, "Unknown person: " + npc);
  const s = ctx.s;
  const old = num(own(s.approval, npc));
  const total = clamp(old + Math.round(delta), -100, 100);
  s.approval[npc] = total;
  if (total !== old) emit(ctx, "approval", { npc, delta: total - old, total });
}

function setShard(ctx, id, status) {
  if (!SHARD_IDS.includes(id) || !["located", ...RESOLVED].includes(status)) return fail(ctx, `Unknown shard change: ${id} ${status}`);
  // A resolved shard stays resolved.
  if (status === "located" && ctx.s.shards[id]) return;
  if (ctx.s.shards[id] === status) return;
  ctx.s.shards[id] = status;
  emit(ctx, "shard", { id, status });
}

const QUEST = ["active", "completed", "failed"];
export function setQuest(ctx, [id, status, title, text], side = false) {
  if (!safeId(id) || !QUEST.includes(status)) return fail(ctx, "Bad quest: " + id);
  const old = own(ctx.s.quests, id);
  const next = { title: title || (old && old.title) || id, status, note: text || (old && old.note) || "" };
  if (side) next.side = true;
  if (old && old.title === next.title && old.status === next.status && old.note === next.note) return;
  ctx.s.quests[id] = next;
  emit(ctx, "quest", { id, status, title: next.title, note: next.note });
}

function join(ctx, id) {
  const c = db.companions.get(id);
  if (!c) return fail(ctx, "Unknown companion: " + id);
  const s = ctx.s;
  if (s.companions.includes(id)) return;
  s.companions.push(id);
  if (!s.active) s.active = id;
  emit(ctx, "companion", { id, joined: true, name: c.name });
}

function part(ctx, id) {
  const s = ctx.s;
  if (!s.companions.includes(id)) return;
  s.companions = s.companions.filter((x) => x !== id);
  if (s.active === id) s.active = s.companions[0] || null;
  emit(ctx, "companion", { id, joined: false, name: (db.companions.get(id) || {}).name });
}

export function addNote(ctx, text) {
  if (typeof text !== "string" || !text) return;
  const s = ctx.s;
  if (s.notes.includes(text)) return;
  s.notes.push(text);
  if (s.notes.length > LEARNED_MAX) s.notes = s.notes.slice(-LEARNED_MAX);
}

function learn(ctx, id) {
  const a = db.abilities.get(id);
  if (!a) return fail(ctx, "Unknown ability: " + id);
  const h = ctx.s.hero;
  if (h.abilities.includes(id)) return;
  h.abilities.push(id);
  refit(h);
  info(ctx, "You learn " + a.name + ".", { ability: id });
}

// ---------------------------------------------------------------- moving between scenes

export function enterScene(ctx, id) {
  const s = ctx.s;
  let scene = sceneOf(id);
  if (!scene) {
    fail(ctx, "Unknown scene: " + id);
    return false;
  }
  if (++ctx.depth > 12) {
    fail(ctx, "Scene loop at " + id);
    return false;
  }
  // The clock runs out once: the next quiet scene becomes the eclipse.
  if (
    s.threat >= 100 && !s.flags.eclipse_called && !isDead(s) && !scene.combat &&
    regionOf(scene) !== "finale" && scene.id !== "hub.wake_again" && sceneOf("finale.eclipse")
  ) {
    scene = sceneOf("finale.eclipse");
  }
  if (scene.id === "finale.eclipse") s.flags.eclipse_called = true;
  const from = sceneOf(s.scene);
  const region = regionOf(scene);
  const arriving = SHARD_IDS.includes(region) && (!from || regionOf(from) !== region);
  s.scene = scene.id;
  s.tried = {};
  s.aiChoices = [];
  const seen = num(own(s.visited, scene.id) === true ? 1 : own(s.visited, scene.id));
  s.visited[scene.id] = seen + 1;
  emit(ctx, "scene", { id: scene.id, title: scene.title });
  if (arriving) addThreat(ctx, 3);
  if (!seen) applyEffects(ctx, scene.first);
  applyEffects(ctx, scene.enter);
  if (scene.combat && !isDead(s)) beginSceneFight(ctx, scene);
  return true;
}

function beginSceneFight(ctx, scene) {
  const c = scene.combat;
  if (!isObj(c)) return;
  if (c.intro) say(ctx, c.intro);
  startCombat(ctx, { enemies: c.enemies, win: c.win, lose: c.lose, flee: c.flee });
}

// ---------------------------------------------------------------- what the player sees

const choiceId = (choice, i) => (typeof choice.id === "string" && choice.id ? choice.id : "c" + i);

function openChoices(s, scene) {
  if (scene.combat) return [];
  return arr(scene.choices)
    .map((choice, i) => (isObj(choice) ? { choice, id: choiceId(choice, i) } : null))
    .filter(Boolean)
    .filter(({ choice, id }) => {
      if (choice.once && own(s.used, scene.id + "." + id)) return false;
      if (own(s.tried, id)) return false;
      return test(s, choice.if);
    });
}

function boostsFor(s, check) {
  const tags = arr(check.tags);
  if (!tags.length) return [];
  return s.hero.abilities.filter((id) => {
    const a = db.abilities.get(id);
    return a && a.action !== "none" && a.kind !== "passive" && usesLeft(s.hero, a) !== 0 && arr(a.tags).some((t) => tags.includes(t));
  });
}

export function sceneView(state) {
  const s = { ...BLANK(), ...state };
  const scene = sceneOf(s.scene);
  if (!scene) {
    return {
      id: s.scene, title: "Somewhere on the road", backdrop: "road", mood: "calm", speaker: undefined, region: "hub",
      paragraphs: ["The road has shifted under you. It does that. The lamps of Ashveil are still where you left them."],
      choices: s.combat || isDead(s) ? [] : [leaveChoice()],
    };
  }
  const paragraphs = [];
  for (const p of arr(scene.text)) {
    if (typeof p === "string") paragraphs.push(fillText(s, p));
    else if (isObj(p) && test(s, p.if)) for (const t of arr(p.text)) paragraphs.push(fillText(s, t));
  }
  let choices = [];
  if (!s.combat && !isDead(s)) {
    choices = openChoices(s, scene).map(({ choice, id }) => {
      const out = { id, label: fillText(s, choice.label), approach: choice.approach, check: null, boosts: [] };
      if (isObj(choice.check)) {
        const o = checkOdds(s, choice.check, choice);
        out.check = { label: o.label, dc: o.dc, mod: o.mod, adv: o.adv, chance: o.chance };
        // A boost is only worth offering when it would change the odds.
        const up = checkOdds(s, choice.check, { approach: choice.approach, boosted: true });
        if (up.chance > o.chance) out.boosts = boostsFor(s, choice.check);
        if (out.boosts.length) out.check.boostChance = up.chance;
      }
      return out;
    });
    if (!choices.length) choices = [leaveChoice()];
  }
  return {
    id: scene.id, region: regionOf(scene), title: scene.title || "", backdrop: scene.backdrop || "road", mood: scene.mood || "calm",
    speaker: scene.speaker, paragraphs, choices,
  };
}

const leaveChoice = () => ({ id: LEAVE, label: "Take the road back to Ashveil", approach: undefined, check: null, boosts: [] });

export function choose(state, id, { boost } = {}) {
  return run(state, (ctx) => {
    const s = ctx.s;
    if (isDead(s)) return void fail(ctx, "This story has ended.");
    if (s.combat) return void fail(ctx, "Finish the fight first.");
    const view = sceneView(s);
    if (id === LEAVE && view.choices.some((c) => c.id === LEAVE)) {
      s.turn++;
      const here = sceneOf(s.scene);
      const onward = here && here.combat && sceneOf(here.combat.win) ? here.combat.win : firstScene();
      if (onward) enterScene(ctx, onward);
      return;
    }
    const scene = sceneOf(s.scene);
    const open = scene && openChoices(s, scene).find((x) => x.id === id);
    if (!open) return void fail(ctx, "That is not possible now.");
    const { choice } = open;
    s.turn++;
    s.used[scene.id + "." + id] = true;
    note(ctx, "choice", fillText(s, choice.label));
    if (!isObj(choice.check)) {
      say(ctx, choice.text);
      follow(ctx, choice);
      return;
    }
    let boosted = false;
    if (boost !== undefined && boost !== null) {
      if (!boostsFor(s, choice.check).includes(boost)) fail(ctx, "That ability cannot help here.");
      else {
        const a = db.abilities.get(boost);
        spendUse(s.hero, a);
        boosted = true;
        info(ctx, `You lean on ${a.name}.`, { ability: a.id });
      }
    }
    approachCost(ctx, choice.approach);
    const ok = rollCheck(ctx, checkOdds(s, choice.check, { approach: choice.approach, boosted }));
    const branch = isObj(ok ? choice.success : choice.fail) ? (ok ? choice.success : choice.fail) : {};
    // A check is one honest attempt per visit, so nobody has to grind the dice.
    s.tried[id] = true;
    say(ctx, branch.text);
    follow(ctx, { do: [...arr(choice.do), ...arr(branch.do)], goto: branch.goto || choice.goto });
  });
}

export function approachCost(ctx, approach) {
  const k = approach === "honest" ? "candor" : approach === "pull" ? "strings" : null;
  if (!k) return;
  ctx.s[k] = clamp(ctx.s[k] + 1, 0, 99);
  emit(ctx, k, { delta: 1, total: ctx.s[k] });
}

export function spendUse(hero, ability) {
  if (ability && isObj(ability.uses)) hero.uses[ability.id] = num(own(hero.uses, ability.id)) + 1;
}

function follow(ctx, branch) {
  const h = ctx.s.hero;
  tickConds(ctx, h, true);
  tickConds(ctx, h, false);
  applyEffects(ctx, branch.do);
  if (branch.goto) enterScene(ctx, branch.goto);
}

// ---------------------------------------------------------------- travel

export function travelTargets(state) {
  const s = { ...BLANK(), ...state };
  const here = sceneOf(s.scene);
  if (!here || s.combat || isDead(s) || here.combat || regionOf(here) === "finale" || !own(s.visited, "hub.square")) return [];
  const ids = [];
  const region = regionOf(here);
  if (region === "hub") {
    // The road doors are at the crossroads, so they open for fast travel once the hero has stood there.
    const from = ["hub.square", "hub.crossroads"].filter((id) => own(s.visited, id));
    const offered = from.flatMap((id) => arr((sceneOf(id) || {}).choices).filter((c) => isObj(c) && test({ ...s, scene: id }, c.if)).map((c) => c.goto));
    ids.push(...HUB_PLACES, ...DOORS.filter((d) => offered.includes(d)));
  } else {
    ids.push("hub.square", region + ".arrive");
  }
  return [...new Set(ids)]
    .filter((id) => id !== s.scene && sceneOf(id) && !sceneOf(id).combat)
    .map((id) => ({ id, title: sceneOf(id).title || id }));
}

export function travel(state, id) {
  return run(state, (ctx) => {
    if (!travelTargets(ctx.s).some((t) => t.id === id)) return void fail(ctx, "You cannot go there now.");
    ctx.s.turn++;
    enterScene(ctx, id);
  });
}

// ---------------------------------------------------------------- pockets, shops, rests, company

const quiet = (ctx) => {
  if (isDead(ctx.s)) return fail(ctx, "This story has ended."), false;
  if (ctx.s.combat) return fail(ctx, "Not in the middle of a fight."), false;
  return true;
};

// Healing, cures and boons outside a fight. Returns whether there was anything to do.
export function selfCare(ctx, ability, use, dry = false) {
  const h = ctx.s.hero;
  const cures = arr(use && use.cure).filter((c) => h.conditions.some((x) => x.id === c));
  const mend = ability && isObj(ability.heal) ? ability.heal : null;
  const heal = (use && use.heal) || (mend && scaled(ability, mend.dice, h.level));
  const boons = arr(ability && ability.apply).filter((a) => isObj(a) && a.to === "self" && own(COND, a.cond) && COND[a.cond].good);
  if (!(heal && h.hp < h.maxHp) && !cures.length && !boons.length) return false;
  if (dry) return true;
  if (heal) healHero(ctx, roll(heal, ctx.rng).total + (mend && STATS.includes(mend.stat) ? modOf(h.stats[mend.stat]) : 0) + passivesOf(h).healBonus);
  for (const c of cures) dropCond(ctx, h, c);
  for (const b of boons) addCond(ctx, h, b.cond, b.turns, b.value);
  return true;
}

export function useItem(state, id) {
  return run(state, (ctx) => {
    if (!quiet(ctx)) return;
    const h = ctx.s.hero;
    const item = db.items.get(id);
    if (!item || !itemQty(h, id)) return void fail(ctx, "You do not have that.");
    const use = isObj(item.use) ? item.use : null;
    if (!use) return void fail(ctx, "There is nothing to use it for.");
    const ability = use.ability ? db.abilities.get(use.ability) : null;
    if (!selfCare(ctx, ability, use, true)) return void fail(ctx, use.heal ? "You are already at full health." : use.cure ? "There is nothing to cure." : "That is better saved for a fight.");
    giveItem(ctx, id, -1);
    selfCare(ctx, ability, use);
  });
}

export function equip(state, id) {
  return run(state, (ctx) => {
    if (!quiet(ctx)) return;
    const h = ctx.s.hero;
    const item = db.items.get(id);
    const slot = slotOf(item);
    if (!item || !itemQty(h, id)) return void fail(ctx, "You do not have that.");
    if (!slot) return void fail(ctx, "That cannot be worn or wielded.");
    const off = h.gear[slot] === id;
    h.gear[slot] = off ? null : id;
    refit(h);
    info(ctx, off ? `You put away the ${item.name}.` : `You equip the ${item.name}.`, { quiet: true });
  });
}

export const sellPrice = (item) => Math.floor(num(item && item.price) / 2);
const forSale = (item) => !!item && num(item.price) > 0 && item.kind !== "key";

export function buy(state, id) {
  return run(state, (ctx) => {
    if (!quiet(ctx)) return;
    const item = db.items.get(id);
    if (!forSale(item)) return void fail(ctx, "That is not for sale.");
    const price = Math.ceil(item.price);
    if (ctx.s.hero.gold < price) return void fail(ctx, "You cannot afford that.");
    changeGold(ctx, -price);
    giveItem(ctx, id, 1);
  });
}

export function sell(state, id) {
  return run(state, (ctx) => {
    if (!quiet(ctx)) return;
    const item = db.items.get(id);
    if (!item || !itemQty(ctx.s.hero, id)) return void fail(ctx, "You do not have that.");
    if (!forSale(item) || sellPrice(item) < 1) return void fail(ctx, "Nobody will buy that.");
    giveItem(ctx, id, -1);
    changeGold(ctx, sellPrice(item));
  });
}

export function rest(state, kind) {
  return run(state, (ctx) => {
    if (!quiet(ctx)) return;
    if (kind !== "short" && kind !== "long") return void fail(ctx, "Rest how?");
    ctx.s.turn++;
    restHero(ctx, kind);
  });
}

export function setActive(state, id) {
  return run(state, (ctx) => {
    const s = ctx.s;
    if (!quiet(ctx)) return;
    if (id !== null && id !== undefined && !s.companions.includes(id)) return void fail(ctx, "They are not travelling with you.");
    s.active = id || null;
    const c = db.companions.get(id);
    info(ctx, c ? c.name + " walks beside you." : "You walk alone for now.", { quiet: true });
  });
}

// ---------------------------------------------------------------- levels

export function levelOptions(state) {
  const h = state.hero;
  if (!num(state.pendingLevels) || h.level >= MAX_LEVEL) return null;
  const level = h.level + 1;
  const cls = db.classes.get(h.cls);
  const ids = arr(cls && isObj(cls.choices) ? cls.choices[level] : []);
  return {
    level,
    abilities: ids.filter((id) => !h.abilities.includes(id)).map((id) => db.abilities.get(id)).filter(Boolean),
    stat: level === 4 || level === 8,
  };
}

export function levelUp(state, { ability, stat } = {}) {
  return run(state, (ctx) => {
    const s = ctx.s;
    const h = s.hero;
    const o = levelOptions(s);
    if (!o) return void fail(ctx, "No level to take.");
    if (o.abilities.length && !o.abilities.some((a) => a.id === ability)) return void fail(ctx, "Choose one of the abilities on offer.");
    if (o.stat && !STATS.includes(stat)) return void fail(ctx, "Choose a stat to raise.");
    h.level = o.level;
    s.pendingLevels--;
    h.hitDice++;
    if (o.abilities.length) h.abilities.push(ability);
    if (o.stat) h.stats[stat] = Math.min(20, num(h.stats[stat], 10) + 2);
    refit(h);
    const a = db.abilities.get(ability);
    info(ctx, `You are level ${h.level}.` + (o.abilities.length ? ` You learn ${a.name}.` : "") + (o.stat ? ` ${stat.toUpperCase()} ${h.stats[stat]} (${signed(Math.floor((h.stats[stat] - 10) / 2))}).` : ""));
  });
}

// ---------------------------------------------------------------- a new game

export function createGame({ seed, id, hardcore, ...who } = {}) {
  const hero = previewHero(who);
  const s = BLANK();
  s.seed = toSeed(seed === undefined || seed === null ? hero.name + hero.species + hero.cls : seed);
  s.rng = s.seed;
  s.id = typeof id === "string" && id ? id.slice(0, 80) : "game-" + s.seed.toString(36);
  s.hardcore = !!hardcore;
  s.hero = hero;
  s.scene = "";
  return run(s, (ctx) => {
    const start = firstScene("hub.wake");
    if (start) enterScene(ctx, start);
    else {
      ctx.s.scene = "hub.wake";
      fail(ctx, "There is no first scene.");
    }
  });
}

export const nextLevelXp = (level) => (level >= MAX_LEVEL ? null : XP[level]);
