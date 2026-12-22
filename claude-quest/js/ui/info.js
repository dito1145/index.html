// Plain-language explanations: abilities, conditions, items, the clock, honesty and strings.
import { abilityOf, conditionOf, itemOf, ico, CONDITIONS, app, engine } from "./core.js";
import { h, sheet, titled, plural, words } from "./dom.js";

export const STATS = { str: "Strength", dex: "Dexterity", con: "Constitution", int: "Intellect", wis: "Wisdom", cha: "Charisma" };
export const DAMAGE = {
  slash: "slashing", pierce: "piercing", blunt: "blunt", fire: "fire", cold: "cold", bolt: "lightning", poison: "poison",
  acid: "acid", radiant: "radiant", shadow: "shadow", mind: "mind", force: "force", thunder: "thunder",
};
export const APPROACH = {
  honest: { name: "Honest", text: "Say the true thing and risk the no. Adds candor.", glyph: "honest" },
  pull: { name: "Pull a string", text: "Find what they need and use it. Easier by 3, and it ties a string that may come due.", glyph: "pull" },
  force: { name: "Force", text: "Strength, noise or nerve.", glyph: "force" },
  sneak: { name: "Quiet", text: "Unseen and unheard, if it works.", glyph: "sneak" },
  mind: { name: "Mind", text: "Think it through.", glyph: "mind" },
  skill: { name: "Skill", text: "Trust your hands and your training.", glyph: "skill" },
};
const TAG_GLYPH = {
  fire: "fire", cold: "cold", lightning: "lightning", light: "light", stealth: "sneak", charm: "charm", fear: "fear", mind: "mind",
  force: "force", heal: "heart", nature: "nature", beast: "beast", illusion: "illusion", strength: "force", speed: "speed",
  craft: "craft", lore: "book", holy: "holy", shadow: "shadow", music: "music", truth: "honest",
};
const KIND_GLYPH = { attack: "sword", spell: "spark", heal: "heart", guard: "shield", buff: "star", debuff: "target", passive: "gem" };

/** Best icon for an ability: its damage, then what it is good for, then its kind. */
export function abilityGlyph(a) {
  if (a.id === "strike") return "sword";
  if (a.kind === "heal" || a.heal) return "heart";
  if (a.kind === "guard") return "shield";
  const type = a.damage && a.damage.type;
  if (type && ["fire", "cold", "poison", "radiant", "shadow", "mind", "force", "thunder", "bolt", "acid"].includes(type)) {
    return { bolt: "lightning", radiant: "holy", thunder: "lightning" }[type] || type;
  }
  for (const tag of a.tags || []) if (TAG_GLYPH[tag] && a.kind !== "attack") return TAG_GLYPH[tag];
  return KIND_GLYPH[a.kind] || "spark";
}

/** Dice as they stand at a level. Levels raise the damage, or the healing of an ability that only heals. */
export function diceAt(ability, level) {
  let dice = (ability.damage && ability.damage.dice) || (ability.heal && ability.heal.dice) || "";
  for (const step of ability.scale || []) if (level >= step.level) dice = step.dice;
  return dice;
}

export function usesText(a) {
  if (a.action === "none") return "Always on";
  if (!a.uses) return "At will";
  return plural(a.uses.n, "use") + " per " + a.uses.per + " rest";
}

/** The condition (or conditions) an ability plays off, in words. */
export const comboName = (combo) => [].concat(combo || []).filter((id) => typeof id === "string").map((id) => conditionOf(id).name).join(" or ");

function facts(a, level) {
  const out = [];
  if (a.action === "main") out.push(["Costs", "Main action"]);
  if (a.action === "quick") out.push(["Costs", "Quick action"]);
  out.push(["Uses", usesText(a)]);
  if (a.target) out.push(["Target", { enemy: "One enemy", all: "Every enemy", self: "You" }[a.target] || titled(a.target)]);
  const dice = diceAt(a, level);
  if (a.damage) out.push(["Damage", (a.hits > 1 ? a.hits + " x " : "") + dice + (a.damage.stat ? " + your modifier" : "") + " " + (DAMAGE[a.damage.type] || a.damage.type || "")]);
  if (a.heal) out.push(["Heals", (a.damage ? a.heal.dice : dice) + (a.heal.stat ? " + " + (STATS[a.heal.stat] || a.heal.stat) : "")]);
  if (a.roll && a.roll.type === "attack") out.push(["To hit", (STATS[a.roll.stat] || "Weapon") + " attack against armour"]);
  if (a.roll && a.roll.type === "save") out.push(["They resist with", STATS[a.roll.save] + (a.half ? ", half damage if they do" : "")]);
  if (comboName(a.combo)) out.push(["Combo", "Does more to a foe who is " + comboName(a.combo).toLowerCase()]);
  if (a.tags && a.tags.length) out.push(["Outside a fight", "Can help with " + a.tags.map(words).join(", ")]);
  return out;
}

