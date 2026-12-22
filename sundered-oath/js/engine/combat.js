// Turn-based fights. Abilities, items and enemy moves are all data: this file only interprets them.
import { arr, clamp, isObj, num } from "./util.js";
import { db, BAL, COND, STATS, STAT_NAMES, scaled, grown, profAt } from "./data.js";
import { roll, parse, average } from "../dice.js";
import {
  run, emit, fail, info, d20, net, chanceOf, addCond, dropCond, tickConds, hurtHero, soak, healHero, gainXp, addThreat, checkOdds, rollCheck,
} from "./core.js";
import { derived, armorClass, passivesOf, modOf, cond, usesLeft, itemQty } from "./hero.js";
import { enterScene, firstScene, giveItem, changeGold, spendUse, isDead, sceneOf } from "./story.js";

const MAX_FOES = 6;
const MAX_LIVING = 4;
const MAX_SUMMONS = 4;

const living = (c) => c.enemies.filter((e) => e.hp > 0);
const defOf = (e) => db.enemies.get(e.id) || { id: e.id, moves: [] };

// ---------------------------------------------------------------- starting and ending

export function startCombat(ctx, { enemies, win, lose, flee, stay = false, opening = null }) {
  const s = ctx.s;
  const ids = [];
  for (const id of arr(enemies)) {
    if (db.enemies.has(id)) ids.push(id);
    else fail(ctx, "Unknown enemy: " + id);
  }
  s.combat = {
    round: 1, turn: "hero", main: 1, quick: 1, enemies: [], win: win || null, lose: lose || null, flee: flee || null,
    companionUsed: false, stay, made: 0, summons: 0, relentless: false,
  };
  const c = s.combat;
  const group = ids.slice(0, MAX_FOES);
  for (const id of group) spawn(ctx, id, group.length);
  emit(ctx, "combat", { phase: "start", enemies: c.enemies.map((e) => e.key) });
  if (!c.enemies.length) return winFight(ctx);
  for (const e of c.enemies) chooseIntent(ctx, e);
  openingRound(ctx, opening);
}

// Each enemy that beats the hero's initiative acts before the first hero turn.
function openingRound(ctx, opening) {
  const s = ctx.s;
  const c = s.combat;
  const h = s.hero;
  const p = passivesOf(h);
  const { kept } = d20(ctx, 0, p.lucky);
  const mine = opening === "hero" ? 99 : opening === "enemy" ? 0 : kept + modOf(h.stats.dex) + p.initiative;
  const quick = c.enemies.filter((e) => ctx.rng.int(20) + num(defOf(e).init) > mine);
  c.first = quick.length ? "enemy" : "hero";
  if (quick.length) {
    info(ctx, quick.length === c.enemies.length ? "They move first." : `${quick.map((e) => e.name).join(" and ")} moves first.`, { initiative: "enemy" });
    // First blood never ends the fight before the hero has had a turn.
    ctx.mercy = 1;
    enemyPhase(ctx, quick);
    ctx.mercy = 0;
    if (!s.combat) return;
  } else info(ctx, "You move first.", { initiative: "hero" });
  if (!beginHeroTurn(ctx, true) && s.combat) endHeroTurn(ctx);
}

// How far a foe is stretched or shrunk to meet the hero: hp follows what heroes deal, damage follows what they can take.
export function scaleFor(def, heroLevel) {
  const from = clamp(Math.round(num(def.level, 1)), 1, 10) - 1;
  const to = clamp(Math.round(heroLevel), 1, 10) - 1;
  const gap = to - from;
  const steps = (n) => (gap >= 0 ? Math.floor(gap / n) : -Math.ceil(-gap / n));
  return { life: BAL.heroDmg[to] / BAL.heroDmg[from], power: BAL.heroHp[to] / BAL.heroHp[from], edge: steps(2), hide: steps(4) };
}

function spawn(ctx, id, crowd) {
  const s = ctx.s;
  const c = s.combat;
  const def = db.enemies.get(id);
  const { life, power, edge, hide } = scaleFor(def, s.hero.level);
  const n = clamp(crowd, 1, BAL.crowdHp.length - 1);
  const [hpShare, dmgShare] = def.boss ? [BAL.bossHp, BAL.bossDmg] : [BAL.crowdHp[n], BAL.crowdDmg[n]];
  const hp = Math.max(1, Math.round(num(def.hp, 10) * life * hpShare));
  const same = c.enemies.filter((e) => e.id === id);
  if (same.length === 1 && same[0].name === def.name) same[0].name = def.name + " 1";
  const e = {
    key: id + "_" + ++c.made,
    id,
    name: same.length ? `${def.name} ${same.length + 1}` : def.name || id,
    level: clamp(num(def.level, 1) + 2 * edge, 1, 12),
    hp, maxHp: hp,
    ac: num(def.ac, 12) + hide,
    atk: num(def.atk, 4) + edge + BAL.aim,
    dc: num(def.dc, 12) + edge,
    power: Math.round(power * dmgShare * 100) / 100,
    boss: !!def.boss,
    conditions: [], intent: null, cooldowns: {}, acted: 0, steady: 0,
  };
  c.enemies.push(e);
  return e;
}

function settle(ctx) {
  const h = ctx.s.hero;
  h.conditions = [];
  delete h.steady;
  ctx.s.combat = null;
}

