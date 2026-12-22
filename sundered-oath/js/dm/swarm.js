// The live Dungeon Master: four specialists and one referee, never one big prompt.
//
//   1. Rules Arbiter  (fast)   what does this attempt need?       skipped when the answer is already known
//   2. the engine              rolls every die, changes the state
//   3. World agent    (fast)   what lasts from this?              skipped when nothing can
//      Plot Director  (story)  a private hint for the narrator    every third turn, or after something big
//   4. Narrator       (story)  prose, then choices that carry their own rulings
//
//   playFreeText({ state, text, ruling, transport, engine, onPhase, onText, signal })
//     -> { state, events, narrative, choices, via, outcome, calls }
//   ruling   the one that came with a tapped AI choice, if any
//   onPhase  ("reading" | "dice" | "world" | "narrate" | "done", { events, outcome })
//            "dice" arrives with the rolls, so the page can show them while the prose is written
//   onText   the whole prose so far; the choices never show up in it
//   via      "dm", or "scripted" when the text meant a written choice (the words are then in the
//            events and narrative is ""), or "offline" when the answer needed no DM at all
//
// The state passed in is never changed. A failed turn throws a DMError and nothing has happened.

import { DMError, toDMError, isCancel, parseLoose } from "./transport.js";
import {
  SKILL_IDS, STATS, APPROACHES, DAMAGE_TYPES, GRANTABLE, PEOPLE, RULING_SCHEMA, DELTA_SCHEMA, PLOT_SCHEMA,
  cleanText, safe, digest, peopleHere, describeEvents, splitNarration,
  arbiterPrompt, worldPrompt, plotPrompt, narratorPrompt, combatEndPrompt,
} from "./prompts.js";
import { matchIntent, perform, plainAnswer, offlineFreeText, remember, similarity, tappedRuling } from "./fallback.js";

export { DMError };

const SURE = 0.8;             // a match this good needs no arbiter
const SURE_CHOICE = 0.78;     // typed text this close to a written choice means that choice
const PLOT_EVERY = 3;
const PLOT_GRACE_MS = 2500;   // how long the narrator waits for a fresh whisper before using the last one
const HELPER_LIMIT_MS = 30000;
const NARRATIVE_MAX = 1400;
const LABEL_MAX = 60;

const isObject = (v) => Boolean(v) && typeof v === "object" && !Array.isArray(v);
const oneOf = (list, v) => (typeof v === "string" && list.includes(v.toLowerCase()) ? v.toLowerCase() : null);
const whole = (v, low, high, fallback = 0) => {
  const n = Math.round(Number(v));
  return v !== null && v !== "" && Number.isFinite(n) ? Math.min(high, Math.max(low, n)) : fallback;
};
const list = (v) => (Array.isArray(v) ? v : []);
const quietly = (fn, ...args) => { try { fn?.(...args); } catch { /* the page's problem, not the turn's */ } };
const pause = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });

// ---------------------------------------------------------------- what models hand back

const dice = (v) => {
  const match = typeof v === "string" && v.replace(/\s/g, "").match(/^(\d{1,2})d(4|6|8|10|12)([+-]\d{1,2})?$/i);
  return match && Number(match[1]) >= 1 && Number(match[1]) <= 8 ? match[0].toLowerCase() : null;
};

// Turns whatever came back into a ruling the engine understands. The engine clamps again.
export function cleanRuling(raw, d) {
  const r = isObject(raw) ? (isObject(raw.ruling) ? raw.ruling : raw) : {};
  const skill = oneOf(SKILL_IDS, r.skill);
  const stat = skill ? null : oneOf(STATS, r.stat);
  const abilityId = r.ability ?? r.spend?.ability;
  const itemId = r.item ?? r.spend?.item;
  const ability = d.abilities.find((a) => a.id === abilityId && !a.passive && a.left > 0);
  const item = d.items.find((i) => i.id === itemId && i.kind !== "key");
  const fighting = d.foes.length > 0;
  const wanted = String(r.target ?? "").toLowerCase();
  const foe = d.foes.find((e) => e.key === r.target) ?? (wanted ? d.foes.find((e) => e.name.toLowerCase() === wanted) : null);
  const harm = dice(r.failDamage ?? r.onFail?.damage);
  return {
    skill, stat,
    dc: whole(r.dc, 5, 25, 12),
    adv: whole(r.adv, -1, 1),
    approach: oneOf(APPROACHES, r.approach),
    damage: fighting ? dice(r.damage) : null,
    dmgType: oneOf(DAMAGE_TYPES, r.dmgType),
    target: foe?.key ?? null,
    onFail: harm && (skill || stat) ? { damage: harm } : null,
    spend: ability ? { ability: ability.id } : item ? { item: item.id } : null,
    fight: fighting ? null : list(r.fight).filter((id) => d.fightable.includes(id)).slice(0, 3),
    rest: fighting ? null : oneOf(["short", "long"], r.rest),
  };
}