export function explainAbility(id, extra) {
  const a = { ...abilityOf(id), ...(extra || {}) };
  const level = app.state ? app.state.hero.level : 1;
  const conds = [...new Set((a.apply || []).map((x) => x.cond))];
  sheet({
    title: a.name, className: "sheet-info",
    body: [
      h("div", { class: "info-lede" }, ico(abilityGlyph(a), "info-ico"), h("p", { text: a.text || "" })),
      h("dl", { class: "facts" }, facts(a, level).map(([k, v]) => h("div", null, h("dt", { text: k }), h("dd", { text: v })))),
      conds.length ? h("ul", { class: "cond-list" }, conds.map((c) => condRow(c))) : null,
    ],
  });
}

export function condRow(id, state) {
  const c = conditionOf(id);
  const left = state && state.turns ? plural(state.turns, "turn") + " left" : "";
  const worth = state && state.value ? (id === "shielded" ? "absorbs " + state.value : state.value + " HP a turn") : "";
  return h("li", { class: "cond-row " + (goodCond(id) ? "good" : "bad") }, ico(condGlyph(id)),
    h("div", null, h("b", { text: c.name }), h("p", { text: c.text }), left || worth ? h("small", { text: [worth, left].filter(Boolean).join(", ") }) : null));
}
export const goodCond = (id) => (CONDITIONS[id] && CONDITIONS[id].good !== undefined ? CONDITIONS[id].good : ["shielded", "blessed", "hasted", "hidden", "regen", "warded"].includes(id));
const COND_GLYPH = { burning: "fire", poisoned: "poison", stunned: "star", frightened: "fear", weakened: "skull", marked: "target", slowed: "hourglass", shielded: "shield", blessed: "holy", hasted: "speed", hidden: "sneak", regen: "heart", warded: "gem" };
export const condGlyph = (id) => COND_GLYPH[id] || "spark";

export function condChip(c, onTap) {
  const name = conditionOf(c.id).name;
  const text = name + (c.id === "shielded" && c.value ? " " + c.value : c.turns ? " " + c.turns : "");
  const cls = "cond " + (goodCond(c.id) ? "good" : "bad");
  return onTap
    ? h("button", { type: "button", class: cls, onclick: onTap }, ico(condGlyph(c.id)), text)
    : h("span", { class: cls, title: name }, ico(condGlyph(c.id)), h("span", { text }));
}

export function explainConditions(list, who = "You") {
  sheet({
    title: who === "You" ? "On you now" : who, className: "sheet-info",
    body: list.length ? h("ul", { class: "cond-list" }, list.map((c) => condRow(c.id, c))) : h("p", { class: "empty", text: "Nothing is affecting " + (who === "You" ? "you" : "them") + "." }),
  });
}

const ITEM_GLYPH = { weapon: "sword", armor: "shield", charm: "gem", potion: "potion", scroll: "scroll", key: "key", junk: "bag" };
export const itemGlyph = (item) => ITEM_GLYPH[item.kind] || "bag";
export function itemLine(item) {
  const out = [];
  if (item.dice) out.push(item.dice + (item.bonus ? " +" + item.bonus : "") + " " + (DAMAGE[item.dmgType] || item.dmgType || ""));
  if (item.ac) out.push(item.ac >= 9 ? "Armour " + item.ac : "+" + item.ac + " armour");
  if (item.use && item.use.heal) out.push("Heals " + item.use.heal);
  if (item.use && item.use.cure) out.push("Cures " + [].concat(item.use.cure).map((c) => conditionOf(c).name.toLowerCase()).join(", "));
  if (item.use && item.use.ability) out.push(abilityOf(item.use.ability).name);
  return out.join(", ");
}
export function explainItem(id) {
  const item = itemOf(id);
  const line = itemLine(item);
  sheet({
    title: item.name, className: "sheet-info",
    body: [h("div", { class: "info-lede" }, ico(itemGlyph(item), "info-ico"), h("p", { text: item.text || "" })),
      h("dl", { class: "facts" }, line ? h("div", null, h("dt", { text: "Does" }), h("dd", { text: line })) : null,
        item.price ? h("div", null, h("dt", { text: "Worth" }), h("dd", { text: item.price + " gold" })) : null)],
  });
}

export function threatWords(t) {
  if (t >= 100) return "The Blood Eclipse has begun.";
  if (t >= 80) return "The shadow is nearly across. There is very little time.";
  if (t >= 60) return "Most of the moon is dark. People have stopped joking about it.";
  if (t >= 40) return "The bite in the moon is plain to see.";
  if (t >= 20) return "A stain on the edge of the moon. The careful have noticed.";
  return "The moon is clean, more or less.";
}
export function explainThreat() {
  const t = app.state ? app.state.threat : 0;
  sheet({
    title: "The Blood Eclipse", className: "sheet-info",
    body: [h("p", { class: "lede", text: threatWords(t) }),
      h("dl", { class: "facts" }, h("div", null, h("dt", { text: "Threat" }), h("dd", { text: t + " of 100" }))),
      h("p", { class: "note", text: "A long rest adds 4. Reaching a shard's region adds 3. Some choices move it further. At 100 the eclipse comes to you, ready or not." })],
  });
}
export function explainApproach(id) {
  const a = APPROACH[id];
  if (a) sheet({ title: a.name, className: "sheet-info", body: [h("p", { class: "lede", text: a.text })] });
}
export const heroUses = (state) => { try { return engine.heroUses(state) || []; } catch (_) { return []; } };
export const vital = (name, value) => h("div", { class: "vital" }, h("span", { text: name }), h("b", { text: value }));