function checkWin(ctx) {
  if (!ctx.s.combat || living(ctx.s.combat).length) return false;
  winFight(ctx);
  return true;
}

function winFight(ctx) {
  const s = ctx.s;
  const c = s.combat;
  emit(ctx, "combat", { phase: "win", rounds: c.round });
  let xp = 0;
  let gold = 0;
  const loot = [];
  for (const e of c.enemies) {
    if (e.called) continue; // summoned help pays nothing, so it cannot be farmed
    const def = defOf(e);
    xp += num(def.xp);
    const [lo, hi] = [num(arr(def.gold)[0]), num(arr(def.gold)[1])];
    if (hi > 0) gold += lo + ctx.rng.int(Math.max(1, hi - lo + 1)) - 1;
    for (const l of arr(def.loot)) if (isObj(l) && ctx.rng.next() < num(l.chance)) loot.push(l.id);
  }
  settle(ctx);
  gainXp(ctx, xp);
  if (gold) changeGold(ctx, gold);
  for (const id of loot) giveItem(ctx, id, 1);
  leaveTo(ctx, c, c.win);
}

function leaveTo(ctx, c, id, ...fallbacks) {
  const s = ctx.s;
  if (c.stay) {
    const here = sceneOf(s.scene);
    if (here) return void emit(ctx, "scene", { id: here.id, title: here.title });
  }
  if (id && !sceneOf(id)) fail(ctx, "Unknown scene: " + id);
  const to = sceneOf(id) ? id : firstScene(...fallbacks);
  if (to) enterScene(ctx, to);
}

function loseFight(ctx) {
  const s = ctx.s;
  const c = s.combat;
  emit(ctx, "combat", { phase: "lose" });
  settle(ctx);
  s.hero.hp = Math.max(1, Math.floor(s.hero.maxHp * 0.3));
  c.stay = false;
  leaveTo(ctx, c, c.lose, "hub.infirmary");
}

function die(ctx) {
  const s = ctx.s;
  const h = s.hero;
  emit(ctx, "combat", { phase: "lose" });
  emit(ctx, "death", { hardcore: s.hardcore });
  settle(ctx);
  if (s.hardcore) {
    h.hp = 0;
    s.ending = "death";
    emit(ctx, "ending", { id: "death" });
    return;
  }
  // The brand drags him back: half whole, and the moon a little redder.
  h.hp = Math.max(1, Math.ceil(h.maxHp / 2));
  for (const id of Object.keys(h.uses)) {
    const a = db.abilities.get(id);
    if (!a || !isObj(a.uses) || a.uses.per !== "long") delete h.uses[id];
  }
  addThreat(ctx, 10);
  const to = firstScene("hub.wake_again", "hub.infirmary");
  if (to) enterScene(ctx, to);
}

// At 0 hp: death saves, all at once. Returns "up" when the hero is standing, "grace" after a natural 20, "over" when the fight has ended.
function checkDown(ctx) {
  const s = ctx.s;
  const h = s.hero;
  if (h.hp > 0) return "up";
  const p = passivesOf(h);
  if (p.relentless && !s.combat.relentless) {
    s.combat.relentless = true;
    h.hp = 1;
    info(ctx, "You should have fallen. You do not.", { who: "hero", relentless: true });
    return "up";
  }
  emit(ctx, "down", {});
  let good = 0;
  let bad = 0;
  while (good < 3 && bad < 3) {
    const { dice, kept } = d20(ctx, 0, p.lucky);
    const ok = kept >= 10;
    if (ok) good++;
    else bad += kept === 1 ? 2 : 1;
    emit(ctx, "roll", {
      who: "hero", label: "Death save", dice, kept, mod: 0, total: kept, target: 10, vs: "DC",
      ok, crit: kept === 20, fumble: kept === 1, adv: 0, good: Math.min(good, 3), bad: Math.min(bad, 3),
    });
    if (kept === 20) {
      h.hp = Math.max(1, Math.ceil(h.maxHp * 0.15));
      info(ctx, "Your eyes open. You are on your feet before you have decided to be.", { who: "hero" });
      emit(ctx, "heal", { who: "hero", amount: h.hp });
      return "grace";
    }
  }
  if (good >= 3) loseFight(ctx);
  else die(ctx);
  return "over";
}

// ---------------------------------------------------------------- the round

// Starts a hero turn. Returns false when the turn is lost or the fight is over.
function beginHeroTurn(ctx, first = false) {
  const s = ctx.s;
  const c = s.combat;
  const h = s.hero;
  if (!first) c.round++;
  emit(ctx, "turn", { round: c.round });
  const p = passivesOf(h);
  const mend = p.regen + num((cond(h, "regen") || {}).value);
  if (!first) {
    if (mend > 0 && h.hp < h.maxHp) healHero(ctx, mend);
    tickConds(ctx, h, true);
    if (burn(ctx, h)) {
      const st = checkDown(ctx);
      if (st === "over") return false;
    }
  }
  c.main = cond(h, "hasted") ? 2 : 1;
  c.quick = cond(h, "slowed") ? 0 : 1;
  if (cond(h, "stunned")) {
    c.main = 0;
    c.quick = 0;
    info(ctx, "You are stunned and lose the turn.", { who: "hero" });
    return false;
  }
  return true;
}

