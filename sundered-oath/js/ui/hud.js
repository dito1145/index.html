// The strip that is always there: who you are, how hurt you are, what you carry, how late it is.
import { app, draw, ico, sfx } from "./core.js";
import { h, pic, clamp } from "./dom.js";
import { moon } from "./glyphs.js";
import { explainThreat } from "./info.js";

const XP = [0, 100, 250, 450, 700, 1000, 1350, 1750, 2200, 2700];
export function xpShare(hero) {
  if (hero.level >= 10) return 1;
  const from = XP[hero.level - 1];
  return clamp((hero.xp - from) / (XP[hero.level] - from), 0, 1);
}
export const xpNext = (hero) => (hero.level >= 10 ? null : XP[hero.level]);

export function face(hero, seed, hurt = false) {
  const low = hero.hp / hero.maxHp;
  return pic(draw("portrait", { species: hero.species, cls: hero.cls, seed, look: hero.look, expression: hurt || low < 0.35 ? "hurt" : "calm" }));
}

/** Builds the HUD. update(state) repaints only what changed. */
export function createHud({ onSheet, onMenu, voice, map }) {
  const portrait = h("span", { class: "hud-face" });
  const badge = h("span", { class: "hud-badge", hidden: true });
  const hpText = h("b");
  const hpFill = h("i");
  const xpFill = h("i");
  const level = h("span", { class: "hud-level" });
  const gold = h("span");
  const moonBox = h("span", { class: "hud-moon" });
  const who = h("button", { type: "button", class: "hud-who", id: "open-sheet", "aria-haspopup": "dialog", onclick: () => { sfx("tap"); onSheet(); } },
    h("span", { class: "hud-ring" }, portrait, badge),
    h("span", { class: "hud-bars" },
      h("span", { class: "hud-line" }, hpText, level),
      h("span", { class: "hud-hp", "aria-hidden": "true" }, hpFill),
      h("span", { class: "hud-xp", "aria-hidden": "true" }, xpFill)));
  const moonButton = h("button", { type: "button", class: "hud-btn", id: "open-threat", onclick: () => { sfx("tap"); explainThreat(); } }, moonBox);
  const purse = h("span", { class: "hud-gold" }, ico("coin"), gold);
  const node = h("header", { class: "hud" }, who, purse, voice || null,
    h("button", { type: "button", class: "hud-btn", id: "open-menu", "aria-label": "Settings", onclick: () => { sfx("tap"); onMenu(); } }, ico("gear")),
    moonButton, map ? map.node : null);
  let key = "";
  let threat = -1;
  function update(state) {
    if (map) map.update(state);
    const hero = state.hero;
    const nextKey = [hero.species, hero.cls, state.id, JSON.stringify(hero.look), hero.hp / hero.maxHp < 0.35].join();
    if (nextKey !== key) { key = nextKey; portrait.replaceChildren(face(hero, state.id)); }
    const share = clamp(hero.hp / hero.maxHp, 0, 1);
    node.classList.toggle("low", share < 0.35);
    node.style.setProperty("--hp", share);
    hpText.textContent = hero.hp + "/" + hero.maxHp;
    hpFill.style.setProperty("--v", share);
    xpFill.style.setProperty("--v", xpShare(hero));
    level.textContent = "Lv " + hero.level;
    badge.hidden = !(state.pendingLevels > 0);
    who.setAttribute("aria-label", hero.name + ", " + hero.hp + " of " + hero.maxHp + " health, level " + hero.level + (state.pendingLevels > 0 ? ", level up waiting" : "") + ". Open your sheet");
    const before = Number(gold.textContent || hero.gold);
    gold.textContent = String(hero.gold);
    if (before !== hero.gold) bump(purse);
    if (threat !== state.threat) {
      if (threat >= 0) bump(moonButton);
      threat = state.threat;
      moonBox.replaceChildren(pic(moon(threat, "hudmoon")));
      moonButton.setAttribute("aria-label", "Blood Eclipse, " + threat + " of 100");
    }
  }
  function bump(el) { el.classList.remove("bump"); void el.offsetWidth; el.classList.add("bump"); }
  if (app.state) update(app.state);
  return { node, update };
}
