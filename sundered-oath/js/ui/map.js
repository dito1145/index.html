// The little round map in the corner, and the whole Vale when it is tapped.
import { app, draw, engine, ico, sfx, npcOf } from "./core.js";
import { h, pic, sheet } from "./dom.js";
import { face } from "./hud.js";
import { moon } from "./glyphs.js";
import { threatWords } from "./info.js";
import { COLS, DEPTH, LANDS, PLACES, ground, placeOf, survey } from "../data/map.js";

const W = Math.sqrt(3); // a hex is this wide when its corner is 1 from its middle
const WIDE = (COLS + 0.5) * W;
const TALL = DEPTH * 1.5 + 0.5;
const middle = ([col, row]) => [(col + 0.5 + (row % 2) / 2) * W, row * 1.5 + 1];
const corners = ([x, y], size) => [[0, -1], [W / 2, -0.5], [W / 2, 0.5], [0, 1], [-W / 2, 0.5], [-W / 2, -0.5]]
  .map(([dx, dy]) => (x + dx * size).toFixed(2) + " " + (y + dy * size).toFixed(2)).join("L");
const hex = (at, size = 0.95) => "M" + corners(middle(at), size) + "Z";

const sceneOf = (id) => engine.db.scenes.get(id);
const look = (state) => survey(state, sceneOf);

/** The ground, one path for each kind so it stays light. */
function groundArt(seen) {
  const paths = {};
  for (let row = 0; row < DEPTH; row++) for (let col = 0; col < COLS; col++) {
    const kind = (seen.lit.has(col + "," + row) ? "lit " : "dim ") + ground(col, row);
    paths[kind] = (paths[kind] || "") + hex([col, row]);
  }
  const spots = Object.entries(PLACES).filter(([id]) => seen.places.has(id));
  return `<svg viewBox="0 0 ${WIDE.toFixed(2)} ${TALL}" xmlns="http://www.w3.org/2000/svg">`
    + Object.entries(paths).map(([kind, d]) => `<path class="hex ${kind}" d="${d}"/>`).join("")
    + spots.map(([, p]) => `<path class="hex-place" d="${hex(p.at, 0.84)}"/>`).join("") + "</svg>";
}

const set = (node, at) => {
  const [x, y] = middle(at);
  node.style.setProperty("--x", (x / WIDE * 100).toFixed(2) + "%");
  node.style.setProperty("--y", (y / TALL * 100).toFixed(2) + "%");
  return node;
};
const token = (one) => set(h("span", { class: "token" + (one.near ? " near" : ""), "data-npc": one.id }, pic(draw("npcPortrait", one.id))), one.at);
const board = (seen) => h("span", { class: "board" }, pic(groundArt(seen), "board-ground"), seen.people.map(token));
const hero = (state) => h("span", { class: "token token-hero" }, face(state.hero, state.id));
const names = (people) => people.map((p) => npcOf(p.id).name);
const listed = (words) => (words.length > 1 ? words.slice(0, -1).join(", ") + " and " + words[words.length - 1] : words[0] || "");