function endHeroTurn(ctx) {
  const s = ctx.s;
  for (let guard = 0; guard < 30 && s.combat; guard++) {
    endBody(ctx, s.hero, 2);
    enemyPhase(ctx, living(s.combat));
    if (!s.combat) return;
    if (beginHeroTurn(ctx)) return;
  }
}

// Banes tick as a turn ends. Whoever was stunned finds their feet for a while.
function endBody(ctx, body, steady) {
  if (num(body.steady) > 0) body.steady--;
  const was = cond(body, "stunned");
  tickConds(ctx, body, false);
  if (was && !cond(body, "stunned")) body.steady = steady;
}

// Damage over time at the start of a turn. True when anything burned.
function burn(ctx, body) {
  let any = false;
  for (const id of ["burning", "poisoned"]) {
    if (!cond(body, id) || (body.key && body.hp <= 0)) continue;
    const r = roll(COND[id].dot, ctx.rng);
    const bonus = Math.floor(num(body.level, 1) / 3);
    any = true;
    if (body.key) hurtEnemy(ctx, body, r.total + bonus, COND[id].type, { dice: r.dice, source: id });
    else hurtHero(ctx, r.total + bonus, COND[id].type, { dice: r.dice });
  }
  return any;
}

function enemyPhase(ctx, order) {
  const s = ctx.s;
  const c = s.combat;
  c.turn = "enemy";
  for (const e of order) {
    if (e.hp <= 0) continue;
    const boost = cond(e, "regen");
    if (boost) healEnemy(ctx, e, num(boost.value));
    tickConds(ctx, e, true);
    burn(ctx, e);
    if (e.hp <= 0) {
      if (checkWin(ctx)) return;
      continue;
    }
    if (cond(e, "stunned")) info(ctx, `${e.name} is stunned and loses the turn.`, { who: "enemy", key: e.key });
    else {
      const move = intended(e);
      perform(ctx, e, move);
      if (cond(e, "hasted") && move.type === "attack" && ctx.s.hero.hp > 0 && e.hp > 0) perform(ctx, e, move);
      e.acted++;
      for (const k of Object.keys(e.cooldowns)) if (--e.cooldowns[k] <= 0) delete e.cooldowns[k];
      if (num(move.cooldown) > 0) e.cooldowns[move.id] = num(move.cooldown);
    }
    endBody(ctx, e, e.boss ? 2 : 1);
    const st = checkDown(ctx);
    if (st === "over") return;
    if (checkWin(ctx)) return;
    if (e.hp > 0) chooseIntent(ctx, e);
    if (st === "grace") break; // they hesitate, and the hero gets one more chance
  }
  c.turn = "hero";
}

// ---------------------------------------------------------------- enemies choose and act

const BASIC = { id: "_basic", name: "Lunge", text: "It is coming straight at you.", type: "attack", dice: "1d6+2", dmgType: "blunt", hits: 1, apply: [] };
const movesOf = (e) => arr(defOf(e).moves).filter((m) => isObj(m) && typeof m.id === "string");
const intended = (e) => movesOf(e).find((m) => m.id === (e.intent && e.intent.moveId)) || BASIC;

function chooseIntent(ctx, e) {
  const c = ctx.s.combat;
  const hurt = e.hp * 2 <= e.maxHp;
  const fits = (m) => {
    if (num(e.cooldowns[m.id]) > 0) return false;
    if (m.when === "first" && e.acted > 0) return false;
    if (m.when === "bloodied" && !hurt) return false;
    if (m.type === "heal") return living(c).some((x) => x.hp < x.maxHp * 0.7);
    if (m.type === "summon") return db.enemies.has(m.summon) && living(c).length < MAX_LIVING && c.summons < MAX_SUMMONS;
    if (m.type === "buff") return arr(m.apply).some((a) => isObj(a) && !cond(e, a.cond));
    return true;
  };
  const moves = movesOf(e);
  let pool = moves.filter(fits);
  if (!pool.length) pool = moves.filter((m) => m.type === "attack" && m.when !== "bloodied");
  let move = pool[0] || BASIC;
  const total = pool.reduce((sum, m) => sum + Math.max(0, num(m.weight, 1)), 0);
  if (total > 0) {
    let pick = ctx.rng.next() * total;
    for (const m of pool) {
      pick -= Math.max(0, num(m.weight, 1));
      if (pick < 0) { move = m; break; }
    }
  }
  const est = move.dice && move.type !== "heal" ? Math.round(average(move.dice) * e.power * Math.max(1, num(move.hits, 1))) : 0;
  e.intent = { moveId: move.id, name: move.name || "Attack", text: move.text || "", type: move.type || "attack", damage: est, dmgType: move.dmgType || null };
}

