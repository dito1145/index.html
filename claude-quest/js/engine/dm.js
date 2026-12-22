// The door the live DM comes through. Everything here arrives from outside, so nothing here is trusted:
// input is flattened to plain JSON, checked by type, clamped, and unknown ids are dropped.
import { arr, clamp, isObj, num, own, plain, safeId, cleanText } from "./util.js";
import { db, STATS, SKILL_STAT, DAMAGE_TYPES, APPROACHES } from "./data.js";
import { parse, roll } from "../dice.js";
import { run, fail, info, checkOdds, rollCheck, hurtHero, addThreat, gainXp, restHero, net } from "./core.js";
import { itemQty, usesLeft, derived, slotOf, cond } from "./hero.js";
import {
  approachCost, spendUse, selfCare, giveItem, changeGold, changeApproval, setQuest, addNote, enterScene, travelTargets, isDead,
} from "./story.js";
import { startCombat, afterAction, hurtEnemy, cast } from "./combat.js";

const oneOf = (list, v) => (typeof v === "string" && list.includes(v) ? v : null);
const SKILL_IDS = Object.keys(SKILL_STAT);

// Trims dice until their average fits under a ceiling for the hero's level. Returns null for nonsense.
function fitDice(expr, ceiling) {
  const p = parse(expr);
  if (typeof expr !== "string" || !p.ok || p.avg <= 0) return null;
  if (p.avg <= ceiling) return p.expr;
  const n = Math.floor(ceiling / 3.5);
  return n >= 1 ? n + "d6" : "1d4";
}
export const improvCeiling = (level) => 5 + 2.4 * level;
const failCeiling = (level) => 3 + 1.2 * level;

// improvise(state, ruling) -> {state, events, outcome:"none|success|fail|blocked"}
export function improvise(state, ruling) {
  let outcome = "blocked";
  const out = run(state, (ctx) => {
    outcome = attempt(ctx, readRuling(ctx.s, plain(ruling)));
  });
  if (out.events.some((e) => e.t === "error" && String(e.text).startsWith("Engine fault"))) outcome = "blocked";
  return { ...out, outcome };
}

function readRuling(s, r) {
  const level = s.hero.level;
  const spend = isObj(r.spend) ? r.spend : {};
  const onFail = isObj(r.onFail) ? r.onFail : {};
  return {
    skill: oneOf(SKILL_IDS, r.skill),
    stat: oneOf(STATS, r.stat),
    dc: clamp(Math.round(num(r.dc, 12)), 5, 25),
    adv: Math.sign(num(r.adv)),
    approach: oneOf(APPROACHES, r.approach),
    damage: fitDice(r.damage, improvCeiling(level)),
    dmgType: oneOf(DAMAGE_TYPES, r.dmgType) || "blunt",
    target: typeof r.target === "string" ? r.target : null,
    failDamage: fitDice(onFail.damage, failCeiling(level)),
    failType: oneOf(DAMAGE_TYPES, onFail.dmgType) || oneOf(DAMAGE_TYPES, r.dmgType) || "blunt",
    ability: typeof spend.ability === "string" ? spend.ability : null,
    item: typeof spend.item === "string" ? spend.item : null,
    // Enough to be a fight, never a boss, never far out of reach.
    fight: arr(r.fight).filter((id) => {
      const e = typeof id === "string" && db.enemies.get(id);
      return e && !e.boss && num(e.level, 1) <= level + 2;
    }).slice(0, 4),
    rest: oneOf(["short", "long"], r.rest),
  };
}

