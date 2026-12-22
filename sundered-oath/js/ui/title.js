// The title screen: carry on, or begin with making somebody.
import { inArtifact } from "./dmlink.js";
import { app, engine, store, commit, go, resume, hush, draw, ico, sfx, report, saved, audio } from "./core.js";
import { h, pic, sheet, titled } from "./dom.js";
import { sayAloud, voiceButton } from "./voice.js";
import { openSaves, openSettings, voiceSettings } from "./settings.js";
import { openGallery } from "./endings.js";
import { SCENES } from "../story/index.js";

export const newId = () => "g" + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36);
export function newSeed() {
  try { return crypto.getRandomValues(new Uint32Array(1))[0]; } catch (_) { return Math.floor(Math.random() * 4294967295); }
}

export async function beginGame(who) {
  const made = engine.createGame({ ...who, hardcore: !!who.hardcore, seed: newSeed(), id: newId() });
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

const OPENING = [
  "A girl with a stick is about to find you lying in the road. She'll ask if you're dead, and it will be a fair question.",
  "You'll know nine hundred languages and the boiling point of silver. You won't know who sang to you. There'll be a black stone in your chest, beating a little late.",
  "An old and courteous voice will tell you that nobody ever has to break a promise again. He'll mean it kindly. You asked him something once, and he has been thinking about it ever since.",
  "But that's all later. First somebody has to be there to wake up, and there's only you to see to it.",
].join("\n");

/** The voice, from the title: where you left off, or how it starts, and whether every page is read. */
function hearStory(recap) {
  audio.unlock();
  const passages = [recap && { ...recap, title: "Where you left off: " + recap.title }, { title: "How it starts", text: OPENING }].filter(Boolean);
  const box = sheet({
    title: "Listen", className: "sheet-tall listen", onClose: hush,
    body: [
      ...voiceSettings(),
      ...passages.map((p) => h("section", { class: "passage" },
        h("h3", { class: "sub", text: p.title }),
        voiceButton({ say: () => p, label: "Hear " + p.title, text: "Hear this", className: "voice-line" }),
        p.text.split("\n").map((t) => h("p", { text: t })))),
    ],
  });
  sayAloud(passages[0].text, passages[0].speaker);
  return box;
}

export function titleScreen() {
  const slot = h("div", { class: "title-main" });
  const begin = h("button", { type: "button", class: "btn btn-main btn-wide btn-two", id: "new-journey", onclick: () => { audio.unlock(); sfx("page"); go("create"); } },
    h("span", { text: "Begin the journey" }), h("small", { text: "Make your hero from nothing" }));
  let recap = null; // the page the newest save is on
  const others = h("div", { class: "title-row" },
    h("button", { type: "button", class: "btn", id: "hear-story", onclick: () => hearStory(recap) }, ico("sound"), "Listen"),
    h("button", { type: "button", class: "btn", id: "load-game", text: "Load", onclick: () => openSaves() }),
    h("button", { type: "button", class: "btn", id: "open-settings", text: "Settings", onclick: () => openSettings() }));
  slot.append(begin, others);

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
    begin.classList.remove("btn-main");
    begin.querySelector("span").textContent = "New journey";
    slot.prepend(cont);
    // Ready before it is asked for: some phones only speak straight from the tap.
    const state = await store.loadSave(last.id);
    if (state) { const view = engine.sceneView(state); recap = { name: state.hero.name, title: view.title, text: view.paragraphs.join("\n"), speaker: view.speaker }; }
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
