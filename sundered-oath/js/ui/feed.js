// Turning engine events into things worth looking at, and the paced reveal of prose.
import { npcOf, itemOf, shardOf, conditionOf, draw, ico, app, isCalm } from "./core.js";
import { h, pic, signed, sentences } from "./dom.js";
import { DAMAGE, itemGlyph, goodCond, condGlyph, explainItem } from "./info.js";
import { verdict } from "./roll.js";

const SHARD_WORDS = { located: "found", destroyed: "destroyed", claimed: "claimed", bargained: "bargained with" };

const chip = (glyph, text, tone = "") => h("li", { class: "chip " + tone }, typeof glyph === "string" ? ico(glyph) : glyph, h("span", { text }));

/** One small notice for an event, or null when the event needs no notice. */
export function noticeFor(e) {
  switch (e.t) {
    case "xp": return chip("star", "+" + e.amount + " experience", "good");
    case "levelup": return chip("star", "Level " + e.level + " is ready", "gold");
    case "gold": return e.delta ? chip("coin", (e.delta > 0 ? "+" : "") + e.delta + " gold", e.delta > 0 ? "gold" : "") : null;
    case "item": {
      const item = itemOf(e.id);
      const name = item.name + (Math.abs(e.qty) > 1 ? " x" + Math.abs(e.qty) : "");
      if (e.qty < 0) return chip(itemGlyph(item), name + " is gone");
      const li = chip(itemGlyph(item), name, "gold");
      const button = h("button", { type: "button", class: li.className, "aria-label": "Gained " + name + ". What is it?", onclick: () => explainItem(e.id) }, [...li.childNodes]);
      return h("li", { class: "chip-li" }, button);
    }
    case "approval": {
      if (!e.delta) return null;
      const face = pic(draw("npcPortrait", e.npc), "chip-face");
      const far = Math.abs(e.delta) >= 8;
      return chip(face, npcOf(e.npc).name + (e.delta > 0 ? (far ? " is moved" : " approves") : far ? " will remember that" : " disapproves") + " " + signed(e.delta), e.delta > 0 ? "good" : "bad");
    }
    case "threat": return e.delta ? chip("moon", e.delta > 0 ? "The eclipse draws nearer" : "The shadow slips back", e.delta > 0 ? "ember" : "good") : null;
    case "shard": return chip("gem", shardOf(e.id).name + " " + (SHARD_WORDS[e.status] || e.status), "gold");
    case "quest": return chip("book", (e.status === "completed" ? "Finished: " : e.status === "failed" ? "Lost: " : "Journal: ") + e.title, e.status === "failed" ? "bad" : "good");
    case "candor": return e.delta ? chip("honest", "Candor " + signed(e.delta)) : null;
    case "strings": return e.delta ? chip("pull", e.delta > 0 ? "A string is tied" : "A string is cut") : null;
    case "companion": return chip(pic(draw("npcPortrait", e.id), "chip-face"), npcOf(e.id).name + (e.joined ? " walks with you" : " goes their own way"), e.joined ? "good" : "");
    case "heal": return e.amount && e.who === "hero" ? chip("heart", "+" + e.amount + " health", "good") : null;
    case "damage": return e.who === "hero" ? chip("heart", "-" + e.amount + " health, " + (DAMAGE[e.type] || e.type), "bad") : null;
    case "cond": return e.who === "hero" ? chip(condGlyph(e.cond), conditionOf(e.cond).name + (e.on ? "" : " fades"), e.on === goodCond(e.cond) ? "good" : "bad") : null;
    case "rest": return chip("bed", e.kind === "long" ? "A full night's rest" : "A short rest", "good");
    case "info": return e.quiet ? null : chip(e.ability ? "spark" : "info", e.text);
    default: return null;
  }
}

export function notices(events) {
  const list = events.map(noticeFor).filter(Boolean);
  return list.length ? h("ul", { class: "chips" }, list) : null;
}

/** The compact record of a roll that stays in the page after the die is gone. */
export function rollCard(roll) {
  const v = verdict(roll);
  const face = pic(draw("d20", roll.kept, { tone: v.tone === "ok" ? "teal" : v.tone }), "rollcard-die");
  const dropped = roll.adv && roll.dice.length > 1 ? roll.dice.find((n, i) => i !== roll.dice.indexOf(roll.kept)) : null;
  return h("p", { class: "rollcard is-" + v.tone },
    face.firstChild ? face : h("span", { class: "rollcard-die plain", text: roll.kept }),
    h("span", { class: "rollcard-text" }, h("b", { text: (roll.label || "Roll") + ": " + v.word }),
      h("small", { text: roll.kept + " " + signed(roll.mod || 0) + " = " + roll.total + " against " + (roll.vs || "DC") + " " + roll.target
        + (dropped !== null && dropped !== undefined ? (roll.adv > 0 ? ", advantage over " : ", disadvantage under ") + dropped : "") })));
}

/** Plain text to paragraphs. Blank lines split, everything stays text. */
export function paragraphs(text) {
  return String(text || "").split(/\n{1,}/).map((t) => t.trim()).filter(Boolean);
}

const PER_CHAR = 11;
/**
 * Reveals the children of `box` that carry prose, sentence by sentence.
 * Returns {done: Promise, finish()}. A tap calls finish.
 */
export function reveal(box, { from = 0 } = {}) {
  let resolve;
  const done = new Promise((r) => { resolve = r; });
  let timer = 0;
  let over = false;
  const finish = () => {
    if (over) return;
    over = true;
    clearTimeout(timer);
    box.classList.add("shown");
    resolve();
  };
  if (app.settings.instantText || isCalm()) { finish(); return { done, finish }; }
  let at = from;
  for (const node of box.querySelectorAll("[data-prose]")) {
    const text = node.textContent;
    node.replaceChildren(...sentences(text).map((s) => {
      const span = h("span", { class: "ink", style: { "--d": at + "ms" }, text: s });
      at += 120 + s.length * PER_CHAR;
      return span;
    }));
  }
  for (const node of box.querySelectorAll("[data-pop]")) { node.style.setProperty("--d", at + "ms"); at += 90; }
  timer = setTimeout(finish, at + 260);
  return { done, finish };
}
export const prose = (text, cls = "") => h("p", { class: cls, "data-prose": true, text });
