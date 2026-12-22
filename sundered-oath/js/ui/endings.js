// Epilogues and the gallery of endings. Titles stay hidden until they are earned.
import { app, store, changeSettings, go, draw, ico, sfx, buzz, audio, classOf, speciesOf, shardOf, announce } from "./core.js";
import { h, pic, sheet, plural, titled } from "./dom.js";
import { crack } from "./glyphs.js";
import * as finale from "../story/finale.js";

const all = () => {
  const src = finale.ENDINGS || {};
  return Array.isArray(src) ? src : Object.entries(src).map(([id, e]) => ({ id, ...(typeof e === "string" ? { text: e } : e) }));
};
const DEATH = { id: "death", title: "The Oath Was Iron", line: "You asked for one life and you were given it. The lantern is still lit. Somebody else will wake at the crossroads.", backdrop: "crossroads", mood: "sorrow" };
export const endingOf = (id) => all().find((e) => e.id === id) || (id === "death" ? DEATH : { id, title: titled(id), line: "" });
const prose = (e) => [].concat(e.epilogue || e.line || e.text || e.summary || []).filter((x) => typeof x === "string");

export async function rememberEnding(state) {
  const id = state.ending;
  if (!id) return;
  const found = { ...(app.settings.endings || {}) };
  if (!found[id]) { found[id] = true; await changeSettings({ endings: found }); }
  try { if (store.recordEnding) await store.recordEnding(state); } catch (_) { /* the settings copy is enough */ }
}

export function endingScreen() {
  const s = app.state;
  const e = endingOf(s.ending);
  rememberEnding(s);
  audio.mood(e.mood || "wonder");
  sfx("ending");
  buzz([30, 60, 30]);
  const parts = prose(e);
  announce("The end. " + (e.title || e.name || ""));
  const shards = Object.entries(s.shards || {});
  return h("section", { class: "ending" },
    pic(draw("backdrop", e.backdrop || "dawn", { threat: s.threat, seed: s.id }), "ending-art"),
    h("div", { class: "ending-page" },
      pic(draw("portrait", { species: s.hero.species, cls: s.hero.cls, seed: s.id, look: s.hero.look, expression: "calm" }), "ending-face"),
      h("p", { class: "ending-kicker", text: "The end" }),
      h("h1", { class: "ending-title", text: e.title || e.name || titled(s.ending), tabindex: "-1", "data-focus": true }),
      pic(crack(), "rift"),
      h("div", { class: "ending-text" }, parts.map((p) => h("p", { text: p }))),
      h("dl", { class: "ending-facts" },
        fact("Who you were", s.hero.name + ", level " + s.hero.level + " " + speciesOf(s.hero.species).name + " " + classOf(s.hero.cls).name),
        shards.map(([id, how]) => fact(shardOf(id).name, titled(how || "unanswered"))),
        fact("Candor", s.candor || 0), fact("Strings", s.strings || 0),
        fact("Steps taken", s.turn || 0)),
      h("div", { class: "ending-actions" },
        s.ending === "death" ? null : h("button", { type: "button", class: "btn btn-main btn-wide", id: "stay", text: "Stay in the Vale a while", onclick: () => go("story", { restored: true }) }),
        h("button", { type: "button", class: "btn btn-wide" + (s.ending === "death" ? " btn-main" : ""), text: "Begin a new journey", onclick: () => go("create") }),
        h("button", { type: "button", class: "btn btn-wide", onclick: () => openGallery() }, ico("star"), "Endings found"),
        h("button", { type: "button", class: "btn btn-quiet btn-wide", text: "Return to the title", onclick: () => go("title") }))));
}
const fact = (k, v) => h("div", null, h("dt", { text: k }), h("dd", { text: v }));

export async function openGallery() {
  const list = all();
  if ((app.settings.endings || {}).death) list.push(DEATH);
  const found = { ...(app.settings.endings || {}) };
  try { for (const g of (store.getGallery ? await store.getGallery() : [])) found[g.ending] = true; } catch (_) { /* settings copy */ }
  const count = list.filter((e) => found[e.id]).length;
  sheet({
    title: "Endings", className: "sheet-tall",
    body: [
      h("p", { class: "lede", text: count ? "You have found " + plural(count, "ending") + " of " + list.length + "." : "There are " + list.length + " ways this can end. None are found yet." }),
      h("ul", { class: "gallery" }, list.map((e) => {
        const got = !!found[e.id];
        return h("li", { class: "gallery-item" + (got ? " got" : "") },
          pic(draw("backdrop", got ? e.backdrop || "dawn" : "void", { threat: got ? 0 : 80, seed: e.id }), "gallery-art"),
          h("div", { class: "gallery-text" }, h("b", { text: got ? e.title || e.name || titled(e.id) : "Not yet found" }),
            h("span", { text: got ? (e.summary || prose(e)[0] || "") : e.hint || "Another answer leads here." })));
      })),
    ],
  });
}
