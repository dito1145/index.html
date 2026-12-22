// The fight: big enemies that show their next move, your hand of abilities, and a fast event queue.
import { app, engine, commit, go, resume, draw, ico, sfx, buzz, audio, toast, announce, report, abilityOf, itemOf, conditionOf, isCalm, enemyOf } from "./core.js";
import { h, pic, signed, clamp, wait, longPress, sheet } from "./dom.js";
import { abilityGlyph, explainAbility, explainConditions, explainItem, condChip, condRow, diceAt, DAMAGE, itemGlyph, comboName } from "./info.js";
import { createDie } from "./die3d.js";
import { rollDice, verdict } from "./roll.js";
import { face } from "./hud.js";
import { openSettings, offerLive } from "./settings.js";
import { playText, cancelled, reason } from "./dmlink.js";
import { paragraphs } from "./feed.js";

const INTENT = { attack: "sword", save: "spark", buff: "star", heal: "heart", summon: "plus" };
const lower = (t) => t[0].toLowerCase() + t.slice(1);

export function combatScreen({ opening = false } = {}) {
  let view = engine.combatView(app.state);
  let tab = "main";
  let aim = null; // the action waiting for a target
  let playing = false;
  let hurry = false;
  let wake = null;
  let hp = { hero: app.state.hero.hp };
  const lines = [];
  const fought = { before: app.state, events: [] };
  const first = opening ? app.opening : null;
  app.opening = null;
  if (first) hp.hero = first.hp;

  const scene = engine.sceneView(app.state);
  const round = h("b");
  const turn = h("span");
  const foes = h("div", { class: "foes" });
  const line = h("button", { type: "button", class: "fight-line", id: "fight-log", "aria-label": "Battle log", onclick: openLog });
  const hero = h("div", { class: "me", id: "me" });
  const tray = h("div", { class: "tray" });
  const foot = h("footer", { class: "fight-foot" });
  const arena = h("div", { class: "arena" }, foes);
  const flash = h("i", { class: "hurt-flash", "aria-hidden": "true" });
  const node = h("section", { class: "fight" },
    pic(draw("backdrop", scene.backdrop, { threat: app.state.threat, seed: scene.id }), "fight-art"), h("div", { class: "fight-shade" }), flash,
    h("header", { class: "fight-bar" }, h("p", { class: "fight-round", tabindex: "-1", "data-focus": true }, round, turn),
      h("button", { type: "button", class: "hud-btn", id: "open-menu", "aria-label": "Settings", onclick: () => openSettings() }, ico("gear"))),
    arena, line, hero, tray, foot);

  // A tap anywhere above the tray hurries the queue along.
  const rush = () => { if (playing) { hurry = true; if (wake) wake(); } };
  node.addEventListener("pointerdown", rush);

  audio.mood(view && view.enemies.some((e) => e.boss) ? "boss" : "battle");

  // ------------------------------------------------------------ painting
  const foeNodes = new Map();
  function paintFoes(v = view) {
    const standing = v.enemies;
    foes.dataset.count = String(Math.min(4, Math.max(1, standing.filter((e) => e.hp > 0 || foeNodes.has(e.key)).length)));
    for (const e of standing) {
      let f = foeNodes.get(e.key);
      if (!f) { if (e.hp <= 0) continue; f = makeFoe(e); foeNodes.set(e.key, f); foes.append(f.node); }
      f.set(e);
    }
  }
  function makeFoe(e) {
    const art = h("span", { class: "foe-art" }, pic(draw("enemyArt", e.art || enemyOf(e.id).art, e.tint || enemyOf(e.id).tint, { id: e.id, boss: !!e.boss, state: "idle", hero: { species: app.state.hero.species, cls: app.state.hero.cls, seed: app.state.id, look: app.state.hero.look } }), "", e.name));
    const fill = h("i");
    const ghost = h("i", { class: "ghost" });
    const num = h("span", { class: "foe-num" });
    const conds = h("span", { class: "foe-conds" });
    const intent = h("span", { class: "foe-intent" });
    const odds = h("span", { class: "foe-odds" });
    const press = h("button", { type: "button", class: "foe-press" }, intent, h("span", { class: "foe-stage" }, h("i", { class: "foe-floor" }), art, odds),
      h("span", { class: "foe-name", text: e.name }), h("span", { class: "foe-hp" }, ghost, fill), num, conds);
    const box = h("div", { class: "foe size-" + (e.size || "medium") + (e.boss ? " boss" : ""), dataset: { key: e.key } }, press);
    press.addEventListener("click", () => {
      if (playing) return;
      if (aim) { if (view.enemies.some((x) => x.key === e.key && x.hp > 0)) commitAim(e.key); return; }
      aboutFoe(e.key);
    });
    const f = { node: box, art, press, now: e, set, setHp, odds, intent };
    function setHp(n, max) {
      const k = clamp(n / max, 0, 1);
      fill.style.setProperty("--v", k);
      ghost.style.setProperty("--v", k);
      num.textContent = Math.max(0, n) + "/" + max;
      box.classList.toggle("low", k <= 0.35);
    }
    function set(x) {
      f.now = x;
      hp[x.key] = x.hp;
      setHp(x.hp, x.maxHp);
      conds.replaceChildren(...x.conditions.slice(0, 4).map((c) => condChip(c)));
      const it = x.intent;
      intent.replaceChildren();
      intent.hidden = !it || x.hp <= 0;
      if (it) {
        const stunned = x.conditions.some((c) => c.id === "stunned");
        add2(intent, ico(stunned ? "star" : INTENT[it.type] || "sword"), h("span", { text: stunned ? "Stunned" : it.name }), it.damage && !stunned ? h("b", { text: "~" + it.damage }) : null);
      }
      press.setAttribute("aria-label", x.name + ", " + x.hp + " of " + x.maxHp + " health"
        + (x.conditions.length ? ", " + x.conditions.map((c) => conditionOf(c.id).name).join(", ") : "")
        + (it ? ". Next: " + it.name + (it.damage ? ", about " + it.damage + " damage" : "") : ""));
    }
    return f;
  }
  const add2 = (p, ...k) => p.append(...k.filter(Boolean));

  function paintHero(v = view) {
    const s = app.state;
    const n = hp.hero;
    const max = s.hero.maxHp;
    const share = clamp(n / max, 0, 1);
    const conds = (v ? v.hero.conditions : s.hero.conditions) || [];
    hero.style.setProperty("--hp", share);
    hero.classList.toggle("low", share < 0.35);
    hero.replaceChildren(
      h("span", { class: "me-face" }, face({ ...s.hero, hp: n }, s.id)),
      h("div", { class: "me-mid" },
        h("div", { class: "me-line" }, h("b", { text: s.hero.name }), h("span", { class: "me-hp", text: n + "/" + max })),
        h("div", { class: "me-bar" }, h("i", { class: "ghost" }), h("i", { class: "fill" })),
        conds.length ? h("div", { class: "me-conds" }, conds.map((c) => condChip(c, () => explainConditions(conds)))) : null),
      h("span", { class: "me-ac", role: "img", "aria-label": "Armour " + (v ? v.hero.ac : "") }, ico("shield"), h("b", { text: v ? v.hero.ac : "" })));
  }

  const pips = (n) => h("span", { class: "pips", "aria-hidden": "true" }, Array.from({ length: Math.max(1, n) }, (_, i) => h("i", { class: i < n ? "on" : "" })));
  function paintTray() {
    if (aim) {
      const what = aim.name;
      tray.replaceChildren(h("div", { class: "aiming" }, ico("target"), h("p", null, h("b", { text: what }), h("span", { text: "Tap the enemy to aim at." })),
        h("button", { type: "button", class: "btn", id: "aim-cancel", text: "Cancel", onclick: () => { aim = null; paintAll(); } })));
      return;
    }
    const mains = view.actions.filter((a) => a.action === "main");
    const quicks = view.actions.filter((a) => a.action === "quick");
    if (tab === "main" && view.main < 1 && view.quick > 0 && (quicks.some((a) => a.ready))) tab = "quick";
    else if (tab === "quick" && view.quick < 1 && view.main > 0) tab = "main";
    const tabs = [["main", "Main", view.main], ["quick", "Quick", view.quick], ["items", "Items", null]];
    const bar = h("div", { class: "tray-tabs", role: "tablist", "aria-label": "Actions" }, tabs.map(([id, name, n]) =>
      h("button", { type: "button", role: "tab", id: "tab-" + id, "aria-selected": String(tab === id), "aria-controls": "hand", onclick: () => { tab = id; sfx("tick"); paintTray(); } },
        h("span", { text: name }), n === null ? h("small", { text: String(view.items.reduce((t, i) => t + i.qty, 0)) }) : pips(n))));
    const cards = tab === "items" ? view.items.map(itemCard) : (tab === "main" ? mains : quicks).map(abilityCard);
    tray.replaceChildren(bar, h("div", { class: "hand", id: "hand", role: "tabpanel", "aria-labelledby": "tab-" + tab },
      cards.length ? cards : h("p", { class: "empty", text: tab === "items" ? "Nothing in your pack helps here." : "No quick abilities yet. Potions are quick too." })));
  }
  const living = () => view.enemies.filter((e) => e.hp > 0);

  function abilityCard(a) {
    const def = { ...abilityOf(a.id), ...a };
    const dice = diceAt(def, app.state.hero.level) || (a.id === "strike" ? (a.text.match(/\d+d\d+/) || [""])[0] : "");
    const one = living().length === 1 && a.odds ? a.odds[living()[0].key] : null;
    const type = def.damage ? DAMAGE[def.damage.type] || def.damage.type : "";
    const ripe = (a.combo && a.combo.on) || []; // the enemies this would combo on right now
    const paired = a.combo ? comboName(a.combo.cond) : "";
    const meta = [dice ? dice + (type ? " " + type : def.heal ? " healing" : "") : def.kind === "guard" ? "Guard" : def.kind === "buff" ? "Boon" : def.kind === "debuff" ? "Hinder" : "", one !== null && one !== undefined && one < 100 ? one + "%" : a.target === "all" ? "all enemies" : ""].filter(Boolean).join(", ");
    return card({
      id: a.id, glyph: abilityGlyph(def), name: a.name, meta, primed: ripe.length > 0 && a.ready, badge: ripe.length ? (paired ? "Combo: " + paired : "Combo") : "", ready: a.ready, why: a.why, left: a.left, max: a.max, type: def.damage ? def.damage.type : def.kind,
      info: () => explainAbility(a.id, a.id === "strike" ? { ...a, uses: null, damage: null, heal: null } : a),
      run: () => begin({ type: "ability", id: a.id }, a.target, a.name, a.odds, ripe),
    });
  }
  function itemCard(i) {
    return card({
      id: i.id, glyph: itemGlyph(i), name: i.name + (i.qty > 1 ? " x" + i.qty : ""), meta: (i.action === "quick" ? "Quick" : "Main") + (itemOf(i.id).use && itemOf(i.id).use.heal ? ", heals " + itemOf(i.id).use.heal : ""), ready: i.ready, why: i.why, type: i.kind,
      info: () => explainItem(i.id), run: () => begin({ type: "item", id: i.id }, i.target, i.name),
    });
  }
  function card({ id, glyph, name, meta, ready, why, left, max, type, primed, badge, info, run }) {
    const main = h("button", { type: "button", class: "card-main", "aria-disabled": ready ? null : "true", dataset: { act: id } },
      ico(glyph, "card-ico"), h("span", { class: "card-text" }, h("b", { text: name }), h("small", { text: ready ? meta : why || meta }), primed ? h("small", { class: "card-combo", text: badge }) : null),
      max ? h("span", { class: "card-uses", role: "img", "aria-label": left + " of " + max + " uses left" }, Array.from({ length: Math.min(6, max) }, (_, i) => h("i", { class: i < left ? "on" : "" }))) : null);
    const press = longPress(main, () => { buzz(10); info(); });
    main.addEventListener("click", () => {
      if (press.wasLong()) return;
      if (playing) { rush(); return; }
      if (!ready) { toast(why || "Not right now."); return; }
      run();
    });
    return h("div", { class: "card t-" + (type || "none") + (ready ? "" : " off") + (primed ? " primed" : "") }, main,
      h("button", { type: "button", class: "card-info", "aria-label": "About " + name, onclick: info }, ico("info")));
  }

  function paintFoot() {
    const c = view.companion;
    const tool = (id, glyph, name, on, why, run, extra) => {
      const b = h("button", { type: "button", class: "tool " + (extra || ""), id, "aria-disabled": on ? null : "true" }, typeof glyph === "string" ? ico(glyph) : glyph, h("span", { text: name }));
      b.addEventListener("click", () => { if (playing) return rush(); if (!on) return toast(why || "Not right now."); run(); });
      return b;
    };
    const spent = view.main < 1;
    const idle = spent && !view.actions.some((a) => a.ready);
    foot.replaceChildren(...[
      tool("defend", "shield", "Defend", !spent, "Your main action is spent.", () => run({ type: "defend" })),
      c ? tool("companion", pic(draw("npcPortrait", c.id), "tool-face"), c.name.replace(/^Brother /, "").split(" ")[0], c.ready, c.why, () => begin({ type: "companion" }, c.target, c.name + ": " + ((c.assist && c.assist.name) || "help"))) : null,
      tool("improvise", "spark", "Try...", !spent, "Your main action is spent.", openTry),
      tool("flee", "run", view.fleeChance ? "Flee " + view.fleeChance + "%" : "Flee", view.canFlee, spent ? "Your main action is spent." : "There is nowhere to run.", () => run({ type: "flee" })),
      tool("end-turn", "hourglass", "End turn", true, "", () => run({ type: "end" }), spent || idle ? "glow" : ""),
    ].filter(Boolean));
  }

  function paintAll() {
    view = engine.combatView(app.state);
    if (!view) return;
    round.textContent = "Round " + view.round;
    turn.textContent = "Your turn";
    node.classList.toggle("aiming-now", !!aim);
    paintFoes();
    paintHero();
    paintTray();
    paintFoot();
    for (const f of foeNodes.values()) {
      const p = aim && aim.odds ? aim.odds[f.now.key] : null;
      const ripe = !!aim && f.now.hp > 0 && aim.ripe.includes(f.now.key);
      f.odds.textContent = (p !== null && p !== undefined ? p + "%" : "") + (ripe ? " combo" : "");
      f.node.classList.toggle("ripe", ripe);
      f.node.classList.toggle("target", !!aim && f.now.hp > 0);
    }
    idleLine();
  }
  /** Between actions the line shows the warning that matters most. */
  function idleLine() {
    const threats = living().filter((e) => e.intent && !e.conditions.some((c) => c.id === "stunned")).sort((a, b) => (b.intent.damage || 0) - (a.intent.damage || 0));
    const e = threats[0];
    if (!e) return;
    line.replaceChildren(h("span", { class: "tell" }, h("b", { text: (living().length > 1 ? e.name + ": " : "") + e.intent.name + ". " }), e.intent.text));
  }
  function tell(text, tone = "") {
    if (!text) return;
    lines.push({ text, tone });
    line.replaceChildren(h("span", { class: "now " + tone, text }));
  }

  // ------------------------------------------------------------ choosing
  function begin(action, target, name, odds, ripe = []) {
    const alive = living();
    if (target === "enemy" && alive.length > 1) {
      aim = { action, name, odds, ripe };
      sfx("tap");
      paintAll();
      announce("Choose a target for " + name);
      const f = foeNodes.get(alive[0].key);
      if (f && document.activeElement && document.activeElement !== document.body) f.press.focus({ preventScroll: true });
      return;
    }
    run(target === "enemy" || target === "all" ? { ...action, target: alive[0] && alive[0].key } : action);
  }
  function commitAim(key) {
    const a = aim;
    aim = null;
    run({ ...a.action, target: key });
  }

  async function run(action) {
    if (playing || app.busy) return;
    sfx("tap");
    buzz(8);
    await settle(() => {
      const result = engine.act(app.state, action);
      const bad = result.events.find((e) => e.t === "error");
      if (bad && result.state.turn === app.state.turn) { toast(bad.text, { glyph: "info" }); return null; }
      return result;
    });
  }

  /** Runs one engine call, saves it, plays it, then shows where that leaves you. */
  async function settle(call) {
    app.busy = true;
    try {
      const result = await call();
      if (!result) { paintAll(); return; }
      const over = !result.state.combat;
      const beforeView = view;
      commit(result.state);
      fought.events.push(...result.events);
      const after = over ? beforeView : engine.combatView(result.state);
      node.classList.remove("aiming-now");
      foes.querySelectorAll(".target").forEach((n) => n.classList.remove("target"));
      const end = result.events.findIndex((e) => e.t === "combat" && e.phase !== "start");
      const blows = end < 0 ? result.events : result.events.slice(0, end);
      if (result.narrative) { for (const t of paragraphs(result.narrative)) lines.push({ text: t, tone: "" }); tell(paragraphs(result.narrative)[0]); announce(result.narrative); await pause(900); }
      await play(blows, after);
      hp = { hero: app.state.hero.hp };
      if (over) await finish(result.events.slice(end < 0 ? result.events.length : end));
      else paintAll();
    } catch (error) {
      report(error);
      if (app.state.combat) paintAll(); else resume();
    } finally {
      app.busy = false;
      playing = false;
    }
  }

  // ------------------------------------------------------------ the event queue
  function pause(ms) {
    if (hurry || ms <= 0) return Promise.resolve();
    return new Promise((done) => { const t = setTimeout(done, ms); wake = () => { clearTimeout(t); done(); }; });
  }
  const quickly = () => app.settings.fastDice || isCalm();
  function cost(e) {
    switch (e.t) {
      case "info": return e.move ? 330 : e.summoned ? 420 : e.ability || e.item ? 160 : 420;
      case "roll": return e.who === "hero" && !e.save ? (quickly() ? 260 : 620) : e.who === "hero" ? 340 : 200;
      case "damage": return 330;
      case "miss": return 240;
      case "heal": return e.amount ? 300 : 0;
      case "cond": return 170;
      case "defeat": return 420;
      case "turn": return 120;
      default: return 0;
    }
  }

  async function play(events, after) {
    if (!events.length) return;
    playing = true;
    hurry = false;
    node.classList.add("playing");
    let theirs = events.findIndex((e) => e.t === "info" && e.who === "enemy" && e.move);
    if (theirs < 0) theirs = events.length;
    const sum = events.slice(theirs).reduce((t, e) => t + cost(e), 0);
    const squeeze = sum > 2200 ? 2200 / sum : 1;
    for (let i = 0; i < events.length; i++) {
      if (i === theirs) turn.textContent = "Their move";
      const e = events[i];
      const ms = cost(e) * (i >= theirs ? squeeze : 1);
      await showEvent(e, ms, after);
    }
    node.classList.remove("playing");
    playing = false;
    hurry = false;
  }

  const foeFor = (key) => foeNodes.get(key);
  async function showEvent(e, ms, after) {
    const enemy = e.key ? foeFor(e.key) : null;
    switch (e.t) {
      case "turn":
        round.textContent = "Round " + e.round;
        return pause(ms);
      case "info": {
        if (e.quiet) return;
        tell(e.text);
        if (e.summoned) {
          const x = after && after.enemies.find((q) => q.key === e.key);
          if (x) { const f = makeFoe(x); foeNodes.set(x.key, f); foes.append(f.node); foes.dataset.count = String(Math.min(4, [...foeNodes.values()].filter((q) => !q.gone).length)); f.set({ ...x, hp: x.maxHp }); move(f.node, [{ opacity: 0, transform: "translateY(24px)" }, { opacity: 1, transform: "none" }], 300); }
        } else if (e.move && enemy) {
          move(enemy.art, [{ transform: "none" }, { transform: "translateY(16px) scale(1.09)" }, { transform: "none" }], Math.max(220, ms));
          enemy.node.classList.add("acting");
          setTimeout(() => enemy.node.classList.remove("acting"), Math.max(260, ms));
        } else if (e.who === "companion") sfx("companion");
        else if (e.defend) sfx("guard");
        return pause(ms);
      }
      case "roll": return showRoll(e, ms, enemy);
      case "damage": {
        const n = e.amount;
        const note = { immune: "Immune", resisted: "Resisted", vulnerable: "Weak to it", absorbed: "Absorbed" }[e.note];
        if (e.who === "hero") {
          hp.hero = Math.max(0, hp.hero - n);
          paintHero(after);
          tell("You take " + n + " " + (DAMAGE[e.type] || e.type) + " damage.", "bad");
          float(hero, "-" + n, "hurt" + (e.crit ? " crit" : ""), note);
          if (n) { sfx("hurt"); buzz(e.crit ? [60, 30, 60] : 40); shake(hero, 6); if (!isCalm()) { flash.classList.remove("on"); void flash.offsetWidth; flash.classList.add("on"); } }
          else sfx("block");
        } else if (enemy) {
          hp[e.key] = Math.max(0, (hp[e.key] ?? enemy.now.hp) - n);
          enemy.setHp(hp[e.key], enemy.now.maxHp);
          tell((e.source === "sneak" ? "A sneak attack. " : "") + enemy.now.name + " takes " + n + " " + (DAMAGE[e.type] || e.type) + " damage" + (note ? ", " + lower(note) : "") + ".", "good");
          if (e.combo) { float(enemy.node, "Combo: " + (comboName(e.combo) || "linked"), "combo"); sfx("success"); }
          float(enemy.node, n, "deal t-" + e.type + (e.crit ? " crit" : ""), note);
          enemy.node.dataset.hit = e.type;
          enemy.node.classList.remove("struck");
          void enemy.node.offsetWidth;
          enemy.node.classList.add("struck");
          shake(enemy.art, e.crit ? 11 : 6);
          sfx(e.crit ? "crit" : e.type === "slash" || e.type === "pierce" || e.type === "blunt" ? "hit" : "spell");
          buzz(e.crit ? [20, 20, 60] : 18);
        }
        return pause(ms);
      }
      case "miss":
        float(e.who === "hero" ? hero : enemy ? enemy.node : hero, e.saved ? "Resisted" : "Miss", "miss");
        tell(e.who === "hero" ? (e.saved ? "You shake it off." : "It misses you.") : (enemy ? enemy.now.name : "It") + (e.saved ? " shakes it off." : " slips the blow."));
        sfx("miss");
        return pause(ms);
      case "heal":
        if (!e.amount) return;
        if (e.who === "hero") { hp.hero = Math.min(app.state.hero.maxHp, hp.hero + e.amount); paintHero(after); float(hero, "+" + e.amount, "heal"); tell("You recover " + e.amount + " health.", "good"); }
        else if (enemy) { hp[e.key] = Math.min(enemy.now.maxHp, (hp[e.key] ?? 0) + e.amount); enemy.setHp(hp[e.key], enemy.now.maxHp); float(enemy.node, "+" + e.amount, "heal"); tell(enemy.now.name + " recovers " + e.amount + " health."); }
        sfx("heal");
        return pause(ms);
      case "cond": {
        const name = conditionOf(e.cond).name;
        if (e.on) {
          float(e.who === "hero" ? hero : enemy ? enemy.node : hero, name, "cond-pop");
          tell(e.who === "hero" ? "You are " + lower(name) + "." : (enemy ? enemy.now.name : "It") + " is " + lower(name) + ".");
          sfx("cond");
        }
        return pause(e.on ? ms : 0);
      }
      case "defeat": {
        if (!enemy) return;
        tell(e.name + " is defeated.", "good");
        sfx("defeat");
        buzz([30, 30, 50]);
        fall(enemy);
        return pause(ms);
      }
      case "down":
        tell("You fall.", "bad");
        sfx("down");
        buzz([120, 80, 120]);
        node.classList.add("fallen");
        paintHero(after);
        return pause(500);
      case "error": toast(e.text); return;
      case "text": tell(e.text); return pause(700);
      default: return;
    }
  }

  async function showRoll(e, ms, enemy) {
    if (e.label === "Death save") {
      await rollDice(e, { hand: false, fast: quickly() || (e.good + e.bad) > 1, caption: "Steady " + e.good + " of 3. Slipping " + e.bad + " of 3." });
      if (e.crit || e.good >= 3) node.classList.remove("fallen");
      return;
    }
    const v = verdict(e);
    if (e.who === "hero" && !e.save) {
      tell((e.label || "Attack") + ": " + e.kept + " " + signed(e.mod) + " is " + e.total + " against " + e.target + ". " + v.word + ".", e.ok ? "good" : "");
      const at = foeFor(e.at) || [...foeNodes.values()].find((f) => !f.gone);
      if (at && !hurry) return tumble(at.node.querySelector(".foe-stage"), e, ms);
      return;
    }
    const host = e.who === "hero" ? hero : enemy ? enemy.node : hero;
    if (e.who === "hero") tell(e.label + ": " + e.total + " against " + e.target + ". " + (e.ok ? "You hold." : "It gets through."), e.ok ? "good" : "bad");
    float(e.save ? host : enemy ? enemy.node : host, e.total + " vs " + e.target, "tally " + (e.ok ? "ok" : "no"));
    return pause(ms);
  }

  /** The hero's attack die, small and quick, right on top of its target. */
  async function tumble(host, e, ms) {
    const two = e.adv && e.dice.length > 1;
    const canvas = h("canvas", { class: "mini-die" + (two ? " two" : ""), "aria-hidden": "true" });
    host.append(canvas);
    const die = createDie(canvas, { count: two ? 2 : 1, calm: isCalm(), size: two ? 46 : 56 });
    const at = two ? e.dice.lastIndexOf(e.kept) : 0;
    sfx("roll");
    const spin = quickly() ? 0 : Math.max(200, ms - 250);
    let settled = false;
    const land = die.throwTo(two ? e.dice : [e.kept], { kept: at, tone: e.crit ? "crit" : e.fumble ? "fumble" : e.ok ? "teal" : "plain", ms: spin }).then(() => { settled = true; });
    await Promise.race([land, pause(spin + 40)]);
    if (!settled) die.skip();
    if (e.crit) { sfx("crit"); buzz([20, 30, 80]); float(host, "Critical", "crit-word"); }
    else if (e.fumble) sfx("fumble");
    await pause(e.crit ? 460 : 250);
    const gone = canvas.animate ? canvas.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: "forwards" }).finished.catch(() => {}) : Promise.resolve();
    gone.then(() => { die.destroy(); canvas.remove(); });
  }

  const move = (el, frames, duration) => { if (!isCalm() && el.animate) el.animate(frames, { duration, easing: "ease-out" }); };
  function shake(el, px) {
    move(el, [{ transform: "none" }, { transform: `translateX(${-px}px)` }, { transform: `translateX(${px}px)` }, { transform: `translateX(${-px / 2}px)` }, { transform: "none" }], 260);
  }
  let floats = 0;
  function float(host, text, cls, note) {
    const el = h("span", { class: "float " + cls, "aria-hidden": "true", style: { "--x": ((floats++ % 3) - 1) * 18 + "px" } }, String(text), note ? h("small", { text: note }) : null);
    host.append(el);
    setTimeout(() => el.remove(), 1000);
  }
  /** Defeat: the body is sundered, the two halves part, and the space closes up. */
  function fall(f) {
    f.gone = true;
    f.node.classList.add("dying");
    f.intent.hidden = true;
    if (!isCalm()) {
      const twin = f.art.cloneNode(true);
      f.art.classList.add("half-a");
      twin.classList.add("half-b");
      f.art.after(twin);
    }
    setTimeout(() => { f.node.remove(); foes.dataset.count = String(Math.max(1, Math.min(4, [...foeNodes.values()].filter((x) => !x.gone).length))); }, isCalm() ? 60 : 640);
  }

  // ------------------------------------------------------------ the end of it
  async function finish(events) {
    const phase = events.find((e) => e.t === "combat");
    const how = phase ? phase.phase : "win";
    const died = events.some((e) => e.t === "death");
    const word = how === "win" ? "Victory" : how === "flee" ? "Away" : died ? "The light goes out" : "You fall";
    sfx(how === "win" ? "victory" : how === "flee" ? "page" : "down");
    if (how === "win") buzz([30, 40, 30, 40, 80]);
    const xp = events.find((e) => e.t === "xp");
    announce(word);
    const banner = h("button", { type: "button", class: "banner is-" + how, "aria-label": word + ". Continue" }, h("b", { text: word }),
      h("span", { text: how === "win" ? (xp ? xp.amount + " experience" : "") : how === "flee" ? "You keep your skin." : died ? (app.state.hardcore ? "The oath was iron." : "The brand has other plans.") : "Someone drags you clear." }));
    node.append(banner);
    banner.focus({ preventScroll: true });
    await Promise.race([wait(how === "win" ? 1500 : 2200), new Promise((r) => banner.addEventListener("click", r, { once: true }))]);
    if (app.screen !== "combat") return;
    app.lastSaid = null;
    app.busy = false;
    go("story", { events: events.filter((e) => e.t !== "combat"), won: how === "win" ? fought : null });
  }

  // ------------------------------------------------------------ sheets
  function openLog() {
    if (playing) return rush();
    sheet({ title: "This fight", className: "sheet-info", body: lines.length ? h("ol", { class: "log" }, lines.slice(-60).map((l) => h("li", { class: l.tone, text: l.text }))) : h("p", { class: "empty", text: "Nothing has landed yet." }) });
  }
  function aboutFoe(key) {
    const e = view.enemies.find((x) => x.key === key);
    if (!e) return;
    const list = (k) => (e[k] && e[k].length ? e[k].map((t) => DAMAGE[t] || conditionOf(t).name.toLowerCase()).join(", ") : null);
    sheet({
      title: e.name, className: "sheet-info",
      body: [
        h("p", { class: "lede", text: e.text || "" }),
        e.intent ? h("div", { class: "next-move" }, ico(INTENT[e.intent.type] || "sword"), h("div", null, h("b", { text: "Next: " + e.intent.name }), h("p", { text: e.intent.text }), e.intent.damage ? h("small", { text: "About " + e.intent.damage + " " + (DAMAGE[e.intent.dmgType] || "") + " damage" }) : null)) : null,
        h("dl", { class: "facts" }, [["Health", e.hp + " of " + e.maxHp], ["Armour", e.ac], ["Your strike lands", e.hitChance + "%"], ["Weak to", list("vulnerable")], ["Resists", list("resist")], ["Immune to", list("immune")]]
          .filter(([, v]) => v).map(([k, v]) => h("div", null, h("dt", { text: k }), h("dd", { text: v })))),
        e.conditions.length ? h("ul", { class: "cond-list" }, e.conditions.map((c) => condRow(c.id, c))) : null,
      ],
    });
  }

  /** Anything else you can think of: it costs the main action and goes to the DM. */
  function openTry() {
    const input = h("textarea", { class: "field", id: "try-text", rows: "2", maxlength: "300", placeholder: "Kick over the brazier", "aria-label": "What do you try?" });
    input.value = app.tryDraft || "";
    input.addEventListener("input", () => { app.tryDraft = input.value; });
    const note = h("p", { class: "warn", role: "alert", hidden: true });
    const phase = h("p", { class: "phase", hidden: true }, h("i", { class: "ember" }), h("span"));
    const goBtn = h("button", { type: "submit", class: "btn btn-main btn-wide", text: "Try it" });
    let live = null;
    const form = h("form", { class: "try" }, h("p", { class: "note", text: "Say what you attempt. It takes your main action." }), input, note, phase, goBtn);
    const box = sheet({ title: "Try something", className: "sheet-info", body: form, onClose: () => { if (live) live.abort(); } });
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const words = input.value.trim();
      if (!words) { input.focus(); return; }
      if (playing || app.busy) return;
      goBtn.disabled = true;
      note.hidden = true;
      let result = null;
      try {
        await offerLive();
        live = new AbortController();
        result = await playText({ text: words, signal: live.signal, onLive: () => { phase.hidden = false; }, onPhase: (t) => { phase.lastChild.textContent = t; } });
      } catch (error) {
        goBtn.disabled = false;
        phase.hidden = true;
        if (!cancelled(error)) { note.textContent = reason(error); note.hidden = false; }
        return;
      }
      live = null;
      if (!result) return;
      app.tryDraft = "";
      box.close();
      tell(words);
      await settle(() => result);
    });
    input.focus();
  }

  // ------------------------------------------------------------ arriving
  paintAll();
  if (first && first.events.length) {
    paintHero();
    app.busy = true;
    wait(isCalm() ? 0 : 350).then(() => play(first.events, view)).catch(report).finally(() => { app.busy = false; hp = { hero: app.state.hero.hp }; if (app.screen === "combat") paintAll(); });
  }
  return node;
}
