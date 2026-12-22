// Making a hero: two swipe wheels, a live portrait, and nothing hidden behind a second page.
import { app, engine, SPECIES, CLASSES, speciesOf, classOf, abilityOf, draw, ico, sfx, buzz, go, report, audio, skillOf } from "./core.js";
import { h, pic, signed } from "./dom.js";
import { STATS, abilityGlyph, explainAbility, usesText, vital } from "./info.js";
import { toggle } from "./settings.js";
import { beginGame } from "./title.js";

const DRAFT = { name: "Claude", species: "wakened", cls: "oathbinder", hardcore: false, seed: "claude" };
let draft = { ...DRAFT };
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
  return { row, center, set(next) { if (next !== current) { current = next; mark(); } center(true); } };
}

export function createScreen() {
  audio.mood("wonder");
  const face = h("div", { class: "maker-face" });
  const headline = h("p", { class: "maker-line" });
  const speciesCard = h("div", { class: "maker-card" });
  const classCard = h("div", { class: "maker-card" });
  const sheetBox = h("div", { class: "maker-sheet" });
  const name = h("input", { type: "text", id: "hero-name", class: "field maker-name", maxlength: "24", value: draft.name, autocomplete: "off", autocapitalize: "words", spellcheck: "false", "aria-label": "Your name", enterkeyhint: "done" });
  name.addEventListener("input", () => { draft.name = name.value; });
  name.addEventListener("keydown", (event) => { if (event.key === "Enter") name.blur(); });

  // Small faces are drawn when they are about to be seen: forty portraits at once is a slow start.
  const lazy = "IntersectionObserver" in globalThis
    ? new IntersectionObserver((entries) => {
      for (const entry of entries) if (entry.isIntersecting) { lazy.unobserve(entry.target); entry.target.paint(); }
    }, { rootMargin: "120px" }) : null;
  const small = (paint) => {
    const box = h("span", { class: "tile-face" });
    box.paint = () => box.replaceChildren(paint());
    if (lazy) lazy.observe(box); else box.paint();
    return box;
  };

  const speciesWheel = wheel({
    id: "species-wheel", label: "Species", items: SPECIES, value: draft.species,
    face: (s) => small(() => pic(draw("portrait", { species: s.id, cls: draft.cls, seed: draft.seed, expression: "calm" }))),
    onPick: (id) => { draft.species = id; paint(); },
  });
  const classWheel = wheel({
    id: "class-wheel", label: "Class", items: CLASSES, value: draft.cls,
    face: (c) => { const box = small(() => pic(draw("emblem", c.emblem || c.id))); box.classList.add("tile-emblem"); box.style.setProperty("--tint", c.color || "#ff7a3c"); return box; },
    onPick: (id) => { draft.cls = id; paint(); },
  });

  const abilityRow = (id, tag) => {
    const a = abilityOf(id);
    return h("li", null, h("button", { type: "button", class: "ability-row", onclick: () => explainAbility(id) },
      ico(abilityGlyph(a)), h("span", null, h("b", { text: a.name }), h("small", { text: a.text })), h("span", { class: "tag", text: tag || usesText(a) })));
  };

  function paint() {
    const s = speciesOf(draft.species);
    const c = classOf(draft.cls);
    let hero;
    try { hero = engine.previewHero({ name: draft.name || "Claude", species: s.id, cls: c.id }); } catch (_) { hero = { stats: {}, hp: 10, maxHp: 10, abilities: [], skills: [] }; }
    let d = {};
    try { d = engine.derived(hero) || {}; } catch (_) { /* numbers left out */ }
    face.style.setProperty("--tint", c.color || "#ff7a3c");
    face.replaceChildren(pic(draw("portrait", { species: s.id, cls: c.id, seed: draft.seed, expression: "calm" }), "", s.name + " " + c.name));
    headline.textContent = s.name + " " + c.name;
    const bonus = Object.entries(s.bonus || {}).map(([k, v]) => (STATS[k] || k) + " " + signed(v)).join(", ");
    speciesCard.replaceChildren(
      h("p", { class: "maker-text", text: s.text }),
      s.flavor ? h("p", { class: "maker-flavor", text: s.flavor }) : null,
      bonus ? h("p", { class: "maker-bonus", text: bonus }) : null);
    classCard.replaceChildren(
      h("p", { class: "maker-text", text: c.text }),
      h("p", { class: "maker-bonus", text: [c.role ? c.role[0].toUpperCase() + c.role.slice(1) : "", "Hit die d" + (c.hitDie || 8), "Best at " + (STATS[c.primary] || "")].filter(Boolean).join(", ") }));
    const top = Math.max(16, ...Object.values(hero.stats || {}));
    const traits = (s.traits || []).filter((id) => hero.abilities.includes(id));
    const starts = hero.abilities.filter((id) => !traits.includes(id));
    sheetBox.replaceChildren(
      h("div", { class: "vitals" },
        vital("Health", hero.maxHp), vital("Armour", d.ac ?? 10), vital("To hit", signed(d.attack ?? 2))),
      h("div", { class: "stat-bars" }, Object.keys(STATS).map((k) => {
        const v = hero.stats[k] || 10;
        return h("div", { class: "stat-bar" }, h("span", { text: STATS[k] }), h("i", { style: { "--w": Math.round((v / top) * 100) + "%" } }), h("b", { text: v }), h("em", { text: signed(Math.floor((v - 10) / 2)) }));
      })),
      hero.skills && hero.skills.length ? h("p", { class: "note", text: "Trained in " + hero.skills.map((k) => skillOf(k).name.toLowerCase()).join(", ") + "." }) : null,
      h("h3", { class: "sub", text: "You begin with" }),
      h("ul", { class: "ability-rows" }, starts.map((id) => abilityRow(id)), traits.map((id) => abilityRow(id, abilityOf(id).action === "none" ? "Trait" : undefined))));
  }

  const begin = h("button", { type: "button", class: "btn btn-main", id: "begin", text: "Wake up" });
  begin.addEventListener("click", async () => {
    if (app.busy) return;
    app.busy = true;
    begin.disabled = true;
    try {
      audio.unlock();
      sfx("page");
      const chosen = { ...draft, name: (draft.name || "").trim() || "Claude" };
      await beginGame(chosen);
      draft = { ...DRAFT };
    } catch (error) { report(error, "The game could not begin. Try again."); begin.disabled = false; }
    finally { app.busy = false; }
  });
  const surprise = h("button", { type: "button", class: "btn", id: "surprise", onclick: () => {
    draft.species = pickOf(SPECIES).id;
    draft.cls = pickOf(CLASSES).id;
    draft.seed = "s" + Math.floor(Math.random() * 1e6);
    sfx("roll");
    buzz(12);
    speciesWheel.set(draft.species);
    classWheel.set(draft.cls);
    paint();
  } }, ico("dice"), "Surprise me");

  const oath = toggle("Iron oath", "Death is final. If you fall for good, this journey ends and the brand does not bring you back.", draft.hardcore, (v) => { draft.hardcore = v; });
  oath.classList.add("iron");

  paint();
  requestAnimationFrame(() => { speciesWheel.center(false); classWheel.center(false); });
  const resized = () => { speciesWheel.center(false); classWheel.center(false); };
  addEventListener("resize", resized);
  app.leave = () => { removeEventListener("resize", resized); if (lazy) lazy.disconnect(); };

  return h("section", { class: "maker" },
    h("header", { class: "bar" },
      h("button", { type: "button", class: "icon-btn", "aria-label": "Back to the title", onclick: () => go("title") }, ico("back")),
      h("h1", { class: "bar-title", text: "Who wakes up?", tabindex: "-1", "data-focus": true })),
    h("div", { class: "maker-scroll" },
      h("div", { class: "maker-stage" }, pic(draw("backdrop", "crossroads", { threat: 10, seed: "maker" }), "maker-back"), face,
        h("div", { class: "maker-id" }, name, headline)),
      h("div", { class: "maker-pickers" },
        h("h2", { class: "maker-h", id: "sp-h", text: "Species" }), speciesWheel.row, speciesCard,
        h("h2", { class: "maker-h", text: "Class" }), classWheel.row, classCard,
        sheetBox, oath)),
    h("footer", { class: "maker-foot" }, surprise, begin));
}
