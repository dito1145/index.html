// The story screen: a picture, the page, the choices, and a line where you can type anything.
import { app, engine, commit, go, draw, ico, sfx, buzz, audio, toast, announce, report, npcOf, abilityOf, hush, platform, isCalm } from "./core.js";
import { h, pic, signed, clamp, wait, sheet } from "./dom.js";
import { crack } from "./glyphs.js";
import { createHud } from "./hud.js";
import { notices, rollCard, paragraphs, reveal, prose } from "./feed.js";
import { rollDice } from "./roll.js";
import { APPROACH } from "./info.js";
import { openDrawer, openMarket } from "./drawer.js";
import { openSettings, offerLive } from "./settings.js";
import { playText, cancelled, reason, closingWords, remember } from "./dmlink.js";
import { levelUps } from "./level.js";
import { cast, narrateAloud, voiceButton, voiceSlot } from "./voice.js";
import { createMinimap, openMap } from "./map.js";
import { SCENES } from "../story/index.js";

const DRAFT = "cq.draft";
const keepDraft = (text) => { try { if (text) sessionStorage.setItem(DRAFT, text); else sessionStorage.removeItem(DRAFT); } catch (_) { app.draft = text; } };
const oldDraft = () => { try { return sessionStorage.getItem(DRAFT) || ""; } catch (_) { return app.draft || ""; } };