function perform(ctx, e, m) {
  const s = ctx.s;
  const h = s.hero;
  const at = { who: "enemy", key: e.key };
  info(ctx, `${e.name}: ${m.name || "Attack"}.`, { ...at, move: m.id });
  if (m.type === "buff" || m.type === "heal") {
    const friends = m.all ? living(s.combat) : m.type === "heal" ? [mostHurt(s.combat)] : [e];
    for (const f of friends) {
      if (m.dice) healEnemy(ctx, f, roll(m.dice, ctx.rng).total * e.power);
      for (const a of arr(m.apply)) if (isObj(a) && a.to !== "target") addCond(ctx, f, a.cond, a.turns, a.value);
    }
    for (const a of arr(m.apply)) if (isObj(a) && a.to === "target") addCond(ctx, h, a.cond, a.turns, a.value);
    return;
  }
  if (m.type === "summon") {
    const c = s.combat;
    if (db.enemies.has(m.summon) && living(c).length < MAX_LIVING && c.summons < MAX_SUMMONS) {
      const x = spawn(ctx, m.summon, living(c).length + 1);
      x.called = true;
      c.summons++;
      chooseIntent(ctx, x);
      info(ctx, `${x.name} joins the fight.`, { who: "enemy", key: x.key, summoned: true });
    }
    return;
  }
  let landed = false;
  if (m.type === "save") {
    const saved = heroSave(ctx, m.save, e.dc);
    if (m.dice && (!saved || m.half)) {
      const b = blow(ctx, e, m.dice, false);
      hurtHero(ctx, saved ? b.amount / 2 : b.amount, m.dmgType, { dice: b.dice });
    } else if (saved) emit(ctx, "miss", { who: "hero", by: e.key, saved: true });
    landed = !saved;
  } else {
    for (let i = 0; i < Math.max(1, num(m.hits, 1)); i++) {
      if (enemyStrikes(ctx, e, m)) {
        landed = true;
        const b = blow(ctx, e, m.dice || "1d4", e.rolledCrit);
        hurtHero(ctx, b.amount, m.dmgType, { dice: b.dice, crit: !!e.rolledCrit });
        const thorns = passivesOf(h).thorns;
        if (thorns > 0 && e.hp > 0) hurtEnemy(ctx, e, thorns, "pierce", { source: "thorns" });
      } else emit(ctx, "miss", { who: "hero", by: e.key });
      delete e.rolledCrit;
      if (e.hp <= 0) break;
    }
    dropCond(ctx, e, "hidden");
  }
  for (const a of arr(m.apply)) {
    if (!isObj(a)) continue;
    if (a.to === "self") addCond(ctx, e, a.cond, a.turns, a.value);
    else if (landed && h.hp > 0) addCond(ctx, h, a.cond, a.turns, a.value);
  }
}

// Foes hit for something between the roll and the average, scaled to the hero: the intent on screen stays honest.
function blow(ctx, e, dice, crit) {
  const r = roll(dice, ctx.rng, crit ? 2 : 1);
  const p = parse(dice);
  const usual = crit ? p.avg * 2 - p.bonus : p.avg;
  return { dice: r.dice, amount: ((r.total + usual) / 2) * e.power * (cond(e, "weakened") ? 0.5 : 1) };
}

const mostHurt = (c) => living(c).reduce((a, b) => (b.hp / b.maxHp < a.hp / a.maxHp ? b : a));

export const heroAc = (h) => armorClass(h) - (cond(h, "slowed") ? 2 : 0);

function enemyStrikes(ctx, e, m) {
  const h = ctx.s.hero;
  const adv = net(cond(h, "marked") || cond(e, "hidden"), cond(h, "hidden") || cond(e, "frightened") || cond(e, "poisoned"));
  const { dice, kept } = d20(ctx, adv, false);
  const mod = e.atk + (cond(e, "blessed") ? ctx.rng.int(4) : 0);
  const target = heroAc(h);
  const crit = kept === 20;
  const ok = crit || (kept !== 1 && kept + mod >= target);
  emit(ctx, "roll", {
    who: "enemy", key: e.key, label: m.name || "Attack", dice, kept, mod, total: kept + mod, target, vs: "AC", ok, crit, fumble: kept === 1, adv,
  });
  if (crit) e.rolledCrit = true;
  return ok;
}

function heroSave(ctx, stat, dc) {
  const h = ctx.s.hero;
  const p = passivesOf(h);
  const k = STATS.includes(stat) ? stat : "con";
  const mod = modOf(h.stats[k]) + (arr(h.saves).includes(k) ? profAt(h.level) : 0) + p.saves + (cond(h, "blessed") ? ctx.rng.int(4) : 0);
  const { dice, kept } = d20(ctx, 0, p.lucky);
  const ok = kept === 20 || (kept !== 1 && kept + mod >= dc);
  emit(ctx, "roll", {
    who: "hero", label: STAT_NAMES[k] + " save", save: true, dice, kept, mod, total: kept + mod, target: dc, vs: "DC", ok, crit: kept === 20, fumble: kept === 1, adv: 0,
  });
  return ok;
}

// How well enemies resist the hero's saving throws: level, a little for size, a little for bosses.
function enemySaveMod(e, stat) {
  const def = defOf(e);
  const big = def.size === "huge" ? 2 : def.size === "large" ? 1 : def.size === "small" ? -1 : 0;
  const lean = stat === "str" || stat === "con" ? big : stat === "dex" ? -big : 0;
  return Math.floor(e.level / 2) + lean + (e.boss ? 1 : 0);
}

function enemySave(ctx, e, stat, dc, label) {
  const mod = enemySaveMod(e, stat) + (cond(e, "blessed") ? ctx.rng.int(4) : 0);
  const { dice, kept } = d20(ctx, 0, false);
  const ok = kept === 20 || (kept !== 1 && kept + mod >= dc);
  emit(ctx, "roll", {
    who: "enemy", key: e.key, label: `${STAT_NAMES[stat] || "Saving"} save`, by: label, save: true, dice, kept, mod, total: kept + mod, target: dc, vs: "DC", ok,
    crit: kept === 20, fumble: kept === 1, adv: 0,
  });
  return ok;
}