function attempt(ctx, r) {
  const s = ctx.s;
  const h = s.hero;
  if (s.ending) return fail(ctx, "This story has ended."), "blocked";
  const c = s.combat;
  if (c && c.main < 1) return fail(ctx, "Main action spent."), "blocked";

  // What the attempt uses up has to exist first.
  const ability = r.ability && r.ability !== "strike" ? (h.abilities.includes(r.ability) ? db.abilities.get(r.ability) : null) : undefined;
  if (ability === null || (ability && (ability.kind === "passive" || ability.action === "none"))) return info(ctx, "You do not know how to do that."), "blocked";
  if (ability && usesLeft(h, ability) === 0) return info(ctx, `${ability.name} is spent until you rest.`), "blocked";
  const item = r.item ? db.items.get(r.item) : undefined;
  if (r.item && (!item || !itemQty(h, r.item))) return info(ctx, "You do not have that to hand."), "blocked";

  s.turn++;
  if (c) c.main--;
  if (ability) {
    spendUse(h, ability);
    info(ctx, `You lean on ${ability.name}.`, { ability: ability.id });
  }
  // Keys and worn gear are used, not used up.
  if (item && item.kind !== "key" && !slotOf(item)) giveItem(ctx, item.id, -1);

  let outcome = "none";
  if (!(r.skill || r.stat || (c && r.damage))) {
    // No roll asked for: the ability or item simply does what it does.
    const casts = ability || (item && isObj(item.use) && item.use.ability ? db.abilities.get(item.use.ability) : null);
    if (casts && c) cast(ctx, casts, r.target);
    else if (casts) selfCare(ctx, casts, null);
    if (item && isObj(item.use)) selfCare(ctx, null, item.use);
  } else {
    approachCost(ctx, r.approach);
    const check = r.skill ? { skill: r.skill, dc: r.dc } : { stat: r.stat || derived(h).weapon.stat, dc: r.dc };
    const helped = !!ability || !!item;
    const adv = net(helped || r.adv > 0, r.adv < 0);
    const ok = rollCheck(ctx, checkOdds(s, check, { approach: r.approach, boosted: adv > 0, adv }));
    outcome = ok ? "success" : "fail";
  }

  if (c) {
    const e = c.enemies.find((x) => x.hp > 0 && x.key === r.target) || c.enemies.find((x) => x.hp > 0 && x.id === r.target) || c.enemies.find((x) => x.hp > 0);
    if (outcome === "success" && r.damage && e) {
      const d = roll(r.damage, ctx.rng);
      hurtEnemy(ctx, e, d.total * (cond(h, "weakened") ? 0.5 : 1), r.dmgType, { dice: d.dice });
    }
    if (outcome === "fail" && r.failDamage) {
      const d = roll(r.failDamage, ctx.rng);
      hurtHero(ctx, d.total, r.failType, { dice: d.dice });
    }
    afterAction(ctx);
    return outcome;
  }

  if (outcome === "fail" && r.failDamage) {
    const d = roll(r.failDamage, ctx.rng);
    hurtHero(ctx, d.total, r.failType, { dice: d.dice, floor: 1 });
  }
  if (r.fight.length) {
    // A good start means the hero moves first; a bad one means they do. The scene is still there afterwards.
    startCombat(ctx, {
      enemies: r.fight, win: s.scene, lose: "hub.infirmary", flee: s.scene, stay: true,
      opening: outcome === "success" ? "hero" : outcome === "fail" ? "enemy" : null,
    });
  } else if (r.rest && outcome !== "fail") restHero(ctx, r.rest);
  return outcome;
}

// ---------------------------------------------------------------- lasting changes

const SCENE_XP = 120; // the most the DM can hand out in any one scene, so talk is not a gold mine
const SCENE_GOLD = 120;
const GIFT_PRICE = 80;
const SIDE_MAX = 12;
const whole = (v, lo, hi) => (typeof v === "number" && Number.isFinite(v) ? clamp(Math.round(v), lo, hi) : 0);

export function applyDelta(state, delta) {
  const d = plain(delta);
  return run(state, (ctx) => {
    const s = ctx.s;
    if (isDead(s) || s.ending) return;
    const tab = isObj(own(s.ai, s.scene)) ? s.ai[s.scene] : { xp: 0, gold: 0 };

    const xp = Math.min(whole(d.xp, 0, 60), Math.max(0, SCENE_XP - num(tab.xp)));
    if (xp) gainXp(ctx, xp);
    let gold = whole(d.gold, -200, 60);
    if (gold > 0) gold = Math.min(gold, Math.max(0, SCENE_GOLD - num(tab.gold)));
    if (gold) changeGold(ctx, gold);
    if (xp || gold > 0) s.ai[s.scene] = { xp: num(tab.xp) + xp, gold: num(tab.gold) + Math.max(0, gold) };

    for (const x of arr(d.items).slice(0, 4)) {
      if (!isObj(x) || typeof x.id !== "string") continue;
      const item = db.items.get(x.id);
      const qty = whole(x.qty === undefined ? 1 : x.qty, -5, 2);
      if (!item || !qty || item.kind === "key") continue;
      // Gifts are modest: priced goods only, nothing the shop would call a prize.
      if (qty > 0 && !(num(item.price) > 0 && item.price <= GIFT_PRICE)) continue;
      if (qty < 0 && !(num(item.price) > 0)) continue;
      giveItem(ctx, x.id, qty);
    }

    const seen = new Set();
    for (const x of arr(d.approval).slice(0, 6)) {
      if (!isObj(x) || typeof x.npc !== "string" || seen.has(x.npc)) continue;
      if (!db.npcs.has(x.npc) && !db.companions.has(x.npc)) continue;
      seen.add(x.npc);
      const n = whole(x.delta, -10, 10);
      if (n) changeApproval(ctx, x.npc, n);
    }

    for (const n of arr(d.notes).slice(0, 3)) addNote(ctx, cleanText(n, 200));

    for (const q of arr(d.quests).slice(0, 3)) {
      if (!isObj(q) || !safeId(q.id) || db.storyQuests.has(q.id)) continue;
      const old = own(s.quests, q.id);
      if (old && !old.side) continue;
      if (!["active", "completed", "failed"].includes(q.status)) continue;
      if (!old && Object.values(s.quests).filter((x) => x && x.side).length >= SIDE_MAX) continue;
      const title = cleanText(q.title, 60);
      if (!old && !title) continue;
      setQuest(ctx, [q.id, q.status, title, cleanText(q.note, 200)], true);
    }

    const threat = whole(d.threat, 0, 3);
    if (threat) addThreat(ctx, threat);

    if (typeof d.goto === "string" && !s.combat && travelTargets(s).some((t) => t.id === d.goto)) enterScene(ctx, d.goto);
  });
}