/** The round map. It follows the hero, so moving between places slides the ground underneath. */
export function createMinimap(onOpen) {
  const window_ = h("span", { class: "map-window", "aria-hidden": "true" });
  const late = h("span", { class: "map-moon", "aria-hidden": "true" });
  const node = h("button", { type: "button", class: "hud-map", id: "open-map", "aria-haspopup": "dialog", onclick: () => { sfx("tap"); onOpen(); } }, window_, late);
  let drawn = "";
  let threat = -1;
  function update(state) {
    const seen = look(state);
    const key = JSON.stringify([state.id, seen.here, seen.people, [...seen.places], state.hero.look, state.hero.species, state.hero.cls, state.hero.hp / state.hero.maxHp < 0.35]);
    if (key !== drawn) {
      drawn = key;
      const old = window_.querySelector(".board");
      const from = old && [old.style.getPropertyValue("--x"), old.style.getPropertyValue("--y")];
      const fresh = set(board(seen), PLACES[seen.here].at);
      const to = [fresh.style.getPropertyValue("--x"), fresh.style.getPropertyValue("--y")];
      if (from) { fresh.style.setProperty("--x", from[0]); fresh.style.setProperty("--y", from[1]); }
      window_.replaceChildren(fresh, hero(state));
      if (from) { void fresh.offsetWidth; fresh.style.setProperty("--x", to[0]); fresh.style.setProperty("--y", to[1]); }
      const close = names(seen.people.filter((p) => p.near));
      node.setAttribute("aria-label", "Map. You are at " + PLACES[seen.here].name + (close.length ? ", with " + listed(close) : "") + ".");
    }
    if (threat !== state.threat) { threat = state.threat; late.replaceChildren(pic(moon(threat, "mapmoon"))); }
  }
  return { node, update };
}

/** The whole Vale. onTravel(target) is called when the player picks somewhere they may go. */
export function openMap(onTravel) {
  const state = app.state;
  const seen = look(state);
  let targets = [];
  try { targets = engine.travelTargets(state) || []; } catch (_) { /* no roads from here */ }
  const ways = new Map();
  for (const t of targets) { const id = placeOf(sceneOf(t.id)); if (id !== seen.here && !ways.has(id)) ways.set(id, t); }

  const big = board(seen);
  big.append(set(hero(state), PLACES[seen.here].at));
  for (const [land, { name, at }] of Object.entries(LANDS)) {
    if (Object.entries(PLACES).some(([id, p]) => p.land === land && (seen.places.has(id) || ways.has(id)))) big.append(set(h("span", { class: "land", text: name }), at));
  }

  let box = null;
  const rows = new Map();
  const order = [seen.here, ...[...ways.keys()], ...[...seen.places].filter((id) => id !== seen.here && !ways.has(id))];
  const list = h("ul", { class: "map-places" }, order.map((id) => {
    const folk = seen.people.filter((p) => p.place === id);
    const way = ways.get(id);
    const text = id === seen.here ? "You are here" + (folk.length ? ", with " + listed(names(folk)) : "") : folk.length ? listed(names(folk)) : seen.places.has(id) ? "Nobody you know" : "Not seen yet";
    const row = h("li", { class: "map-place" + (id === seen.here ? " here" : ""), "data-place": id },
      h("div", { class: "map-text" }, h("b", { text: PLACES[id].name }), h("small", { text })),
      way && onTravel ? h("button", { type: "button", class: "btn btn-small", "aria-label": "Go to " + PLACES[id].name, onclick: () => { box.close(); onTravel(way); }, text: "Go" }) : null);
    rows.set(id, row);
    return row;
  }));

  // A tap on the map finds the nearest place in the list.
  big.addEventListener("click", (event) => {
    const r = big.getBoundingClientRect();
    const x = (event.clientX - r.left) / r.width * WIDE;
    const y = (event.clientY - r.top) / r.height * TALL;
    const far = (id) => Math.hypot(middle(PLACES[id].at)[0] - x, middle(PLACES[id].at)[1] - y);
    const nearest = [...rows.keys()].sort((a, b) => far(a) - far(b))[0];
    for (const [id, row] of rows) row.classList.toggle("picked", id === nearest);
    rows.get(nearest).scrollIntoView({ block: "nearest", behavior: "smooth" });
    sfx("tick");
  });

  box = sheet({
    title: "The Vale", className: "sheet-map",
    body: [big, list,
      h("div", { class: "map-late" }, pic(moon(state.threat, "sheetmoon"), "map-late-moon"), h("p", null, h("b", { text: "Blood Eclipse, " + state.threat + " of 100" }), h("small", { text: threatWords(state.threat) }))),
      h("p", { class: "note", text: "People show up once you've met them, at home or wherever you are with them. Dark ground is ground you haven't walked." })],
  });
  return box;
}