function healEnemy(ctx, e, amount) {
  const n = clamp(Math.floor(amount), 0, e.maxHp - e.hp);
  e.hp += n;
  emit(ctx, "heal", { who: "enemy", key: e.key, amount: n });
}

// Every wound an enemy takes comes through here. Returns the damage dealt.
export function hurtEnemy(ctx, e, amount, type, { crit = false, dice = [], source, combo } = {}) {
  if (e.hp <= 0) return 0;
  const def = defOf(e);
  let n = Math.max(0, Math.floor(amount));
  let why;
  if (arr(def.immune).includes(type)) { n = 0; why = "immune"; }
  else if (n > 0) {
    if (arr(def.vulnerable).includes(type)) { n = Math.floor(n * BAL.vulnerable); why = "vulnerable"; }
    if (arr(def.resist).includes(type) || cond(e, "warded")) { n = Math.max(1, Math.floor(n / 2)); why = "resisted"; }
  }
  n = soak(ctx, e, n, (w) => (why = w));
  const dealt = Math.min(n, e.hp);
  e.hp -= dealt;
  emit(ctx, "damage", { who: "enemy", key: e.key, dice, amount: n, type: type || "blunt", crit, ...(why ? { note: why } : {}), ...(source ? { source } : {}), ...(combo ? { combo } : {}) });
  if (e.hp <= 0) {
    e.conditions = [];
    e.intent = null;
    emit(ctx, "defeat", { key: e.key, name: e.name });
  }
  return dealt;
}

// ---------------------------------------------------------------- the hero acts

export function strikeOf(hero) {
  const w = derived(hero).weapon;
  return {
    id: "strike", name: "Strike", text: `A clean blow with your ${w.name.toLowerCase()}: ${w.dice} ${w.type}.`, kind: "attack", action: "main",
    uses: null, target: "enemy", roll: { type: "attack", stat: w.stat }, damage: { dice: w.dice, stat: true, type: w.type }, hits: 1,
    half: false, scale: [], heal: null, apply: [], tags: [], passive: null,
  };
}

const abilityFor = (hero, id) => (id === "strike" ? strikeOf(hero) : hero.abilities.includes(id) ? db.abilities.get(id) : undefined);

// Why an ability cannot be used right now, or "" when it can.
function whyNot(s, a, { free = false } = {}) {
  const c = s.combat;
  const h = s.hero;
  if (a.kind === "passive" || a.action === "none") return "Always on";
  if (!free) {
    if (usesLeft(h, a) === 0) return a.uses.per === "long" ? "Needs a long rest" : "Needs a rest";
    if (a.action === "quick" ? c.quick < 1 : c.main < 1) return a.action === "quick" ? "Quick action spent" : "Main action spent";
  }
  const onlyHeals = isObj(a.heal) && !a.damage && !arr(a.apply).length;
  if (onlyHeals && h.hp >= h.maxHp) return "At full health";
  return "";
}

const pickTarget = (c, key) => living(c).find((e) => e.key === key) || living(c)[0];

function attackAdvantage(s, e) {
  const h = s.hero;
  const p = passivesOf(h);
  return net(
    cond(h, "hidden") || cond(e, "marked") || (p.firstTurn && s.combat.round === 1),
    cond(h, "frightened") || cond(h, "poisoned") || cond(e, "hidden"),
  );
}

const enemyAc = (e) => e.ac - (cond(e, "slowed") ? 2 : 0);

function attackMod(hero, a, p, w) {
  const stat = a.roll && STATS.includes(a.roll.stat) ? a.roll.stat : w.stat;
  return modOf(hero.stats[stat]) + profAt(hero.level) + p.attack + (a.kind === "attack" ? w.bonus + p.arm.attack : 0);
}

// {cond, dice, consume} with the dice for this level, or null.
function comboOf(a, level) {
  const x = a.combo;
  if (!isObj(x) || !Object.hasOwn(COND, x.cond)) return null;
  return { cond: x.cond, dice: scaled(x, x.dice, level), consume: x.consume === true };
}

// Ability text with its ward or healing number as it stands at this level.
function textAt(a, level) {
  let text = String(a.text || "");
  for (const x of arr(a.apply)) {
    if (!isObj(x) || (x.cond !== "shielded" && x.cond !== "regen") || typeof x.value !== "number") continue;
    text = text.replace(new RegExp(`\\b${x.value}\\b${x.cond === "regen" ? "(?= HP)" : "(?! turn)"}`), String(grown(a.id, x.value, level)));
  }
  return text;
}

