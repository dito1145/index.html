// The Vale as a grid of hexes: what the ground is, where each scene happens, and who is usually found where.
// Rows are offset: odd rows sit half a hex to the right. Nothing here is saved; it is all worked out from the state.

const ROWS = [
  "~~~~.^^^^.aaa",
  "~~~~..^^..aaa",
  "~~~~..=...aaa",
  "~~~...=..aaaa",
  "~~~...==..aaa",
  "~~~..ttt..aaa",
  "..====t=====.",
  "...tttttt....",
  "....ttttt.ff.",
  ".f....====fff",
  "fff...=...fff",
  ".f....=....f.",
  ".....ppppp...",
  "....pppppp...",
];
const KINDS = { ".": "moor", "^": "stone", "~": "water", a: "ash", f: "wood", p: "paper", t: "town", "=": "road" };
export const COLS = ROWS[0].length;
export const DEPTH = ROWS.length;
export const ground = (col, row) => KINDS[ROWS[row]?.[col]] ?? null;

// Each name is written on open ground, away from anywhere people stand.
export const LANDS = {
  hub: { name: "Ashveil", at: [2, 8] }, cinder: { name: "Emberfall", at: [11, 7] }, drowned: { name: "Orrin's Lake", at: [2, 4] },
  hollow: { name: "The Quiet Library", at: [6, 11] }, finale: { name: "The Spire", at: [6, 2] },
};

export const PLACES = {
  crossroads: { name: "The Crossroads", at: [6, 9], land: "hub" },
  square: { name: "Ashveil Square", at: [6, 7], land: "hub" },
  inn: { name: "The Lantern and Last", at: [4, 7], land: "hub" },
  market: { name: "Market Row", at: [8, 7], land: "hub" },
  chapel: { name: "The Chapel", at: [5, 5], land: "hub" },
  infirmary: { name: "The Infirmary", at: [7, 5], land: "hub" },
  roads: { name: "The Near Roads", at: [8, 9], land: "hub" },
  bridge: { name: "Nessel Bridge", at: [3, 6], land: "hub" },
  wood: { name: "The Burned Wood", at: [11, 9], land: "hub" },
  lastroad: { name: "The Last Road", at: [6, 3], land: "hub" },
  slagroad: { name: "The Slag Road", at: [10, 6], land: "cinder" },
  gate: { name: "The Works Gate", at: [10, 4], land: "cinder" },
  row: { name: "Foundry Row", at: [12, 5], land: "cinder" },
  counting: { name: "The Counting House", at: [12, 3], land: "cinder" },
  works: { name: "The Furnace Floor", at: [10, 2], land: "cinder" },
  tunnels: { name: "The Slag Tunnels", at: [12, 1], land: "cinder" },
  shore: { name: "Upper Orrin", at: [2, 5], land: "drowned" },
  under: { name: "Saint Orrin's, Below", at: [1, 3], land: "drowned" },
  vestry: { name: "The Drowned Chapel", at: [0, 1], land: "drowned" },
  bell: { name: "The Bell Tower", at: [2, 1], land: "drowned" },
  library: { name: "The Reading Room", at: [6, 12], land: "hollow" },
  stacks: { name: "The Stacks", at: [8, 12], land: "hollow" },
  round: { name: "The Round Room", at: [5, 13], land: "hollow" },
  spire: { name: "The Foot of the Spire", at: [6, 1], land: "finale" },
  throne: { name: "The Top of the Spire", at: [7, 0], land: "finale" },
};

// Where a scene is, from its region and its picture. The exceptions are named one by one.
const BY_PICTURE = {
  hub: { crossroads: "crossroads", town: "square", tavern: "inn", dawn: "inn", throne: "inn", market: "market", chapel: "chapel", road: "roads", forest: "wood" },
  cinder: { foundry: "works", lava: "tunnels", road: "slagroad", town: "row", tavern: "counting", tower: "works", dawn: "row" },
  drowned: { lake: "shore", town: "shore", dawn: "shore", underwater: "under", chapel: "vestry", crypt: "vestry", tower: "bell" },
  hollow: { library: "library", archive: "stacks", mirror: "round" },
  finale: { tower: "spire", library: "spire", archive: "spire", throne: "throne", dawn: "crossroads", town: "square", tavern: "inn", market: "market", crossroads: "crossroads", road: "roads" },
};
const BY_SCENE = {
  "hub.coat": "crossroads", "hub.infirmary": "infirmary", "hub.crows_grave": "chapel", "hub.last_road": "lastroad",
  "hub.job_toll": "bridge", "hub.toll_fight": "bridge", "hub.toll_books": "bridge",
  "cinder.arrive": "gate", "cinder.picket": "gate", "cinder.yard": "gate", "cinder.gate_held": "gate",
  "drowned.sluice": "shore",
};
export function placeOf(scene) {
  if (!scene) return "crossroads";
  return BY_SCENE[scene.id] ?? BY_PICTURE[scene.region]?.[scene.backdrop] ?? "crossroads";
}