export function storyScreen({ events = [], restored = false, won = null } = {}) {
  let s = app.state;
  let view = engine.sceneView(s);
  let revealing = null;
  let boost = {};
  let live = null; // AbortController while the live DM is working
  let quiet = null; // and while it tells the end of a fight

  const map = createMinimap(() => openMap(goTo));
  const hud = createHud({ map, onSheet: () => openDrawer("self", refresh), onMenu: () => openSettings(), voice: voiceSlot(() => passage([...page.children].filter((n) => n.classList.contains("beat")).pop()), { id: "voice", label: "Hear this page again", className: "hud-btn" }) });
  const stage = h("div", { class: "stage" });
  const page = h("div", { class: "page", id: "page" });
  const list = h("div", { class: "choices", id: "choices" });
  const scroller = h("div", { class: "scroller", id: "scroller", tabindex: "-1" }, stage, h("div", { class: "column" }, page, list));
  const composer = buildComposer();
  const node = h("section", { class: "story" }, scroller, hud.node, composer.node);

  scroller.addEventListener("scroll", () => {
    const y = scroller.scrollTop;
    node.classList.toggle("reading", y > 40);
    if (y < 420 && !isCalm()) stage.style.setProperty("--y", (y * 0.35).toFixed(1) + "px");
  }, { passive: true });
  // A tap on the page finishes the reveal; it never presses a choice by accident.
  scroller.addEventListener("click", (event) => { if (revealing && !event.target.closest("button")) revealing.finish(); });

  // ------------------------------------------------------------ painting
  function paintStage() {
    const art = pic(draw("backdrop", view.backdrop, { threat: s.threat, seed: view.id }), "stage-art");
    const old = stage.querySelector(".stage-art");
    stage.replaceChildren(...(old && !isCalm() ? [old] : []), art, h("div", { class: "stage-shade" }), h("h1", { class: "stage-title", id: "scene-title", tabindex: "-1", text: view.title }));
    if (old && !isCalm()) { art.classList.add("arriving"); setTimeout(() => old.remove(), 750); }
    audio.mood(view.mood || "calm");
  }

  const speakerPlate = (id) => {
    const n = npcOf(id);
    return h("button", { type: "button", class: "speaker", onclick: () => aboutPerson(id) },
      pic(draw("npcPortrait", id), "speaker-face"),
      h("span", null, h("b", { text: n.name }), n.role ? h("small", { text: n.role }) : null));
  };

  // ------------------------------------------------------------ hearing it
  /** What a beat says, in the voices that say it. What just happened belongs to whoever you were with before. */
  let met = view.speaker;
  function passage(beat) {
    if (!beat) return null;
    const lines = [];
    for (const p of beat.querySelectorAll("p[data-prose]")) lines.push(...cast(p.textContent, p.closest(".aftermath") ? beat.dataset.before : beat.dataset.speaker));
    return { text: lines };
  }
  function hearing(beat, before = view.speaker) {
    beat.dataset.speaker = view.speaker || "";
    beat.dataset.before = before || "";
    beat.append(voiceButton({ say: () => passage(beat), label: "Hear this again", text: "Hear it again", className: "voice-line" }));
  }

  /** A fresh page: what just happened, then the scene you are in now. */
  function openPage(all) {
    const evs = splitFight(all);
    s = app.state;
    view = engine.sceneView(s);
    node.dataset.scene = view.id;
    boost = {};
    paintStage();
    hud.update(app.opening ? { ...s, hero: { ...s.hero, hp: app.opening.hp } } : s);
    page.replaceChildren();
    list.replaceChildren();
    page.classList.remove("shown");
    const cut = evs.map((e) => e.t).lastIndexOf("scene");
    const first = evs.findIndex((e) => e.t === "scene");
    const before = first < 0 ? [] : evs.slice(0, first);
    const after = cut < 0 ? evs : evs.slice(cut + 1);
    const told = before.filter((e) => e.t === "text").flatMap((e) => paragraphs(e.text));
    const roll = before.find((e) => e.t === "roll" && e.who === "hero");
    const box = h("div", { class: "beat" });
    const said = app.lastSaid;
    app.lastSaid = null;
    if (told.length || roll || said) {
      const was = h("div", { class: "aftermath" }, said ? h("p", { class: "said", text: said }) : null, roll ? rollCard(roll) : null, told.map((t) => prose(t, "after")));
      const chips = notices(before);
      if (chips) { pop(chips); was.append(chips); }
      box.append(was, pic(crack(), "rift"));
    } else {
      const chips = notices(before);
      if (chips) { pop(chips); box.append(chips); }
    }
    if (view.speaker) box.append(speakerPlate(view.speaker));
    view.paragraphs.forEach((t, i) => box.append(prose(t, i === 0 && !view.speaker ? "first" : "")));
    for (const e of after) if (e.t === "text") for (const t of paragraphs(e.text)) box.append(prose(t));
    const chips = notices(after);
    if (chips) { pop(chips); box.append(chips); }
    if (restored) recall(box);
    hearing(box, met);
    met = view.speaker;
    page.append(box);
    scroller.scrollTop = 0;
    node.classList.remove("reading");
    const words = [...told, ...view.paragraphs].join("\n");
    announce(view.title + ". " + words);
    if (!restored) narrateAloud(passage(box).text);
    show(box, restored);
  }
  /** Blows traded inside a fight belong to the combat screen, which plays them when it opens. */
  function splitFight(evs) {
    app.opening = null;
    const start = evs.findIndex((e) => e.t === "combat" && e.phase === "start");
    if (start < 0) return evs;
    const end = evs.findIndex((e, i) => i > start && e.t === "combat");
    if (end >= 0) return [...evs.slice(0, start), ...evs.slice(end)];
    const blows = evs.slice(start + 1);
    let hp = app.state.hero.hp;
    for (const e of blows) {
      if (e.who !== "hero") continue;
      if (e.t === "damage") hp += e.amount;
      if (e.t === "heal") hp -= e.amount;
    }
    app.opening = { events: blows, hp: clamp(hp, 1, app.state.hero.maxHp) };
    return evs.slice(0, start);
  }
  const pop = (ul) => { for (const li of ul.children) li.setAttribute("data-pop", ""); };

  /** After a reload in the middle of a scene, bring back what was said since arriving. */
  function recall(box) {
    const log = s.log || [];
    let from = -1;
    log.forEach((e, i) => { if (e.kind === "scene") from = i; });
    const since = log.slice(from + 1).filter((e) => ["text", "choice", "player", "dm", "narrative", "say"].includes(e.kind));
    if (from < 0 || !since.length || s.combat) return;
    const seen = new Set(view.paragraphs);
    const extra = h("div", { class: "beat shown" });
    for (const e of since) {
      if (e.kind === "choice" || e.kind === "player" || e.kind === "say") extra.append(h("p", { class: "said", text: e.text }));
      else for (const t of paragraphs(e.text)) if (!seen.has(t)) { seen.add(t); extra.append(h("p", { text: t })); }
    }
    if (extra.childNodes.length) box.append(extra);
  }

  /** Something happened and we are still here: add to the page. */
  function addBeat({ said, evs: all = [], text }) {
    const evs = splitFight(all);
    s = app.state;
    view = engine.sceneView(s);
    hud.update(s);
    const beat = h("div", { class: "beat" });
    if (said) beat.append(h("p", { class: "said", text: said }));
    for (const e of evs) if (e.t === "roll" && e.who === "hero") beat.append(rollCard(e));
    const told = text ? paragraphs(text) : evs.filter((e) => e.t === "text").flatMap((e) => paragraphs(e.text));
    for (const t of told) beat.append(prose(t));
    const chips = notices(evs);
    if (chips) { pop(chips); beat.append(chips); }
    if (told.length) hearing(beat);
    page.append(beat);
    trim();
    toBeat(beat);
    announce(told.join("\n"));
    if (told.length) narrateAloud(passage(beat).text);
    show(beat, false);
    return beat;
  }
  function trim() { while (page.children.length > 14) page.children[1].remove(); }
  function toBeat(beat) {
    const top = beat.offsetTop + beat.offsetParent.offsetTop - hud.node.offsetHeight - 14;
    scroller.scrollTo({ top: Math.max(0, top), behavior: isCalm() ? "auto" : "smooth" });
  }

  function show(box, instant) {
    list.replaceChildren();
    const mine = reveal(box);
    revealing = mine;
    if (instant) mine.finish();
    mine.done.then(() => {
      if (revealing !== mine) return;
      revealing = null;
      paintChoices();
      if (s.pendingLevels > 0 && !s.combat && !endsHere(s) && !app.leveling) {
        app.leveling = true;
        wait(isCalm() ? 0 : 500).then(levelUps).finally(() => { app.leveling = false; if (app.screen === "story") refresh(); });
      }
    });
  }

  // ------------------------------------------------------------ choices
  function paintChoices() {
    list.replaceChildren();
    if (endsHere(s)) {
      list.append(big("star", s.ending === "death" ? "The light goes out" : "The end", () => go("ending"), "the-end", s.ending === "death" ? "" : "See what you made of it"));
      if (s.ending === "death") { composer.enable(false); return; }
    }
    if (s.combat) {
      const foes = s.combat.enemies.filter((e) => e.hp > 0).map((e) => e.name);
      list.append(big("sword", foes.length === 1 ? "Face the " + foes[0].replace(/^the /i, "") : "Stand and fight", () => { sfx("battle"); go("combat", { opening: true }); }, "to-battle"));
      composer.enable(false);
      return;
    }
    composer.enable(true);
    if (view.id === "hub.market") list.append(big("scale", "Browse the stalls", () => openMarket(refresh), "open-market", "Buy, and sell what you do not need"));
    const own = (s.aiChoices || []).filter((c) => c && c.label);
    if (own.length) {
      list.append(h("p", { class: "choices-h" }, ico("spark"), h("span", { text: "From what you just did" })));
      own.forEach((c, i) => list.append(aiCard(c, i)));
      if (view.choices.length) list.append(h("p", { class: "choices-h" }, ico("path"), h("span", { text: "Or carry on" })));
    }
    for (const c of view.choices) list.append(choiceCard(c));
    let targets = [];
    try { targets = engine.travelTargets(s) || []; } catch (_) { /* no roads */ }
    const listed = JSON.stringify(view.choices.map((c) => c.id));
    if (targets.length && !listed.includes("_leave")) list.append(h("button", { type: "button", class: "btn btn-quiet btn-wide travel", id: "travel", onclick: () => openTravel(targets) }, ico("path"), "Travel somewhere else"));
    [...list.children].forEach((c, i) => c.style.setProperty("--i", Math.min(i, 8)));
  }

  function big(glyph, text, onTap, id, note) {
    return h("button", { type: "button", class: "choice choice-big", id, onclick: onTap }, ico(glyph, "choice-ico"),
      h("span", { class: "choice-text" }, h("b", { text }), note ? h("small", { text: note }) : null));
  }

  const chanceTone = (p) => (p >= 65 ? "high" : p >= 40 ? "mid" : "low");
  function odds(p) {
    return h("span", { class: "odds " + chanceTone(p), style: { "--p": p } }, h("b", { text: p }), h("small", { text: "%" }));
  }

  function choiceCard(c) {
    const approach = c.approach && APPROACH[c.approach];
    const card = h("div", { class: "choice" + (c.check ? " has-check" : "") + (approach ? " ap-" + c.approach : "") });
    const meter = c.check ? odds(c.check.chance) : null;
    const detail = c.check
      ? (approach ? approach.name + ". " : "") + c.check.label + " " + signed(c.check.mod) + " against " + c.check.dc + (c.check.adv > 0 ? ", with advantage" : c.check.adv < 0 ? ", with disadvantage" : "")
      : approach ? approach.name : "";
    const main = h("button", { type: "button", class: "choice-main", dataset: { choice: c.id } },
      ico(approach ? approach.glyph : c.check ? "dice" : "next", "choice-ico"),
      h("span", { class: "choice-text" }, h("b", { text: c.label }), detail ? h("small", { text: detail }) : null), meter);
    main.addEventListener("click", () => step((state) => engine.choose(state, c.id, boost[c.id] ? { boost: boost[c.id] } : {}), { said: c.label, card }));
    card.append(main);
    if (c.boosts && c.boosts.length) {
      const up = c.check.boostChance ?? c.check.chance;
      const row = h("div", { class: "boosts", role: "group", "aria-label": "Spend an ability for advantage" });
      for (const id of c.boosts.slice(0, 4)) {
        const a = abilityOf(id);
        const left = a.uses ? " (" + Math.max(0, a.uses.n - ((s.hero.uses || {})[id] || 0)) + " left)" : "";
        const b = h("button", { type: "button", class: "boost", "aria-pressed": "false" }, ico("spark"), h("span", { text: a.name + left }));
        b.addEventListener("click", () => {
          const on = boost[c.id] !== id;
          boost[c.id] = on ? id : null;
          sfx("tick");
          for (const other of row.children) other.setAttribute("aria-pressed", String(on && other === b));
          const p = on ? up : c.check.chance;
          meter.className = "odds " + chanceTone(p);
          meter.style.setProperty("--p", p);
          meter.firstChild.textContent = p;
        });
        row.append(b);
      }
      card.append(row);
    }
    return card;
  }

  function aiCard(c, i) {
    const r = c.ruling || {};
    const check = r.skill || r.stat;
    const approach = r.approach && APPROACH[r.approach];
    return h("div", { class: "choice choice-ai" }, h("button", { type: "button", class: "choice-main", dataset: { ai: i }, onclick: () => freeText(c.label, c) },
      ico(approach ? approach.glyph : check ? "dice" : "spark", "choice-ico"),
      h("span", { class: "choice-text" }, h("b", { text: c.label }), check ? h("small", { text: (approach ? approach.name + ". " : "") + check[0].toUpperCase() + check.slice(1) + (r.dc ? " against " + r.dc : "") }) : null)));
  }

  function openTravel(targets) {
    const box = sheet({
      title: "Where to?", className: "sheet-info",
      body: h("div", { class: "choices shown-now" }, targets.map((t) => big("path", t.title, () => { box.close(); goTo(t); }))),
    });
  }
  function goTo(target) { step(() => engine.travel(app.state, target.id), { said: "Go to " + target.title + "." }); }

  // ------------------------------------------------------------ taking a step
  async function step(run, { said, card } = {}) {
    if (app.busy) return;
    app.busy = true;
    if (quiet) quiet.abort();
    for (const old of page.querySelectorAll(".trouble")) old.remove();
    hush();
    sfx("tap");
    buzz(8);
    list.classList.add("locked");
    if (card) card.classList.add("chosen");
    try {
      const before = app.state;
      const result = run(before);
      const evs = result.events || [];
      const bad = evs.find((e) => e.t === "error");
      if (bad && result.state.turn === before.turn && result.state.scene === before.scene) {
        toast(bad.text, { glyph: "info" });
        return;
      }
      commit(result.state);
      for (const e of evs) if (e.t === "roll" && e.who === "hero") await rollDice(e, { caption: said });
      await present(evs, before, said);
    } catch (error) {
      report(error);
    } finally {
      app.busy = false;
      list.classList.remove("locked");
      if (card) card.classList.remove("chosen");
    }
  }

  async function present(evs, before, said, text) {
    if (app.screen !== "story") return;
    restored = false;
    const moved = evs.some((e) => e.t === "scene");
    cues(evs);
    if (moved) { app.lastSaid = said; openPage(evs); } else addBeat({ said, evs, text });
  }
  function cues(evs) {
    if (evs.some((e) => e.t === "shard")) { sfx("shard"); buzz([20, 50, 20]); }
    else if (evs.some((e) => e.t === "levelup")) sfx("success");
    else if (evs.some((e) => e.t === "gold" && e.delta > 0)) sfx("coin");
    else if (evs.some((e) => e.t === "item" && e.qty > 0)) sfx("item");
    if (evs.some((e) => e.t === "scene")) sfx("page");
    // The brand answers a pulled string, and the moon answers a big step toward the eclipse.
    if (evs.some((e) => e.t === "strings" && e.delta > 0)) sfx("brand");
    else if (evs.some((e) => e.t === "threat" && Math.floor(s.threat / 20) < Math.floor(app.state.threat / 20))) sfx("threat");
  }

  /** The drawer changed something: repaint numbers and choices without touching the page. */
  function refresh() {
    if (app.screen !== "story" || !app.state) return;
    s = app.state;
    view = engine.sceneView(s);
    hud.update(s);
    if (!revealing) paintChoices();
  }

  // ------------------------------------------------------------ typed actions
  async function freeText(text, choice, written) {
    if (app.busy) return;
    const words = text.trim();
    if (!words) return;
    app.busy = true;
    if (quiet) quiet.abort();
    for (const old of page.querySelectorAll(".trouble")) old.remove();
    hush();
    keepDraft(words);
    list.classList.add("locked");
    composer.busy(true);
    if (revealing) revealing.finish();
    const before = app.state;
    let waiting = null;
    let shownRoll = false;
    let dice = null;
    const rollsSeen = async (evs) => {
      if (shownRoll) return;
      const rolls = (evs || []).filter((e) => e.t === "roll" && e.who === "hero");
      if (!rolls.length) return;
      shownRoll = true;
      for (const e of rolls) await rollDice(e, { caption: words });
    };
    try {
      if (!written) await offerLive();
      live = new AbortController();
      const result = await playText({
        text: words, choice, written, signal: live.signal,
        onLive: () => { waiting = thinking(words); },
        onPhase: (label) => waiting.phase(label),
        onText: (soFar) => waiting.text(soFar),
        onEvents: (evs) => { dice = rollsSeen(evs); },
      });
      if (dice) await dice;
      commit(result.state);
      composer.clear();
      keepDraft("");
      await rollsSeen(result.events);
      if (waiting) waiting.remove();
      const evs = result.events || [];
      const moved = evs.some((e) => e.t === "scene");
      if (moved) {
        const at = evs.findIndex((e) => e.t === "scene");
        const extra = result.narrative ? [{ t: "text", text: result.narrative }] : [];
        await present([...evs.slice(0, at).filter((e) => !result.narrative || e.t !== "text"), ...extra, ...evs.slice(at)], before, words);
      } else await present(evs, before, words, result.narrative || undefined);
      if (waiting && result.narrative && revealing) revealing.finish(); // it was already read as it streamed
    } catch (error) {
      if (dice) await dice.catch(() => {}); // the die may still be in the air
      if (waiting) waiting.remove();
      composer.set(words);
      if (cancelled(error)) toast("Stopped. Your words are still here.");
      else {
        console.warn(error);
        trouble(words, reason(error), choice);
      }
    } finally {
      live = null;
      app.busy = false;
      composer.busy(false);
      list.classList.remove("locked");
    }
  }

  /** The live DM failed: keep the words, offer the written story instead. */
  function trouble(words, message, choice) {
    const box = h("div", { class: "trouble", role: "alert" }, h("p", { text: message }),
      h("div", { class: "row" },
        h("button", { type: "button", class: "btn", text: "Try again", onclick: () => { box.remove(); freeText(words, choice); } }),
        h("button", { type: "button", class: "btn btn-main", text: "Use the written story", onclick: () => { box.remove(); freeText(words, choice, true); } })));
    page.append(box);
    toBeat(box);
  }

  /** The live beat: what you said, what stage the answer is at, and the words as they arrive. */
  function thinking(words) {
    const label = h("span", { text: "Reading your intent" });
    const out = h("div", { class: "stream" });
    const stop = h("button", { type: "button", class: "btn btn-small btn-quiet", text: "Stop", onclick: () => { if (live) live.abort(); } });
    const beat = h("div", { class: "beat live" }, h("p", { class: "said", text: words }), h("div", { class: "phase", role: "status" }, h("i", { class: "ember", "aria-hidden": "true" }), label, stop), out);
    page.append(beat);
    toBeat(beat);
    let shown = "";
    return {
      phase(text) { if (label.textContent !== text) { label.textContent = text; sfx("tick"); } },
      text(soFar) {
        const clean = String(soFar || "");
        if (clean === shown) return;
        shown = clean;
        const parts = paragraphs(clean);
        parts.forEach((t, i) => { if (!out.children[i]) out.append(h("p")); if (out.children[i].textContent !== t) out.children[i].textContent = t; });
        while (out.children.length > parts.length) out.lastChild.remove();
      },
      remove() { beat.remove(); },
    };
  }

  // ------------------------------------------------------------ the line at the bottom
  function buildComposer() {
    const input = h("textarea", { id: "say", class: "field say", rows: "1", maxlength: "500", placeholder: "Do anything", "aria-label": "Do anything: type what you try", enterkeyhint: "send", autocomplete: "off" });
    const send = h("button", { type: "submit", class: "icon-btn send", id: "send", "aria-label": "Do it" }, ico("send"));
    const mic = h("button", { type: "button", class: "icon-btn mic", id: "mic", "aria-label": "Speak", hidden: true }, ico("mic"));
    const form = h("form", { class: "composer" }, h("div", { class: "composer-in" }, mic, input, send));
    const grow = () => { input.style.height = "auto"; input.style.height = clamp(input.scrollHeight + 2, 46, 140) + "px"; form.classList.toggle("has-text", !!input.value.trim()); };
    input.value = oldDraft();
    requestAnimationFrame(grow);
    input.addEventListener("input", () => { grow(); keepDraft(input.value); });
    input.addEventListener("keydown", (event) => { if (event.key === "Enter" && !event.shiftKey && !event.isComposing) { event.preventDefault(); form.requestSubmit(); } });
    form.addEventListener("submit", (event) => { event.preventDefault(); if (!input.value.trim()) { input.focus(); return; } input.blur(); freeText(input.value); });

    let base = "";
    Promise.resolve().then(() => platform.dictation({
      onPartial: (t) => { input.value = (base + " " + t).trim(); grow(); },
      onFinal: (t) => { base = (base + " " + t).trim(); input.value = base; keepDraft(base); grow(); },
      onState: (state, reason) => {
        const on = state === "listening" || state === "starting";
        mic.classList.toggle("on", on);
        mic.setAttribute("aria-label", on ? "Stop listening" : "Speak");
        mic.setAttribute("aria-pressed", String(on));
        if (reason === "not_granted") toast("The microphone is off for this page. Typing works.", { glyph: "info" });
      },
    })).then((dict) => {
      if (!dict) return;
      mic.hidden = false;
      mic.addEventListener("click", () => {
        if (dict.active && dict.active()) { dict.stop(); return; }
        base = input.value.trim();
        dict.start();
      });
    }).catch(() => {});

    return {
      node: form,
      enable(on) { form.hidden = !on; },
      busy(on) { form.classList.toggle("busy", on); input.readOnly = on; send.disabled = on; },
      clear() { input.value = ""; grow(); },
      set(text) { input.value = text; keepDraft(text); grow(); },
    };
  }

  /** After a win, if the player asked for it: a paragraph that arrives while they read, and never holds them up. */
  function afterTheFight() {
    if (!won) return;
    const stop = new AbortController();
    const out = h("div", { class: "beat live", hidden: true }, h("div", { class: "stream" }, h("p")));
    const write = (text) => { out.hidden = false; out.firstChild.firstChild.textContent = text; };
    const telling = closingWords({ events: won.events, before: won.before, onText: write, signal: stop.signal });
    if (!telling) return;
    quiet = stop;
    app.leave = () => stop.abort();
    page.append(out);
    telling.then((text) => {
      if (stop.signal.aborted) return;
      if (!text) return out.remove();
      write(text);
      commit(remember(app.state, text));
      s = app.state;
    }).finally(() => { quiet = null; });
  }

  openPage(events);
  afterTheFight();
  return node;
}

/** True in the scene where the current ending is told. Play may go on afterwards. */
function endsHere(s) {
  if (!s.ending) return false;
  if (s.ending === "death") return true;
  const scene = SCENES[s.scene];
  return !!scene && JSON.stringify([scene.enter, scene.first]).includes('"ending":"' + s.ending + '"');
}

export function aboutPerson(id) {
  const n = npcOf(id);
  const feel = ((app.state && app.state.approval) || {})[id];
  sheet({
    title: n.name, className: "sheet-info",
    body: [h("div", { class: "person-lede" }, pic(draw("npcPortrait", id), "person-face"), h("div", null, n.role ? h("p", { class: "note", text: n.role }) : null, h("p", { text: n.text || "" }), feel !== undefined ? h("p", { class: "note", text: feelText(feel) }) : null))],
  });
}
export const feelText = (n) => (n >= 50 ? "Would walk into fire for you, complaining" : n >= 25 ? "Trusts you" : n >= 8 ? "Warming to you" : n > -8 ? "Has not made up their mind" : n > -25 ? "Wary of you" : "Would rather you left") + " (" + signed(n) + ")";