// The interpreter. Everything an ability can do happens here, whoever or whatever triggered it.
export function cast(ctx, a, key) {
  const s = ctx.s;
  const c = s.combat;
  const h = s.hero;
  const d = derived(h);
  const p = d.passives;
  const rolls = isObj(a.roll) ? a.roll : null;
  const dmg = isObj(a.damage) ? a.damage : null;
  const first = pickTarget(c, key);
  const hostile = a.target === "enemy" || a.target === "all";
  const stat = rolls && STATS.includes(rolls.stat) ? rolls.stat : d.weapon.stat;
  const dc = 8 + d.prof + modOf(h.stats[stat]);
  let drained = 0;
  let sneaked = false;

  const strikeOnce = (e, act, dice) => {
    const roller = isObj(act.roll) ? act.roll : null;
    let landed = true;
    let saved = false;
    let crit = false;
    let adv = 0;
    if (roller && roller.type === "attack") {
      adv = attackAdvantage(s, e);
      const r = d20(ctx, adv, p.lucky);
      const mod = attackMod(h, act, p, d.weapon) + (cond(h, "blessed") ? ctx.rng.int(4) : 0);
      const target = enemyAc(e);
      crit = r.kept >= (act.kind === "attack" ? Math.min(p.critRange, p.arm.critRange) : p.critRange) && (r.kept === 20 || r.kept + mod >= target);
      landed = crit || (r.kept !== 1 && r.kept + mod >= target);
      emit(ctx, "roll", {
        who: "hero", label: act.name, at: e.key, dice: r.dice, kept: r.kept, mod, total: r.kept + mod, target, vs: "AC", ok: landed, crit, fumble: r.kept === 1, adv,
      });
      if (!landed) emit(ctx, "miss", { who: "enemy", key: e.key });
    } else if (roller && roller.type === "save") {
      saved = enemySave(ctx, e, STATS.includes(roller.save) ? roller.save : "con", dc, act.name);
      landed = !saved;
      if (saved && !(act.half && dmg)) emit(ctx, "miss", { who: "enemy", key: e.key, saved: true });
    }
    const hurts = isObj(act.damage) && (landed || (saved && act.half));
    if (hurts) {
      const r = roll(dice, ctx.rng, crit ? 2 : 1);
      let total = r.total + p.damage;
      const extra = [...r.dice];
      const more = (expr) => {
        const x = roll(expr, ctx.rng, crit ? 2 : 1);
        total += x.total;
        extra.push(...x.dice);
      };
      const k = act.damage.stat === true ? (roller && STATS.includes(roller.stat) ? roller.stat : d.weapon.stat) : STATS.includes(act.damage.stat) ? act.damage.stat : null;
      if (k) total += modOf(h.stats[k]);
      if (act.kind === "attack") total += d.weapon.bonus + p.arm.damage;
      for (const x of p.damageDice) more(x);
      // Sneak attack: the first hit of an action made with advantage.
      const tricks = act.kind === "attack" ? [...p.sneak, ...p.arm.sneak] : p.sneak;
      const sneaky = tricks.length > 0 && !sneaked && adv > 0;
      if (sneaky) {
        sneaked = true;
        tricks.forEach(more);
      }
      // The follow-up: a condition that was already there when this lands is worth extra dice, and may be used up.
      const combo = landed && comboOf(act, h.level);
      const primed = combo && cond(e, combo.cond);
      if (primed) more(combo.dice);
      total = Math.max(1, total);
      if (saved) total /= 2;
      if (cond(h, "weakened")) total /= 2;
      drained += hurtEnemy(ctx, e, total, act.damage.type || "force", { crit, dice: extra, ...(sneaky ? { source: "sneak" } : {}), ...(primed ? { combo: combo.cond } : {}) });
      if (primed && combo.consume) dropCond(ctx, e, combo.cond);
    }
    if (landed && e.hp > 0) {
      for (const x of arr(act.apply)) if (isObj(x) && x.to !== "self") addCond(ctx, e, x.cond, x.turns, x.value);
    }
  };

  if (hostile && first) {
    const dice = dmg ? scaled(a, dmg.dice, h.level) : null;
    const hits = clamp(Math.round(num(a.hits, 1)), 1, 12) + (a.id === "strike" ? p.extraAttack : 0);
    if (a.target === "all") {
      for (let i = 0; i < hits; i++) for (const e of living(c)) strikeOnce(e, a, dice);
    } else {
      let e = first;
      for (let i = 0; i < hits; i++) {
        if (e.hp <= 0) e = living(c)[0];
        if (!e) break;
        strikeOnce(e, a, dice);
      }
    }
    if (dmg) dropCond(ctx, h, "hidden");
  }
  if (drained > 0 && p.lifesteal > 0) healHero(ctx, p.lifesteal < 1 ? Math.ceil(drained * p.lifesteal) : p.lifesteal);
  if (isObj(a.heal)) {
    const dice = dmg ? a.heal.dice : scaled(a, a.heal.dice, h.level);
    const amount = roll(dice, ctx.rng).total + (STATS.includes(a.heal.stat) ? modOf(h.stats[a.heal.stat]) : 0) + p.healBonus;
    healHero(ctx, Math.max(1, amount));
  }
  for (const x of arr(a.apply)) {
    if (!isObj(x) || (x.to !== "self" && hostile)) continue;
    const had = !!cond(h, "hasted");
    const ward = (x.cond === "shielded" || x.cond === "regen") && typeof x.value === "number";
    if (addCond(ctx, h, x.cond, x.turns, ward ? grown(a.id, x.value, h.level) : x.value) && x.cond === "hasted" && !had) c.main++;
  }
}