// Lasting changes, held to what this turn could have earned.
export function cleanDelta(raw, d, { typed = "", outcome = "none" } = {}) {
  const w = isObject(raw) ? raw : {};
  const won = outcome === "success";
  const lost = outcome === "fail";
  const near = new Set(peopleHere(d, typed));
  const slug = (v) => safe(v, 60).toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 40);
  return {
    xp: lost ? 0 : whole(w.xp, 0, won ? 60 : 15),
    gold: whole(w.gold, -200, lost ? 0 : won ? 60 : 15),
    items: list(w.items).filter(isObject).map((i) => ({ id: i.id, qty: whole(i.qty, -5, 2, 1) }))
      .filter((i) => (i.qty > 0 ? !lost && GRANTABLE.includes(i.id) : i.qty < 0 && d.items.some((x) => x.id === i.id && x.kind !== "key")))
      .slice(0, 2),
    approval: list(w.approval).filter((a) => isObject(a) && near.has(a.npc))
      .map((a) => ({ npc: a.npc, delta: whole(a.delta, -10, 10) })).filter((a) => a.delta).slice(0, 4),
    notes: list(w.notes).map((n) => cleanText(n, 160)).filter(Boolean).slice(0, 1),
    quests: list(w.quests).filter(isObject).map((q) => ({
      id: slug(q.id) || slug(q.title),
      title: cleanText(q.title, 60),
      status: oneOf(["active", "completed", "failed"], q.status) ?? "active",
      note: cleanText(q.note, 200),
    })).filter((q) => q.id && q.title).slice(0, 1),
    threat: 0,
    goto: !lost && d.travel.some((t) => t.id === w.goto) ? w.goto : null,
  };
}

// Failures the narrator would only run into again.
const hopeless = (err) => err instanceof DMError && (err.hide || err.code === "bad_key" || err.code === "no_credit");

const cleanPlot = (raw) => (isObject(raw) ? { whisper: cleanText(raw.whisper, 300), threat: whole(raw.threat, 0, 3) } : null);

