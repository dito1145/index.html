// Making a hero, from nothing: ten steps in the dark between the table and the crossroads.
// It is the first act of the story, so it is paced like one. Every step can be left to chance, and so can the rest.
import { app, engine, SPECIES, CLASSES, speciesOf, classOf, abilityOf, itemOf, draw, ico, sfx, buzz, go, report, audio, skillOf, announce, isCalm } from "./core.js";
import { h, add, pic, signed, wait } from "./dom.js";
import { STATS, abilityGlyph, explainAbility, usesText } from "./info.js";
import { toggle } from "./settings.js";
import { beginGame, newSeed } from "./title.js";
import { voiceSlot, narrateAloud } from "./voice.js";
import { createBones } from "./bones.js";
import { lookOptions } from "../art.js";
import { ECHOES, VOWS, VOW_MAX, FLAWS } from "../data/origins.js";

const STAT_IDS = Object.keys(STATS);
const MEANS = {
  str: "Lifting, breaking, holding the door", dex: "Quick hands and quiet feet", con: "How long you last",
  int: "What you can work out", wis: "What you notice", cha: "What a room does when you walk in",
};
const NAMES = ["Kevin", "Wren", "Ash", "Marlow", "Juno", "Bram", "Odile", "Tam", "Ines", "Corvin", "Sorrel", "Ezra", "Nell", "Idris", "Vesper", "Hob", "Maren", "Silas", "Pilar", "Quill"];
const SKIN_WORD = { dragonborn: "Scales", ravenfolk: "Feathers", foxkin: "Fur", stoneborn: "Stone", gearwright: "Metal", hollowborn: "Mask", thornling: "Bark" };

// Kevin as he was written, for anyone who would rather start walking.
const KEVIN = { name: "Kevin", species: "wakened", cls: "oathbinder", look: { skin: 0, hair: 0, style: 0, eyes: 0, beard: 0 }, echo: "lullabies", vow: VOWS[1], flaw: "needed", hardcore: false, throws: null, thrown: 0, again: false, order: null, measured: true, reached: 9 };
const BLANK = { ...KEVIN, echo: "", vow: "", flaw: "", measured: false, reached: 0 };

const KEEP = "cq.making";
const keep = (step, draft) => { try { sessionStorage.setItem(KEEP, JSON.stringify({ step, draft })); } catch (_) { /* it lasts as long as the page does */ } };
const forget = () => { try { sessionStorage.removeItem(KEEP); } catch (_) { /* nothing kept */ } };
function kept() {
  try {
    const was = JSON.parse(sessionStorage.getItem(KEEP));
    if (was && was.draft && Number.isInteger(was.step)) return { step: Math.min(Math.max(was.step, 0), 9), draft: { ...BLANK, ...was.draft } };
  } catch (_) { /* start fresh */ }
  return null;
}
const fill = (box, ...kids) => { box.replaceChildren(); return add(box, ...kids); };
const pickOf = (list) => list[Math.floor(Math.random() * list.length)];
const reduced = () => document.documentElement.classList.contains("calm");

/** A horizontal wheel: swipe and the middle one is chosen, tap one to bring it there, arrows on a keyboard. */
function wheel({ id, label, items, value, face, onPick }) {
  const row = h("div", { class: "wheel", id, role: "radiogroup", "aria-label": label });
  let current = value;
  let quiet = 0;
  let timer = 0;
  const tiles = items.map((item) => {
    const tile = h("button", { type: "button", class: "tile", role: "radio", "aria-checked": "false", dataset: { id: item.id }, tabindex: "-1" },
      face(item), h("span", { class: "tile-name", text: item.name }));
    tile.addEventListener("click", () => choose(item.id, true));
    row.append(tile);
    return tile;
  });
  function mark() {
    for (const tile of tiles) {
      const on = tile.dataset.id === current;
      tile.setAttribute("aria-checked", String(on));
      tile.tabIndex = on ? 0 : -1;
    }
  }
  function center(smooth) {
    const tile = tiles.find((t) => t.dataset.id === current);
    if (!tile || !row.clientWidth) return;
    quiet = performance.now() + (smooth ? 650 : 120);
    row.scrollTo({ left: tile.offsetLeft - (row.clientWidth - tile.offsetWidth) / 2, behavior: smooth && !reduced() ? "smooth" : "auto" });
  }
  function choose(next, move) {
    if (next !== current) {
      current = next;
      sfx("tick");
      buzz(6);
      mark();
      onPick(next);
    }
    if (move) center(true);
  }
  row.addEventListener("scroll", () => {
    if (performance.now() < quiet) return;
    clearTimeout(timer);
    timer = setTimeout(() => {
      const mid = row.scrollLeft + row.clientWidth / 2;
      let best = tiles[0];
      for (const t of tiles) if (Math.abs(t.offsetLeft + t.offsetWidth / 2 - mid) < Math.abs(best.offsetLeft + best.offsetWidth / 2 - mid)) best = t;
      choose(best.dataset.id, false);
    }, 70);
  }, { passive: true });
  row.addEventListener("keydown", (event) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const at = tiles.findIndex((t) => t.dataset.id === current);
    const tile = tiles[(at + step + tiles.length) % tiles.length];
    choose(tile.dataset.id, true);
    tile.focus({ preventScroll: true });
  });
  mark();
  const turn = (by) => { const at = tiles.findIndex((t) => t.dataset.id === current); choose(tiles[(at + by + tiles.length) % tiles.length].dataset.id, true); };
  return { row, center, turn, set(next) { if (next !== current) { current = next; mark(); } center(true); } };
}