function canQuick(s) {
  const c = s.combat;
  const h = s.hero;
  if (c.quick < 1) return false;
  const low = h.hp <= h.maxHp * 0.6;
  if (h.abilities.some((id) => {
    const a = db.abilities.get(id);
    return a && a.action === "quick" && !whyNot(s, a) && !(isObj(a.heal) && !a.damage && !low);
  })) return true;
  // Potions keep the turn open only when they would do some good.
  return h.items.some(({ id }) => {
    const use = (db.items.get(id) || {}).use;
    if (!isObj(use)) return false;
    if (use.heal) return low && costOf(use) === "quick";
    if (use.cure) return arr(use.cure).some((x) => cond(h, x));
    return false;
  });
}

// Drinking is quick. Throwing or reading something takes whatever its ability takes.
function costOf(use) {
  const a = use.ability ? db.abilities.get(use.ability) : null;
  return a && a.action !== "quick" ? "main" : "quick";
}

function itemState(s, id) {
  const item = db.items.get(id);
  const use = item && isObj(item.use) ? item.use : null;
  if (!use) return null;
  const ability = use.ability ? db.abilities.get(use.ability) : null;
  if (use.ability && !ability) return null;
  const action = costOf(use);
  const h = s.hero;
  let why = "";
  if (action === "quick" ? s.combat.quick < 1 : s.combat.main < 1) why = action === "quick" ? "Quick action spent" : "Main action spent";
  else if (use.heal && h.hp >= h.maxHp && !arr(use.cure).some((x) => cond(h, x))) why = "At full health";
  else if (use.cure && !use.heal && !arr(use.cure).some((x) => cond(h, x))) why = "Nothing to cure";
  return { item, use, ability, action, why, target: ability ? ability.target : "self" };
}

export function act(state, action) {
  return run(state, (ctx) => {
    const s = ctx.s;
    if (isDead(s)) return void fail(ctx, "This story has ended.");
    if (!s.combat) return void fail(ctx, "There is no fight.");
    const a = isObj(action) ? action : {};
    const before = ctx.ev.length;
    s.turn++;
    if (!take(ctx, a)) {
      s.turn--;
      if (ctx.ev.length === before) fail(ctx, "That cannot be done.");
      return;
    }
    afterAction(ctx);
  });
}

// Settles the fight after the hero does something: win, or pass the turn when nothing useful is left.
export function afterAction(ctx, end = false) {
  const s = ctx.s;
  if (!s.combat || checkWin(ctx)) return;
  if (s.hero.hp <= 0 && checkDown(ctx) === "over") return;
  if (end || (s.combat.main < 1 && !canQuick(s))) endHeroTurn(ctx);
}

function take(ctx, x) {
  const s = ctx.s;
  const c = s.combat;
  const h = s.hero;
  switch (x.type) {
    case "ability": {
      const a = abilityFor(h, x.id);
      if (!a) return fail(ctx, "You do not know that ability."), false;
      const why = whyNot(s, a);
      if (why) return fail(ctx, why + "."), false;
      if (a.action === "quick") c.quick--;
      else c.main--;
      spendUse(h, a);
      info(ctx, `You use ${a.name}.`, { who: "hero", ability: a.id });
      cast(ctx, a, x.target);
      return true;
    }
    case "item": {
      if (!itemQty(h, x.id)) return fail(ctx, "You do not have that."), false;
      const it = itemState(s, x.id);
      if (!it) return fail(ctx, "That is no use in a fight."), false;
      if (it.why) return fail(ctx, it.why + "."), false;
      if (it.action === "quick") c.quick--;
      else c.main--;
      info(ctx, `You use ${it.item.name}.`, { who: "hero", item: x.id });
      giveItem(ctx, x.id, -1);
      if (it.use.heal) healHero(ctx, roll(it.use.heal, ctx.rng).total + passivesOf(h).healBonus);
      for (const k of arr(it.use.cure)) dropCond(ctx, h, k);
      if (it.ability) cast(ctx, it.ability, x.target);
      return true;
    }
    case "defend":
      if (c.main < 1) return fail(ctx, "Main action spent."), false;
      c.main--;
      info(ctx, "You set your feet and guard.", { who: "hero", defend: true });
      addCond(ctx, h, "warded", 1);
      return true;
    case "flee": {
      if (!c.flee && !c.stay) return fail(ctx, "There is nowhere to run."), false;
      if (c.main < 1) return fail(ctx, "Main action spent."), false;
      c.main--;
      const o = fleeOdds(s);
      if (!rollCheck(ctx, o)) {
        info(ctx, "They cut you off.", { who: "hero" });
        c.quick = 0;
        return true;
      }
      emit(ctx, "combat", { phase: "flee" });
      settle(ctx);
      leaveTo(ctx, c, c.flee);
      return true;
    }
    case "companion": {
      const v = companionState(s);
      if (!v) return fail(ctx, "You are alone."), false;
      if (v.why) return fail(ctx, v.why + "."), false;
      c.companionUsed = true;
      assist(ctx, v.def, x.target);
      return true;
    }
    case "end":
      c.main = 0;
      c.quick = 0;
      return true;
    default:
      return false;
  }
}

export function fleeOdds(s) {
  const top = Math.max(...living(s.combat).map((e) => e.level));
  const d = derived(s.hero);
  const skill = ["athletics", "acrobatics", "stealth"].reduce((a, b) => (d.skills[b] > d.skills[a] ? b : a));
  return checkOdds(s, { skill, dc: 9 + Math.ceil(top / 2) }, { boosted: !!cond(s.hero, "hidden") });
}