// The narrator's choices: [{ label, ruling }], two to four, never a copy of a written one.
export function cleanChoices(tail, d, turn = 0) {
  const parsed = parseLoose(tail ?? "");
  const rows = Array.isArray(parsed) ? parsed : list(parsed?.choices ?? parsed?.options);
  const choices = [];
  const taken = (label) => d.choices.some((c) => similarity(label, c.label) >= 0.85)
    || choices.some((c) => similarity(label, c.label) >= 0.85);
  for (const row of rows) {
    const label = cleanText(typeof row === "string" ? row : row?.label ?? row?.text, LABEL_MAX).replace(/^["']|["']$|\.$/g, "");
    if (label.length < 3 || taken(label) || choices.length >= 4) continue;
    choices.push({ label, ruling: cleanRuling(typeof row === "string" ? {} : row, d) });
  }
  const spare = spareChoices(d);
  for (let i = 0; choices.length < 2 && i < spare.length; i++) {
    const next = spare[(turn + i) % spare.length];
    if (!taken(next.label)) choices.push({ label: next.label, ruling: cleanRuling(next.ruling, d) });
  }
  return choices;
}

function spareChoices(d) {
  const speaker = PEOPLE.find((p) => p.id === d.speaker)?.name;
  return [
    ...(speaker ? [{ label: `Ask ${speaker} what they make of it`, ruling: { skill: "insight", dc: 11, approach: "honest" } }] : []),
    { label: "Look closer", ruling: { skill: "investigation", dc: 12, approach: "skill" } },
    { label: "Stand still and listen", ruling: { skill: "perception", dc: 11, approach: "skill" } },
    { label: "Take a moment to think", ruling: {} },
  ];
}

// ---------------------------------------------------------------- a turn

// Deeds that leave nothing for the World agent to write down.
const LEAVES_NOTHING = new Set(["look", "wait", "rest", "brand", "remember", "where", "who", "item"]);
const ONLY_IF_WON = new Set(["listen", "search", "read", "climb", "pray", "sing", "cast"]);

function worldHasWork(intent, outcome, d) {
  if (outcome === "blocked" || d.foes.length || LEAVES_NOTHING.has(intent)) return false;
  return !(ONLY_IF_WON.has(intent) && outcome === "fail");
}

// Big moments the Plot Director should hear about, whether they were typed or tapped.
const landmark = (state) => [String(state.scene).split(".")[0], ...Object.values(state.shards ?? {}).map((s) => s ?? "-")].join("|");

function plotIsDue(memory, before, after, events) {
  if (before.combat || after.combat || after.ending) return false;
  const since = memory.since ?? PLOT_EVERY; // turns since the last whisper; the first turn gets one
  return since + 1 > PLOT_EVERY || memory.mark !== landmark(after)
    || after.threat - (memory.threat ?? 0) >= 4 // a long rest, or a journey
    || events.some((e) => e.t === "rest" || e.t === "shard");
}

export async function playFreeText({
  state, text, ruling, transport, engine, onPhase, onText, signal,
  plotGraceMs = PLOT_GRACE_MS, helperLimitMs = HELPER_LIMIT_MS,
}) {
  const typed = safe(text, 400) || "look around";
  if (!transport || state.ending) return { calls: [], ...offlineFreeText({ state, text: typed, ruling, engine }) };
  const stopIfCancelled = () => { if (signal?.aborted) throw new DMError("cancelled"); };
  stopIfCancelled();

  const calls = [];
  const ask = async (stage, request, abort = signal) => {
    calls.push(stage);
    try { return await transport.ask({ ...request, signal: abort }); } catch (err) { throw toDMError(err, abort); }
  };

  // 1. What does this attempt need?
  quietly(onPhase, "reading", {});
  const d = digest(state, engine);
  const tapped = ruling ?? tappedRuling(state, typed);
  let match = matchIntent(typed, d);
  if (tapped) match = { intent: match.intent, confidence: 1, ruling: cleanRuling(tapped, d) };
  if (match.choice && match.confidence >= SURE_CHOICE) {
    const done = perform(state, match, engine);
    quietly(onPhase, "done", { events: done.events, outcome: done.outcome });
    return { state: done.state, events: done.events, narrative: "", choices: [], via: "scripted", outcome: done.outcome, calls };
  }
  if (match.question && ["pack", "health", "options"].includes(match.intent)) {
    const plain = plainAnswer(match, d, typed);
    if (plain) return { ...plain, calls };
  }
  const known = (match.question && match.intent !== "options") || (!match.choice && match.confidence >= SURE);
  if (!known) {
    const raw = await ask("arbiter", { prompt: arbiterPrompt(d, typed), tier: "fast", json: true, schema: RULING_SCHEMA });
    if (!isObject(raw)) throw new DMError("invalid_json");
    match = { intent: "ruled", ruling: cleanRuling(raw, d) };
  }
  stopIfCancelled();

  // 2. The engine rolls.
  const rolled = perform(state, match, engine);
  const { outcome } = rolled;
  let next = rolled.state;
  let events = [...rolled.events];
  quietly(onPhase, "dice", { events: rolled.events, outcome });

  // 3. What lasts, and where the story is leaning. Neither may fail the turn.
  const memory = { ...state.flags?.dm };
  let whisper = safe(state.flags?.whisper, 300);
  const helpers = new AbortController();
  const relay = () => helpers.abort();
  signal?.addEventListener("abort", relay, { once: true });
  const limit = setTimeout(relay, helperLimitMs);
  try {
    const results = describeEvents(events, state, next) || "nothing to roll for";
    const settled = digest(next, engine);
    const world = worldHasWork(match.intent, outcome, d)
      ? ask("world", { prompt: worldPrompt(settled, typed, outcome, results), tier: "fast", json: true, schema: DELTA_SCHEMA }, helpers.signal)
      : null;
    let plot = null; // { whisper, threat } once it has answered
    const due = outcome !== "blocked" && plotIsDue(memory, state, next, events);
    const plotting = due
      ? ask("plot", { prompt: plotPrompt(settled, typed, outcome, results), tier: "story", json: true, schema: PLOT_SCHEMA }, helpers.signal)
        .then((raw) => { plot = cleanPlot(raw); })
      : null;
    if (world || plotting) quietly(onPhase, "world", {});

    // The narrator needs the World agent's answer. It would like the Plot Director's, but not enough
    // to keep the player waiting: a slow whisper is saved for the next turn.
    const both = Promise.allSettled([world, plotting]);
    const [bookkeeping] = await Promise.allSettled([world]);
    if (plotting && !plot) {
      let timer;
      await Promise.race([both, new Promise((resolve) => { timer = setTimeout(resolve, plotGraceMs); })]);
      clearTimeout(timer);
    }
    stopIfCancelled();
    if (bookkeeping.status === "rejected" && hopeless(bookkeeping.reason)) throw bookkeeping.reason;

    const absorb = (delta) => {
      const changed = engine.applyDelta(next, delta);
      next = changed.state;
      events = [...events, ...changed.events];
    };
    const delta = world && bookkeeping.status === "fulfilled" ? cleanDelta(bookkeeping.value, settled, { typed, outcome }) : null;
    let heard = false;
    const hearPlot = () => {
      if (!plot || heard) return 0;
      heard = true;
      whisper = plot.whisper || whisper;
      return plot.threat;
    };
    const threat = hearPlot();
    if (delta || threat) absorb({ ...delta, threat });

    // 4. The telling.
    quietly(onPhase, "narrate", {});
    const stage = digest(next, engine);
    let shown = "";
    const raw = await ask("narrator", {
      prompt: narratorPrompt(stage, typed, outcome, describeEvents(events, state, next) || "nothing to roll for", whisper),
      tier: "story",
      onText: onText && ((soFar) => {
        if (signal?.aborted) return;
        const { prose } = splitNarration(soFar, { streaming: true, max: NARRATIVE_MAX });
        if (prose && prose !== shown) quietly(onText, shown = prose);
      }),
    });
    const { narrative, tail } = readNarration(raw);
    if (!narrative) throw new DMError("empty_completion");
    if (narrative !== shown) quietly(onText, narrative);

    // The Plot Director has had the narrator's whole reply to finish in. A moment more, then leave it.
    if (plotting && !heard) {
      await Promise.race([both, pause(Math.min(plotGraceMs, 1000))]);
      const late = hearPlot();
      if (late) absorb({ threat: late });
    }
    stopIfCancelled();

    const over = next.combat || next.ending || events.some((e) => e.t === "death" || e.t === "down");
    const choices = over ? [] : cleanChoices(tail, stage, next.turn);
    // Asked is asked: a whisper that failed waits for its next turn like any other.
    if (due) Object.assign(memory, { since: 1, mark: landmark(next), threat: next.threat });
    else memory.since = (memory.since ?? PLOT_EVERY) + 1;
    const saved = remember(next, { text: typed, narrative, choices, flags: { whisper, dm: memory } });
    quietly(onPhase, "done", { events, outcome });
    return { state: saved, events, narrative, choices, via: "dm", outcome, calls };
  } catch (err) {
    throw toDMError(err, signal);
  } finally {
    clearTimeout(limit);
    helpers.abort(); // whatever is still out there is no longer wanted
    signal?.removeEventListener("abort", relay);
  }
}

function readNarration(raw) {
  const text = typeof raw === "string" ? raw : "";
  const { prose, tail } = splitNarration(text, { max: NARRATIVE_MAX });
  if (prose) return { narrative: prose, tail };
  // Now and then a model answers with one JSON object instead.
  const whole_ = parseLoose(text);
  const story = isObject(whole_) ? whole_.narrative ?? whole_.prose ?? whole_.text : null;
  return { narrative: cleanText(story, NARRATIVE_MAX, { paragraphs: true }), tail };
}

// ---------------------------------------------------------------- after a fight

// One short paragraph for the quiet after a fight. Optional in every sense: null when it is switched
// off or anything goes wrong, so the caller can carry on without it. Add it to the log with remember().
export async function narrateCombatEnd({ state, events = [], before, transport, engine, enabled = true, onText, signal }) {
  if (!enabled || !transport || state.combat || state.ending || signal?.aborted) return null;
  try {
    const d = digest(state, engine);
    let shown = "";
    const raw = await transport.ask({
      prompt: combatEndPrompt(d, describeEvents(events, before, state) || "the fight is over"),
      tier: "story",
      signal,
      onText: onText && ((soFar) => {
        if (signal?.aborted) return;
        const { prose } = splitNarration(soFar, { streaming: true, max: 700 });
        if (prose && prose !== shown) quietly(onText, shown = prose);
      }),
    });
    return readNarration(raw).narrative.slice(0, 700) || null;
  } catch { return null; }
}

export { isCancel, remember };