// Where to find people when they are not in front of you.
const HOMES = {
  mira: "inn", sable: "inn", corrigan: "inn", tamsin: "square", garrick: "square", odalys: "square", oren: "chapel", fen: "infirmary",
  hespa: "market", bram: "market", hunter: "roads", pip: "roads",
  isolde: "works", dunstan: "gate", vast: "counting", ottiline: "counting",
  edda: "shore", halloran: "shore", bream: "shore", bryn: "shore", hob: "under", wren: "vestry", bellringer: "bell",
  porter: "library", juniper: "library", amory: "library", archivist: "round", vaelor: "throne",
};
// Not to be found any more once one of these is true.
const GONE = {
  vast: ["cinder_vast_dead", "cinder_vast_jailed"],
  wren: ["wren_released"], hob: ["wren_released"], bellringer: ["wren_released"],
};

const near = ([col, row]) => (row % 2
  ? [[col + 1, row], [col, row + 1], [col + 1, row - 1], [col - 1, row], [col + 1, row + 1], [col, row - 1]]
  : [[col + 1, row], [col - 1, row + 1], [col, row - 1], [col - 1, row], [col, row + 1], [col - 1, row - 1]]
).filter(([c, r]) => ground(c, r));
const key = (at) => at.join();

/**
 * Everything the map shows for a state: { here, places: Set, people: [{ id, place, at, near }], lit: Set of "col,row" }.
 * sceneOf(id) gives a scene. People show once you have met them, and places once you have been there.
 */
export function survey(state, sceneOf) {
  const now = sceneOf(state.scene);
  const here = placeOf(now);
  const been = Object.keys(state.visited || {}).map(sceneOf).filter(Boolean);
  const places = new Set([here, ...been.map(placeOf)]);
  const flags = state.flags || {};
  const company = state.companions || [];

  const met = new Set([...company, ...Object.keys(state.approval || {})]);
  for (const scene of been) if (scene.speaker && scene.speaker !== "vaelor") met.add(scene.speaker);
  // He talks to you from the first hour, but he is only somewhere once you have gone to him.
  if (been.some((scene) => placeOf(scene) === "throne" && scene.region === "finale")) met.add("vaelor"); else met.delete("vaelor");

  const found = [];
  for (const id of met) {
    const beside = company.includes(id) || (now?.speaker === id && (id !== "vaelor" || here === "throne"));
    if (!beside && (!Object.hasOwn(HOMES, id) || (GONE[id] || []).some((f) => flags[f]))) continue;
    found.push({ id, place: beside ? here : HOMES[id], near: beside });
  }
  found.sort((a, b) => b.near - a.near || (b.id === state.active) - (a.id === state.active));

  // One to a hex. Whoever does not fit stands next door, never on another place's hex.
  const reserved = new Set(Object.values(PLACES).map((p) => key(p.at)));
  const taken = new Set([key(PLACES[here].at)]);
  const people = [];
  for (const one of found) {
    const home = PLACES[one.place].at;
    const ring = near(home);
    const seat = [home, ...ring, ...ring.flatMap(near)].find((at) => !taken.has(key(at)) && (at === home || !reserved.has(key(at))));
    if (!seat) continue;
    taken.add(key(seat));
    people.push({ ...one, at: seat });
  }

  const lit = new Set();
  for (const id of places) for (const at of [PLACES[id].at, ...near(PLACES[id].at)]) lit.add(key(at));
  for (const one of people) if (places.has(one.place)) lit.add(key(one.at));
  return { here, places, people: people.filter((one) => places.has(one.place)), lit };
}