/** A row of things to pick one from, by tap or arrow keys. */
function options({ label, items, value, className = "", onPick }) {
  const row = h("div", { class: "options " + className, role: "radiogroup", "aria-label": label });
  const mark = (id) => { for (const b of row.children) { const on = b.dataset.id === String(id); b.setAttribute("aria-checked", String(on)); b.tabIndex = on ? 0 : -1; } if (!row.querySelector('[tabindex="0"]') && row.firstChild) row.firstChild.tabIndex = 0; };
  for (const item of items) {
    const button = h("button", { type: "button", role: "radio", class: "option", dataset: { id: item.id }, "aria-label": item.label || null, style: item.style || null }, item.body || null);
    button.addEventListener("click", () => { sfx("tick"); buzz(6); mark(item.id); onPick(item.id); });
    row.append(button);
  }
  row.addEventListener("keydown", (event) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
    if (!step || !row.contains(document.activeElement)) return;
    event.preventDefault();
    const all = [...row.children];
    const next = all[(all.indexOf(document.activeElement) + step + all.length) % all.length];
    next.focus();
    next.click();
  });
  mark(value);
  return row;
}

export function createScreen() {
  const was = kept();
  let draft = was ? was.draft : { ...BLANK };
  let step = was ? was.step : 0;
  let bones = null;
  let throwing = false;
  let speakLater = 0;

  const back = h("div", { class: "maker-back" });
  const face = h("div", { class: "maker-face" });
  const line = h("p", { class: "maker-line" });
  const tray = h("div", { class: "maker-tray", hidden: true });
  const stage = h("div", { class: "maker-stage" }, back, h("div", { class: "brandlight", "aria-hidden": "true" }), face, tray, h("div", { class: "maker-id" }, line));
  const page = h("div", { class: "maker-pickers" });
  const scroll = h("div", { class: "maker-scroll" }, stage, page);
  const quiet = h("button", { type: "button", class: "btn btn-quiet", id: "fate" });
  const main = h("button", { type: "button", class: "btn btn-main", id: "onward" });
  const chance = h("button", { type: "button", class: "icon-btn", id: "surprise", "aria-label": "Let chance pick this one", onclick: () => surprise() }, ico("dice"));
  const trail = h("div", { class: "trail", role: "img" });
  const node = h("section", { class: "maker" },
    h("header", { class: "bar" },
      h("button", { type: "button", class: "icon-btn", id: "maker-back", "aria-label": "Go back", onclick: () => { sfx("tick"); if (step > 0) show(step - 1); else { forget(); go("title"); } } }, ico("back")),
      trail, chance, voiceSlot(() => ({ text: STEPS[step].say() }), { id: "voice", label: "Hear this" })),
    scroll, h("footer", { class: "maker-foot" }, quiet, main));

  // ------------------------------------------------------------ what the choices add up to
  const values = () => (draft.throws && !draft.measured ? draft.throws.map((t) => t.total).sort((a, b) => b - a) : [...engine.STANDARD]);
  const order = () => (Array.isArray(draft.order) && draft.order.length === 6 ? draft.order : [...(classOf(draft.cls).stats || STAT_IDS)]);
  const scores = () => { const v = values(); const out = {}; order().forEach((k, i) => { out[k] = v[i]; }); return out; };
  const chosen = () => ({ name: (draft.name || "").trim() || "Kevin", species: draft.species, cls: draft.cls, look: draft.look, scores: scores(), echo: draft.echo, vow: draft.vow, flaw: draft.flaw, hardcore: draft.hardcore });
  const weighed = () => draft.measured || (draft.throws && draft.thrown >= 6);

  function paintFace(expression = STEPS[step].face || "neutral") {
    const cls = step >= 3 ? draft.cls : "linen";
    const tint = step >= 3 ? classOf(draft.cls).color || "#ff7a3c" : "#ff9a5a";
    const svg = pic(draw("portrait", { species: draft.species, cls, seed: "maker", look: draft.look, expression }));
    face.style.setProperty("--tint", tint);
    const key = [draft.species, cls, JSON.stringify(draft.look), expression].join();
    if (face.dataset.key === key) return;
    const change = face.dataset.key !== undefined && face.dataset.body !== draft.species + cls;
    face.dataset.key = key;
    face.dataset.body = draft.species + cls;
    face.replaceChildren(svg);
    if (change && !isCalm()) { svg.classList.add("forming"); }
    face.setAttribute("aria-label", speciesOf(draft.species).name);
  }
  const tell = (text) => { clearTimeout(speakLater); speakLater = setTimeout(() => narrateAloud(text), 500); };

  // Small faces are drawn when they are about to be seen: forty portraits at once is a slow start.
  const lazy = "IntersectionObserver" in globalThis
    ? new IntersectionObserver((entries) => {
      for (const entry of entries) if (entry.isIntersecting) { lazy.unobserve(entry.target); entry.target.paint(); }
    }, { rootMargin: "120px" }) : null;
  const small = (paint, cls = "tile-face") => {
    const box = h("span", { class: cls });
    box.paint = () => box.replaceChildren(paint());
    if (lazy) lazy.observe(box); else box.paint();
    return box;
  };
  const abilityRow = (id, tag) => {
    const a = abilityOf(id);
    return h("li", null, h("button", { type: "button", class: "ability-row", onclick: () => explainAbility(id) },
      ico(abilityGlyph(a)), h("span", null, h("b", { text: a.name }), h("small", { text: a.text })), h("span", { class: "tag", text: tag || usesText(a) })));
  };
  const traitTag = (id) => (abilityOf(id).action === "none" ? "Trait" : undefined);
  let recentre = null;
  const card = h("div", { class: "maker-card" });

  // ------------------------------------------------------------ the steps
  const DARK = [
    "A noise like a plate breaking.",
    "Then nothing, and you in it. You know nine hundred words for morning, and you have never seen one.",
    "There's one thing here. It is small and black and warm, and it beats a little behind where a heart would go.",
    "You can't go anywhere like this. You had better start with something to stand in.",
  ];
  const bonusOf = (s) => Object.entries(s.bonus || {}).map(([k, v]) => (STATS[k] || k) + " " + signed(v)).join(", ");
  const speciesWords = () => { const s = speciesOf(draft.species); return s.name + ". " + s.text + (s.flavor ? " " + s.flavor : ""); };
  const classWords = () => { const c = classOf(draft.cls); return c.name + ". " + c.text; };
  const nameOf = (list, id) => list.find((x) => x.id === id);

  const STEPS = [
    {
      id: "dark", title: "Before", mood: "eerie", place: "void", main: "Take shape", quiet: "Go as Kevin",
      say: () => DARK.join("\n"),
      body: () => DARK.map((t, i) => h("p", { class: "dark-line", style: { "--i": i }, text: t })),
      skip: () => { draft = { ...KEVIN }; show(9); },
    },
    {
      id: "body", title: "Something to stand in", mood: "eerie", place: "void", main: "This one", face: "surprised",
      lede: "Nobody decided this part. You feel about in the dark, and a shape comes up to meet your hands.",
      say: () => speciesWords(),
      body() {
        const wheelOf = wheel({
          id: "species-wheel", label: "Species", items: SPECIES, value: draft.species,
          face: (s) => small(() => pic(draw("portrait", { species: s.id, cls: "linen", seed: "maker", look: s.id === draft.species ? draft.look : KEVIN.look }))),
          onPick: (id) => { draft.species = id; draft.look = { ...KEVIN.look }; paint(); paintFace(); keep(step, draft); tell(speciesWords()); },
        });
        const paint = () => {
          const s = speciesOf(draft.species);
          line.textContent = s.name;
          fill(card,
            h("p", { class: "maker-text", text: s.text }),
            s.flavor ? h("p", { class: "maker-flavor", text: s.flavor }) : null,
            h("p", { class: "maker-bonus", text: bonusOf(s) }),
            h("ul", { class: "ability-rows" }, (s.traits || []).map((id) => abilityRow(id, traitTag(id)))));
        };
        paint();
        recentre = wheelOf;
        return [wheelOf.row, card];
      },
      random() { draft.species = pickOf(SPECIES).id; draft.look = randomLook(draft.species); },
    },
    {
      id: "face", title: "A face to go with it", mood: "wonder", place: "mirror", main: "That's me", face: "neutral",
      lede: "You'll only ever meet it in puddles, and in what other people's faces do. Take your time.",
      say: () => "A face to go with it. You'll only ever meet it in puddles, and in what other people's faces do.",
      body() {
        const may = lookOptions(draft.species);
        line.textContent = speciesOf(draft.species).name;
        const set = (part) => (id) => { draft.look = { ...draft.look, [part]: Number(id) }; paintFace(); keep(step, draft); if (part !== "style" && part !== "beard") for (const box of page.querySelectorAll(".tile-face")) if (box.paint && box.firstChild) box.paint(); };
        const colours = (part, label, list, names) => (list.length > 1 ? [h("h2", { class: "maker-h", text: label }), options({ label, className: "swatches", value: draft.look[part] ?? 0, onPick: set(part), items: list.map((c, i) => ({ id: i, label: names + " " + (i + 1), style: { "--c": c } })) })] : []);
        const cuts = (part, label, list) => (list.length > 1 ? [h("h2", { class: "maker-h", text: label }), options({ label, className: "cuts", value: draft.look[part] ?? 0, onPick: set(part), items: list.map((c, i) => ({ id: i, label: c || "none", body: small(() => pic(draw("portrait", { species: draft.species, cls: "linen", seed: "maker", look: { ...draft.look, [part]: i } }))) })) })] : []);
        const skin = SKIN_WORD[draft.species] || "Skin";
        return [colours("skin", skin, may.skin, skin), cuts("style", "Hair", may.style), colours("hair", draft.species === "thornling" ? "Leaf" : draft.species === "hollowborn" ? "Hood" : "Hair colour", may.hair, "Colour"), colours("eyes", "Eyes", may.eyes, "Eye colour"), cuts("beard", "Beard", may.beard)].flat();
      },
      random() { draft.look = randomLook(draft.species); },
    },
    {
      id: "calling", title: "What your hands know", mood: "wonder", place: "foundry", main: "Let them", face: "determined",
      lede: "They've started without you. You look down and they're busy with something they have plainly done a thousand times.",
      say: () => classWords(),
      body() {
        const wheelOf = wheel({
          id: "class-wheel", label: "Class", items: CLASSES, value: draft.cls,
          face: (c) => { const box = small(() => pic(draw("emblem", c.emblem || c.id))); box.classList.add("tile-emblem"); box.style.setProperty("--tint", c.color || "#ff7a3c"); return box; },
          onPick: (id) => { draft.cls = id; draft.order = null; paint(); paintFace(); keep(step, draft); tell(classWords()); },
        });
        const paint = () => {
          const c = classOf(draft.cls);
          line.textContent = speciesOf(draft.species).name + " " + c.name;
          fill(card,
            h("p", { class: "maker-text", text: c.text }),
            h("p", { class: "maker-bonus", text: [c.role ? c.role[0].toUpperCase() + c.role.slice(1) : "", "Hit die d" + (c.hitDie || 8), "Leans on " + (STATS[c.primary] || "")].filter(Boolean).join(", ") }),
            h("ul", { class: "ability-rows" }, (c.start || []).map((id) => abilityRow(id))));
        };
        paint();
        recentre = wheelOf;
        return [wheelOf.row, card];
      },
      random() { draft.cls = pickOf(CLASSES).id; draft.order = null; },
    },
    {
      id: "scores", title: "The weight of you", mood: "tense", place: "shrine", face: "neutral",
      lede: "This part has always been done with bones. Six throws, four at a time, and the worst of the four doesn't count.",
      say: () => (weighed() ? order().map((k) => STATS[k] + ", " + engine.previewHero(chosen()).stats[k] + ".").join(" ") : "The weight of you. This part has always been done with bones. Six throws, four at a time, and the worst of the four doesn't count."),
      body: () => weighBody(),
      random() { draft.throws = engine.rollScores(newSeed()); draft.thrown = 6; draft.measured = false; draft.order = null; },
      ready: () => weighed(),
    },
    {
      id: "echo", title: "By heart", mood: "wonder", place: "library", main: "I know this one", wants: "Pick one", face: "kind",
      lede: "You know a little of everything. One thing you know all the way through, and you couldn't say who from.",
      say: () => { const e = nameOf(ECHOES, draft.echo); return e ? e.name + ". " + e.text : "By heart. You know a little of everything. One thing you know all the way through, and you couldn't say who from."; },
      body: () => {
        const plain = engine.previewHero({ ...chosen(), echo: "" });
        return [options({ label: "What you know by heart", className: "cards", value: draft.echo, onPick: (id) => { draft.echo = id; picked(); }, items: ECHOES.map((e) => {
          const gains = engine.previewHero({ ...chosen(), echo: e.id }).skills.filter((k) => !plain.skills.includes(k)).map((k) => skillOf(k).name);
          return { id: e.id, body: [ico(e.glyph), h("span", null, h("b", { text: e.name }), h("span", { class: "say-it", text: e.text }), h("small", { text: gains.join(" and ") + ". In your hand: " + e.items.map((i) => itemOf(i.id).name + (i.qty > 1 ? " x" + i.qty : "")).join(", ") + "." }))] };
        }) })];
      },
      random() { draft.echo = pickOf(ECHOES).id; },
      ready: () => !!draft.echo,
    },
    {
      id: "vow", title: "A promise", mood: "sorrow", place: "chapel", face: "determined",
      lede: "Nobody is here to ask you for one. That may never be true again.",
      say: () => draft.vow || "A promise. Nobody is here to ask you for one. That may never be true again.",
      body() {
        const own = h("textarea", { class: "field vow-own", id: "vow-own", rows: "2", maxlength: String(VOW_MAX), placeholder: "Or say it in your own words", "aria-label": "A promise in your own words", enterkeyhint: "done" });
        const mine = draft.vow && !VOWS.includes(draft.vow);
        if (mine) own.value = draft.vow;
        const list = options({ label: "Promises", className: "cards vows", value: VOWS.indexOf(draft.vow), onPick: (i) => { draft.vow = draft.vow === VOWS[i] ? "" : VOWS[i]; own.value = ""; if (!draft.vow) unmark(); else sfx("brand"); picked(); }, items: VOWS.map((v, i) => ({ id: i, body: h("span", { class: "say-it", text: v }) })) });
        const unmark = () => { for (const b of list.children) b.setAttribute("aria-checked", "false"); };
        own.addEventListener("input", () => { draft.vow = own.value.trim(); unmark(); foot(); keep(step, draft); });
        own.addEventListener("keydown", (event) => { if (event.key === "Enter") { event.preventDefault(); own.blur(); } });
        return [list, own, h("p", { class: "note", text: "There's no number beside this one, and no rule will make you keep it. The story will remember that you said it." })];
      },
      random() { draft.vow = pickOf(VOWS); },
      label: () => (draft.vow ? "Swear it" : "Promise nothing"),
    },
    {
      id: "flaw", title: "And the crack in it", mood: "sorrow", place: "mirror", main: "That's the one", wants: "Pick one", face: "worried",
      lede: "Everything made by hand has one. You may as well know where yours is.",
      say: () => { const f = nameOf(FLAWS, draft.flaw); return f ? f.name + ". " + f.text : "And the crack in it. Everything made by hand has one. You may as well know where yours is."; },
      body: () => [options({ label: "Your fault", className: "cards", value: draft.flaw, onPick: (id) => { draft.flaw = id; picked(); }, items: FLAWS.map((f) => ({ id: f.id, body: h("span", null, h("b", { text: f.name }), h("span", { class: "say-it", text: f.text })) })) }), h("p", { class: "note", text: "No numbers here either. People will notice." })],
      random() { draft.flaw = pickOf(FLAWS).id; },
      ready: () => !!draft.flaw,
    },
    {
      id: "name", title: "A word to answer to", mood: "wonder", place: "road", main: "Answer to it", face: "neutral",
      lede: "It ought to be short enough to shout.",
      say: () => "A word to answer to. " + (draft.name || "Kevin") + "?",
      body() {
        const name = h("input", { type: "text", id: "hero-name", class: "field maker-name", maxlength: "24", value: draft.name, autocomplete: "off", autocapitalize: "words", spellcheck: "false", "aria-label": "Your name", enterkeyhint: "done", placeholder: "Kevin" });
        name.addEventListener("input", () => { draft.name = name.value; keep(step, draft); });
        name.addEventListener("keydown", (event) => { if (event.key === "Enter") name.blur(); });
        name.addEventListener("focus", () => name.select());
        const others = [...NAMES].sort(() => Math.random() - 0.5).filter((n) => n !== draft.name).slice(0, 5);
        const oath = toggle("Iron oath", "One life. If you fall for good, this journey ends and the brand does not bring you back.", draft.hardcore, (v) => { draft.hardcore = v; keep(step, draft); });
        oath.classList.add("iron");
        return [name, h("div", { class: "names" }, others.map((n) => h("button", { type: "button", class: "btn btn-small", text: n, onclick: () => { sfx("tick"); draft.name = name.value = n; keep(step, draft); } }))), oath];
      },
      random() { draft.name = pickOf(NAMES); },
    },
    {
      id: "sheet", title: "There you are", mood: "triumph", place: "crossroads", main: "Open your eyes", quiet: "Go back", face: "kind",
      lede: "You won't remember any of this. It will all still be true.",
      say: () => { const w = chosen(); const e = nameOf(ECHOES, w.echo); const f = nameOf(FLAWS, w.flaw); return [w.name + ". " + speciesOf(w.species).name + " " + classOf(w.cls).name + ".", e ? "You know this by heart: " + e.name + "." : "", w.vow ? "You promised: " + w.vow : "", f ? f.name + "." : "", "You won't remember any of this. It will all still be true."].filter(Boolean).join("\n"); },
      body: () => [characterSheet(engine.previewHero(chosen()), draft.hardcore)],
      skip: () => show(8),
    },
  ];
  function randomLook(species) {
    const may = lookOptions(species);
    const any = (list) => (list.length ? Math.floor(Math.random() * list.length) : 0);
    return { skin: any(may.skin), hair: any(may.hair), style: any(may.style), eyes: any(may.eyes), beard: Math.random() < 0.35 ? any(may.beard) : 0 };
  }
  function picked() { foot(); keep(step, draft); tell(STEPS[step].say()); }

  // ------------------------------------------------------------ the bones
  function weighBody() {
    const thrown = h("div", { class: "thrown", "aria-label": "Your throws" });
    const rows = h("div", { class: "weights" });
    const extras = h("div", { class: "weigh-extras" });
    let held = null;
    const paint = () => {
      const done = weighed();
      tray.hidden = done;
      face.classList.toggle("aside", !done);
      thrown.hidden = done;
      thrown.replaceChildren(...[0, 1, 2, 3, 4, 5].map((i) => h("span", { class: "throw" + (draft.throws && i < draft.thrown ? " has" : "") }, h("b", { text: draft.throws && i < draft.thrown ? draft.throws[i].total : "" }))));
      line.textContent = done ? speciesOf(draft.species).name + " " + classOf(draft.cls).name : "";
      rows.replaceChildren();
      extras.replaceChildren();
      if (done) {
        const hero = engine.previewHero(chosen());
        const base = scores();
        for (const k of STAT_IDS) {
          const extra = hero.stats[k] - base[k];
          rows.append(h("button", { type: "button", class: "weight" + (held === k ? " held" : "") + (k === classOf(draft.cls).primary ? " leans" : ""), dataset: { stat: k }, "aria-pressed": String(held === k), onclick: () => trade(k) },
            h("span", null, h("b", { text: STATS[k] }), h("small", { text: MEANS[k] })),
            h("em", { text: extra ? signed(extra) : "" }),
            h("span", { class: "weight-n", text: hero.stats[k] }),
            h("span", { class: "weight-mod", text: signed(Math.floor((hero.stats[k] - 10) / 2)) })));
        }
        const settle = (patch) => () => { sfx("tick"); Object.assign(draft, { order: null }, patch); held = null; keep(step, draft); paint(); foot(); };
        const small = (id, text, patch) => h("button", { type: "button", class: "btn btn-small", id, onclick: settle(patch) }, ico("dice"), text);
        if (draft.measured && draft.throws) extras.append(small("keep-bones", "Keep what you threw: " + draft.throws.map((t) => t.total).sort((a, b) => b - a).join(", "), { measured: false }));
        else if (draft.measured) extras.append(small("throw-again", "Throw the bones instead", { measured: false, thrown: 0 }));
        else if (!draft.again) extras.append(small("throw-again", "Throw all six again, once", { throws: null, thrown: 0, again: true }));
        if (!draft.measured) extras.append(measure());
      } else if (!draft.throws) extras.append(measure());
      hint.textContent = done ? (held ? "Now tap the one to trade it with." : "Tap two to trade them. " + classOf(draft.cls).name + "s lean on " + STATS[classOf(draft.cls).primary] + ".") : draft.thrown ? "" : "A hopeless hand is thrown back. That's the old rule too.";
    };
    const measure = () => h("button", { type: "button", class: "btn btn-small", id: "measure", onclick: () => { sfx("tick"); draft.measured = true; draft.order = null; held = null; keep(step, draft); paint(); foot(); } }, "Take the old measure: " + engine.STANDARD.join(", "));
    const hint = h("p", { class: "note", role: "status" });
    const trade = (k) => {
      sfx("tick");
      if (held && held !== k) { const o = order(); const a = o.indexOf(held); const b = o.indexOf(k); [o[a], o[b]] = [o[b], o[a]]; draft.order = o; held = null; keep(step, draft); } else held = held === k ? null : k;
      paint();
      const same = rows.querySelector('[data-stat="' + k + '"]');
      if (same) same.focus({ preventScroll: true });
    };
    weighBody.paint = paint;
    if (!bones) { bones = createBones(); tray.append(bones.node); }
    if (!weighed()) bones.rest();
    paint();
    return [thrown, hint, rows, extras];
  }
  async function throwBones(all) {
    if (throwing) return;
    throwing = true;
    main.disabled = quiet.disabled = true;
    if (!draft.throws) { draft.throws = engine.rollScores(newSeed()); draft.thrown = 0; }
    try {
      do {
        const t = draft.throws[draft.thrown];
        sfx("roll");
        buzz(12);
        await bones.cast(t, { quick: all || isCalm() });
        draft.thrown++;
        announce("Throw " + draft.thrown + ": " + t.dice.join(", ") + ". " + t.total + ".");
        sfx(t.total >= 16 ? "success" : "coin");
        buzz(t.total >= 16 ? [14, 40, 24] : 8);
        keep(step, draft);
        if (!node.isConnected || STEPS[step].id !== "scores") return;
        if (draft.thrown < 6) weighBody.paint();
        await wait(isCalm() ? 0 : draft.thrown === 6 ? 900 : all ? 160 : 0);
      } while (all && draft.thrown < 6);
      if (draft.thrown >= 6 && node.isConnected && STEPS[step].id === "scores") { sfx("item"); weighBody.paint(); }
    } finally { throwing = false; main.disabled = quiet.disabled = false; foot(); }
  }

  // ------------------------------------------------------------ moving through it
  function foot() {
    const at = STEPS[step];
    const ready = !at.ready || at.ready();
    if (at.id === "scores" && !ready) {
      main.textContent = draft.thrown ? "Throw " + (draft.thrown + 1) + " of 6" : "Throw the bones";
      quiet.textContent = "All at once";
      main.removeAttribute("aria-disabled");
      return;
    }
    main.textContent = at.label ? at.label() : ready ? at.main || "That's my weight" : at.wants;
    if (ready) main.removeAttribute("aria-disabled"); else main.setAttribute("aria-disabled", "true");
    quiet.textContent = at.quiet || "Let fate finish";
  }
  function show(next) {
    const first = !node.isConnected;
    step = next;
    draft.reached = Math.max(draft.reached || 0, step);
    const at = STEPS[step];
    clearTimeout(speakLater);
    node.dataset.step = at.id;
    recentre = null;
    tray.hidden = true;
    face.classList.remove("aside");
    line.textContent = "";
    chance.hidden = !at.random;
    trail.replaceChildren(...STEPS.slice(1, 9).map((s, i) => h("i", { class: i + 1 < step ? "done" : i + 1 === step ? "now" : "" })));
    trail.setAttribute("aria-label", step ? "Step " + Math.min(step, 8) + " of 8" : "The beginning");
    const scene = pic(draw("backdrop", at.place, { threat: 12, seed: "maker" }), "maker-place");
    const old = back.lastElementChild;
    back.replaceChildren(...(old && !isCalm() ? [old] : []), scene);
    if (old && !isCalm()) setTimeout(() => old.remove(), 900);
    const title = h("h1", { class: "maker-title", text: at.title, tabindex: "-1", "data-focus": true });
    page.replaceChildren(h("div", { class: "maker-step" }, title, at.lede ? h("p", { class: "maker-lede", text: at.lede }) : null, at.body()));
    if (step > 0) paintFace();
    foot();
    audio.mood(at.mood);
    scroll.scrollTop = 0;
    page.scrollTop = 0;
    keep(step, draft);
    if (!first) {
      title.focus({ preventScroll: true });
      if (at.id === "sheet") { sfx("levelup"); buzz([20, 40, 20, 40, 60]); }
      const words = at.lede ? at.title + ". " + at.lede : at.say();
      announce(words);
      narrateAloud(at.id === "sheet" ? at.say() : words);
    }
    if (recentre) requestAnimationFrame(() => recentre && recentre.center(false));
  }
  function surprise() {
    if (throwing) return;
    STEPS[step].random();
    sfx("roll");
    buzz(12);
    const y = scroll.scrollTop;
    show(step);
    scroll.scrollTop = y;
  }
  quiet.addEventListener("click", () => {
    const at = STEPS[step];
    sfx("page");
    if (at.skip) return at.skip();
    if (at.id === "scores" && !weighed()) return void throwBones(true);
    // Fate settles whatever has not been settled, from here on.
    for (let i = step; i < 9; i++) {
      const s = STEPS[i];
      const settled = s.ready ? s.ready() : i <= Math.max(step, draft.reached) || s.id === "name";
      if (s.random && !settled) s.random();
    }
    show(9);
  });
  main.addEventListener("click", async () => {
    audio.unlock();
    const at = STEPS[step];
    if (at.id === "scores" && !weighed()) return void throwBones(false);
    if (at.ready && !at.ready()) { announce("Pick one first."); page.querySelector(".option")?.focus(); return; }
    if (step < 9) { sfx(at.id === "vow" && draft.vow ? "brand" : "page"); buzz(8); show(step + 1); return; }
    if (app.busy) return;
    app.busy = true;
    main.disabled = true;
    try {
      sfx("page");
      node.classList.add("waking");
      await wait(isCalm() ? 0 : 700);
      await beginGame(chosen());
      forget();
    } catch (error) { report(error, "The game could not begin. Try again."); main.disabled = false; node.classList.remove("waking"); }
    finally { app.busy = false; }
  });

  scroll.addEventListener("scroll", () => node.classList.toggle("scrolled", scroll.scrollTop > 40), { passive: true });

  // A swipe on the figure itself turns to the next one.
  let from = null;
  stage.addEventListener("pointerdown", (event) => { from = event.clientX; });
  stage.addEventListener("pointerup", (event) => {
    const moved = from === null ? 0 : event.clientX - from;
    from = null;
    if (recentre && Math.abs(moved) > 40) recentre.turn(moved < 0 ? 1 : -1);
  });

  const resized = () => { if (recentre) recentre.center(false); };
  addEventListener("resize", resized);
  app.leave = () => { removeEventListener("resize", resized); clearTimeout(speakLater); if (lazy) lazy.disconnect(); };
  show(step);
  requestAnimationFrame(() => { if (step === 0 && node.isConnected) narrateAloud(STEPS[0].say()); });
  return node;
}

