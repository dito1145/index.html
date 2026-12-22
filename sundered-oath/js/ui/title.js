// The title screen: one tap from here to playing.
import { inArtifact } from "./dmlink.js";
import { app, engine, store, commit, go, resume, draw, ico, sfx, report, saved, audio } from "./core.js";
import { h, pic, titled } from "./dom.js";
import { openSaves, openSettings } from "./settings.js";
import { openGallery } from "./endings.js";
import { SCENES } from "../story/index.js";

export const newId = () => "g" + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36);
export function newSeed() {
  try { return crypto.getRandomValues(new Uint32Array(1))[0]; } catch (_) { return Math.floor(Math.random() * 4294967295); }
}

export async function beginGame({ name, species, cls, hardcore }) {
  const made = engine.createGame({ name, species, cls, hardcore: !!hardcore, seed: newSeed(), id: newId() });
  commit(made.state);
  await saved();
  go("story", { events: made.events || [], opening: true });
}

function wordmark() {
  const halves = ["a", "b"].map((side) => h("span", { class: "rent rent-" + side, "aria-hidden": "true", text: "Sundered" }));
  return h("h1", { class: "wordmark" },
    h("span", { class: "wm-small", text: "Kevin and the" }),
    h("span", { class: "wm-big" }, h("span", { class: "sr", text: " Sundered " }), h("span", { class: "rent-box" }, halves)),
    h("span", { class: "wm-big wm-last", text: "Oath" }));
}

export function titleScreen() {
  const slot = h("div", { class: "title-main" });
  const quick = h("button", { type: "button", class: "btn btn-main btn-wide", id: "quick-start", onclick: () => start(quick) },
    "Wake up as Kevin");
  const others = h("div", { class: "title-row" },
    h("button", { type: "button", class: "btn", id: "new-journey", text: "New journey", onclick: () => { sfx("page"); go("create"); } }),
    h("button", { type: "button", class: "btn", id: "load-game", text: "Load", onclick: () => openSaves() }),
    h("button", { type: "button", class: "btn", id: "open-settings", text: "Settings", onclick: () => openSettings() }));
  slot.append(quick, others);

  async function start(button) {
    if (app.busy) return;
    app.busy = true;
    button.disabled = true;
    try {
      audio.unlock();
      sfx("page");
      await beginGame({ name: "Kevin", species: "wakened", cls: "oathbinder" });
    } catch (error) {
      report(error, "The game could not begin. Try again.");
      button.disabled = false;
    } finally { app.busy = false; }
  }

  // Offer the newest unfinished game first, once storage has answered.
  Promise.resolve().then(() => store.listSaves()).then(async (saves) => {
    if (!saves || !saves.length) return;
    const open = saves.filter((s) => s.ending !== "death");
    const last = open.find((s) => s.id === app.settings.lastGame) || open[0];
    if (!last) return;
    const detail = [last.level ? "Level " + last.level : "", titled(last.cls || ""), (SCENES[last.scene] || {}).title || ""].filter(Boolean).join(", ");
    const cont = h("button", { type: "button", class: "btn btn-main btn-wide btn-two", id: "continue" },
      h("span", { text: "Continue as " + (last.name || "Kevin") }),
      detail ? h("small", { text: detail }) : null);
    cont.addEventListener("click", async () => {
      if (app.busy) return;
      app.busy = true;
      try {
        audio.unlock();
        const state = await store.loadSave(last.id);
        if (!state) throw new Error("save missing");
        app.state = state;
        sfx("page");
        resume({ restored: true });
      } catch (error) { report(error, "That save would not open. Try Load to pick another."); }
      finally { app.busy = false; }
    });
    quick.classList.remove("btn-main");
    slot.prepend(cont);
  }).catch(() => {});

  if (Object.keys(app.settings.endings || {}).length) {
    slot.append(h("button", { type: "button", class: "btn btn-quiet btn-wide", onclick: () => openGallery() }, ico("star"), "Endings found"));
  }
  audio.mood("wonder");
  return h("section", { class: "title-screen" },
    pic(draw("titleArt"), "title-art"),
    h("div", { class: "title-shade" }),
    h("div", { class: "title-copy" }, wordmark(), slot,
      h("p", { class: "title-foot", text: inArtifact() ? "The story needs no AI. Saves stay on this device." : "Plays offline. Saves stay on this device." })));
}
