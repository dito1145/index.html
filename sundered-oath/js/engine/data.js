// The content registry. js/engine.js fills it from the real files; tests fill it from fixtures.
import { isObj, arr, num } from "./util.js";

export const db = {
  species: new Map(),
  classes: new Map(),
  abilities: new Map(),
  enemies: new Map(),
  items: new Map(),
  npcs: new Map(),
  companions: new Map(),
  skills: new Map(),
  echoes: new Map(),
  flaws: new Map(),
  scenes: new Map(),
  storyQuests: new Set(),
  learnedAt: new Map(), // ability id -> the first level any class can have it
};

const SLOTS = {
  SPECIES: "species",
  CLASSES: "classes",
  ABILITIES: "abilities",
  ENEMIES: "enemies",
  ITEMS: "items",
  NPCS: "npcs",
  COMPANIONS: "companions",
  SKILLS: "skills",
  ECHOES: "echoes",
  FLAWS: "flaws",
  SCENES: "scenes",
};

// useData({SPECIES, CLASSES, ...}): arrays of {id} or objects keyed by id. Only the parts given are replaced.
export function useData(data) {
  if (!isObj(data)) return;
  for (const [name, slot] of Object.entries(SLOTS)) {
    if (data[name] !== undefined) db[slot] = index(data[name]);
  }
  if (data.CLASSES !== undefined) db.learnedAt = learnLevels(db.classes);
  if (data.SCENES !== undefined) db.storyQuests = questIds(db.scenes);
}

function learnLevels(classes) {
  const at = new Map();
  for (const c of classes.values()) {
    for (const id of arr(c.start)) at.set(id, 1);
    for (const [level, ids] of Object.entries(isObj(c.choices) ? c.choices : {})) {
      for (const id of arr(ids)) at.set(id, Math.min(num(Number(level), 1), at.get(id) || 10));
    }
  }
  return at;
}

// Wards and slow healing grow a little for each level past the one that first offers the ability.
export const grown = (id, value, level) => Math.round(value * (1 + BAL.wardGrowth * Math.max(0, level - (db.learnedAt.get(id) || 1))));

function index(list) {
  const map = new Map();
  if (Array.isArray(list)) {
    for (const x of list) if (isObj(x) && typeof x.id === "string") map.set(x.id, x);
  } else if (isObj(list)) {
    for (const [id, x] of Object.entries(list)) {
      if (isObj(x)) map.set(id, x.id === id ? x : { ...x, id });
      else if (typeof x === "string") map.set(id, { id, name: x });
    }
  }
  return map;
}

// Quests the story itself uses. The live DM may not touch these.
function questIds(scenes) {
  const ids = new Set();
  const walk = (v) => {
    if (Array.isArray(v)) v.forEach(walk);
    else if (isObj(v)) {
      if (Array.isArray(v.quest) && typeof v.quest[0] === "string") ids.add(v.quest[0]);
      Object.values(v).forEach(walk);
    }
  };
  for (const s of scenes.values()) walk(s);
  return ids;
}

export const STATS = ["str", "dex", "con", "int", "wis", "cha"];
export const STAT_NAMES = {
  str: "Strength", dex: "Dexterity", con: "Constitution", int: "Intelligence", wis: "Wisdom", cha: "Charisma",
};
export const SKILL_STAT = {
  athletics: "str",
  acrobatics: "dex", stealth: "dex", sleight: "dex",
  arcana: "int", history: "int", investigation: "int", nature: "int", religion: "int",
  insight: "wis", medicine: "wis", perception: "wis", survival: "wis", animal: "wis",
  deception: "cha", intimidation: "cha", performance: "cha", persuasion: "cha",
};
export const DAMAGE_TYPES = [
  "slash", "pierce", "blunt", "fire", "cold", "bolt", "poison", "acid", "radiant", "shadow", "mind", "force", "thunder",
];
export const APPROACHES = ["honest", "pull", "force", "sneak", "mind", "skill"];
export const SHARD_IDS = ["cinder", "drowned", "hollow"];
export const RESOLVED = ["destroyed", "claimed", "bargained"];

// good = a boon to whoever carries it. Boons count down at the start of the bearer's turn, banes at the end.
export const COND = {
  burning: { name: "Burning", good: false, dot: "1d6", type: "fire" },
  poisoned: { name: "Poisoned", good: false, dot: "1d4", type: "poison" },
  stunned: { name: "Stunned", good: false },
  frightened: { name: "Frightened", good: false },
  weakened: { name: "Weakened", good: false },
  marked: { name: "Marked", good: false },
  slowed: { name: "Slowed", good: false },
  shielded: { name: "Shielded", good: true },
  blessed: { name: "Blessed", good: true },
  hasted: { name: "Hasted", good: true },
  hidden: { name: "Hidden", good: true },
  regen: { name: "Regenerating", good: true },
  warded: { name: "Warded", good: true },
};

// XP needed for levels 1 to 10.
export const XP = [0, 100, 250, 450, 700, 1000, 1350, 1750, 2200, 2700];
export const MAX_LEVEL = 10;
export const profAt = (level) => (level >= 9 ? 4 : level >= 5 ? 3 : 2);

// Balance knobs. Everything the bots tune lives here.
export const BAL = {
  hpBase: 6, // flat hit points every hero gets at level 1
  // What a typical hero can take and deal at levels 1 to 10. A foe is stretched or shrunk from its own level
  // to the hero's along these curves, so a fight means the same thing whichever region comes first.
  heroHp: [16, 23, 30, 37, 47, 56, 65, 74, 84, 95],
  heroDmg: [7.5, 8.5, 9.6, 10.8, 14, 16, 18, 20.5, 25, 29],
  aim: 2, // added to every foe's attack bonus: steadier, smaller hits make for fairer fights than rare huge ones
  bossHp: 0.57,
  bossDmg: 1.1,
  // One hero against several: each foe's share of its hp and damage, by how many stand together.
  crowdHp: [1, 1.12, 0.78, 0.6, 0.5, 0.44, 0.4],
  crowdDmg: [1, 1.45, 0.92, 0.72, 0.6, 0.52, 0.46],
  vulnerable: 1.5,
  wardGrowth: 0.1,
};

export function skillName(id) {
  const s = db.skills.get(id);
  if (s && typeof s.name === "string") return s.name;
  if (STAT_NAMES[id]) return STAT_NAMES[id];
  if (id === "sleight") return "Sleight of hand";
  if (id === "animal") return "Animal handling";
  return typeof id === "string" && id ? id[0].toUpperCase() + id.slice(1) : "Check";
}

// Dice after level scaling, for an ability's damage, heal or sneak.
export function scaled(ability, base, level) {
  let best = base;
  let at = 0;
  for (const s of arr(ability && ability.scale)) {
    if (isObj(s) && num(s.level) <= level && num(s.level) >= at && s.dice) {
      best = s.dice;
      at = num(s.level);
    }
  }
  return best;
}