function assist(ctx, def, key) {
  const s = ctx.s;
  const h = s.hero;
  const a = isObj(def.assist) ? def.assist : {};
  const at = { who: "companion", id: def.id };
  info(ctx, `${def.name}: ${a.name || "Assist"}.`, at);
  const e = pickTarget(s.combat, key);
  // Friends keep pace: about a tenth more for each level the hero has gained.
  const grow = 1 + 0.12 * (h.level - 1);
  const dmg = typeof a.damage === "string" ? { dice: a.damage } : isObj(a.damage) ? a.damage : null;
  const heal = typeof a.heal === "string" ? a.heal : isObj(a.heal) ? a.heal.dice : null;
  if (dmg && e) {
    const r = roll(dmg.dice, ctx.rng);
    hurtEnemy(ctx, e, r.total * grow, dmg.type || a.dmgType || "force", { dice: r.dice, source: "companion" });
  }
  if (heal) healHero(ctx, roll(heal, ctx.rng).total * grow);
  for (const x of arr(a.apply)) {
    if (!isObj(x)) continue;
    if (x.to === "self") addCond(ctx, h, x.cond, x.turns, x.value);
    else if (e && e.hp > 0) addCond(ctx, e, x.cond, x.turns, x.value);
  }
}

function companionState(s) {
  const def = s.active && s.companions.includes(s.active) ? db.companions.get(s.active) : null;
  if (!def) return null;
  return { def, why: s.combat.companionUsed ? "Already helped this fight" : "" };
}

// ---------------------------------------------------------------- what the player sees

// `target` is the enemy the player has selected, if any: it decides whether a combo shows as primed.
export function combatView(state, target) {
  const s = state;
  const c = s.combat;
  if (!c) return null;
  const h = s.hero;
  const d = derived(h);
  const p = d.passives;
  const strike = strikeOf(h);
  const strikeMod = attackMod(h, strike, p, d.weapon);
  const odds = (e, a) => {
    if (!isObj(a.roll)) return 100;
    if (a.roll.type === "attack") {
      return Math.round(chanceOf(attackMod(h, a, p, d.weapon), enemyAc(e), attackAdvantage(s, e), p.lucky, !!cond(h, "blessed")) * 100);
    }
    const dc = 8 + d.prof + modOf(h.stats[STATS.includes(a.roll.stat) ? a.roll.stat : d.weapon.stat]);
    return Math.round((1 - chanceOf(enemySaveMod(e, a.roll.save), dc, 0, false, !!cond(e, "blessed"))) * 100);
  };
  const row = (a) => {
    const left = usesLeft(h, a);
    const why = whyNot(s, a);
    const out = {
      id: a.id, name: a.name, text: textAt(a, h.level), kind: a.kind, action: a.action, target: a.target,
      left, max: left === null ? null : num(a.uses.n, 1), ready: !why, why,
    };
    if (a.target === "enemy" || a.target === "all") {
      out.odds = {};
      for (const e of living(c)) out.odds[e.key] = odds(e, a);
      const combo = comboOf(a, h.level);
      if (combo) {
        const up = living(c);
        const on = up.filter((e) => cond(e, combo.cond)).map((e) => e.key);
        const aim = up.some((e) => e.key === target) ? target : up.length === 1 ? up[0].key : null;
        out.combo = { ...combo, on, primed: a.target === "all" ? on.length > 0 : on.includes(aim) };
      }
    }
    return out;
  };
  const known = h.abilities.map((id) => db.abilities.get(id)).filter((a) => a && a.kind !== "passive" && a.action !== "none");
  const comp = companionState(s);
  const canFlee = !!(c.flee || c.stay) && c.main > 0;
  return {
    round: c.round, turn: c.turn, main: c.main, quick: c.quick,
    hero: { ...h, ...d, ac: heroAc(h), attack: strikeMod, maxHp: h.maxHp },
    enemies: c.enemies.map((e) => {
      const def = defOf(e);
      return {
        ...e, text: def.text, size: def.size || "medium", art: def.art, tint: def.tint, resist: arr(def.resist), vulnerable: arr(def.vulnerable),
        immune: arr(def.immune), alive: e.hp > 0, bloodied: e.hp > 0 && e.hp * 2 <= e.maxHp, ac: enemyAc(e), hitChance: e.hp > 0 ? odds(e, strike) : 0,
      };
    }),
    actions: [strike, ...known].map(row),
    items: h.items.map(({ id, qty }) => {
      const it = itemState(s, id);
      return it && { id, qty, name: it.item.name, text: it.item.text, kind: it.item.kind, action: it.action, target: it.target, ready: !it.why, why: it.why };
    }).filter(Boolean),
    canFlee, fleeChance: c.flee || c.stay ? fleeOdds(s).chance : 0,
    companion: comp && {
      id: comp.def.id, name: comp.def.name, assist: comp.def.assist, used: c.companionUsed, ready: !comp.why, why: comp.why,
      target: isObj(comp.def.assist) && (comp.def.assist.damage || arr(comp.def.assist.apply).some((x) => isObj(x) && x.to !== "self")) ? "enemy" : "self",
    },
  };
}