/** The finished sheet, laid out the way they always have been. */
export function characterSheet(hero, hardcore) {
  const s = speciesOf(hero.species);
  const c = classOf(hero.cls);
  const d = engine.derived(hero);
  const echo = ECHOES.find((e) => e.id === hero.echo);
  const flaw = FLAWS.find((f) => f.id === hero.flaw);
  const box = (label, value, cls = "") => h("div", { class: "cs-box " + cls }, h("b", { text: value }), h("span", { text: label }));
  const part = (label, ...kids) => h("section", { class: "cs-part" }, h("h2", { text: label }), kids);
  return h("article", { class: "cs", "aria-label": "Character sheet" },
    h("header", { class: "cs-top" },
      h("span", { class: "cs-face" }, pic(draw("portrait", { species: hero.species, cls: hero.cls, seed: "maker", look: hero.look, expression: "kind" }))),
      h("div", null, h("p", { class: "cs-name", text: hero.name }), h("p", { class: "cs-kind", text: s.name + " " + c.name }), h("p", { class: "cs-kind", text: "Level 1" + (hardcore ? ", iron oath" : "") }))),
    h("div", { class: "cs-stats" }, STAT_IDS.map((k) => h("div", { class: "cs-stat" }, h("span", { text: STATS[k] }), h("b", { text: signed(d.mods[k]) }), h("i", { text: hero.stats[k] })))),
    h("div", { class: "cs-row" }, box("Health", hero.maxHp), box("Armour", d.ac), box("To hit", signed(d.attack)), box("Hit die", "d" + (c.hitDie || 8))),
    hero.vow ? h("blockquote", { class: "cs-vow", text: hero.vow }) : null,
    echo || flaw ? h("div", { class: "cs-two" }, echo ? part("By heart", h("p", { text: echo.name })) : null, flaw ? part("The crack", h("p", { text: flaw.name })) : null) : null,
    part("Trained in", h("p", { text: hero.skills.map((k) => skillOf(k).name).join(", ") })),
    part("Can do", h("ul", null, hero.abilities.map((id) => h("li", null, h("button", { type: "button", class: "cs-can", onclick: () => explainAbility(id) }, ico(abilityGlyph(abilityOf(id))), h("span", { text: abilityOf(id).name })))))),
    part("Carries", h("p", { text: hero.items.map((i) => itemOf(i.id).name + (i.qty > 1 ? " x" + i.qty : "")).join(", ") + ", and " + hero.gold + " gold" })));
}
