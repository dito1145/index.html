// Settings, the live DM switch, saves and backups, and the About notice.
import { app, store, platform, changeSettings, saved, go, resume, ico, sfx, toast, report, isCalm, audio, speciesOf, classOf, draw, hush } from "./core.js";
import { sayAloud } from "./voice.js";
import { h, pic, sheet, ask } from "./dom.js";
import { connect, setLive, forgetKey, inArtifact, savedKey } from "./dmlink.js";
import * as storyIndex from "../story/index.js";

const SRD = 'This work includes material taken from the System Reference Document 5.1 ("SRD 5.1") by Wizards of the Coast LLC and available at https://dnd.wizards.com/resources/systems-reference-document. The SRD 5.1 is licensed under the Creative Commons Attribution 4.0 International License available at https://creativecommons.org/licenses/by/4.0/legalcode. Not affiliated with Wizards of the Coast.';

// ------------------------------------------------------------ controls
let serial = 0;
export function toggle(label, note, value, onChange) {
  const id = "sw" + ++serial;
  const input = h("input", { type: "checkbox", role: "switch", id, class: "switch-input", checked: !!value });
  input.checked = !!value;
  input.addEventListener("change", () => { sfx("tap"); onChange(input.checked, input); });
  return h("label", { class: "set-row", for: id },
    h("span", { class: "set-text" }, h("b", { text: label }), note ? h("small", { text: note }) : null),
    input, h("span", { class: "switch", "aria-hidden": "true" }));
}

function slider(label, value, onInput) {
  const id = "sl" + ++serial;
  const input = h("input", { type: "range", id, min: "0", max: "100", step: "5", value: String(Math.round(value * 100)) });
  const fill = () => input.style.setProperty("--v", input.value + "%");
  fill();
  input.addEventListener("input", () => { fill(); onInput(Number(input.value) / 100, false); });
  input.addEventListener("change", () => onInput(Number(input.value) / 100, true));
  return h("label", { class: "set-row set-slider", for: id }, h("b", { text: label }), input);
}

function segments(label, options, value, onPick) {
  const name = "sg" + ++serial;
  return h("fieldset", { class: "set-row set-seg" }, h("legend", { text: label }),
    h("div", { class: "seg" }, options.map(([v, text]) => {
      const input = h("input", { type: "radio", name, value: String(v), class: "sr", id: name + v });
      input.checked = v === value;
      input.addEventListener("change", () => { sfx("tap"); onPick(v); });
      return h("span", { class: "seg-item" }, input, h("label", { for: name + v, text }));
    })));
}

/** Which of the device's voices reads. Only shown where there is a choice to make. */
function voicePicker(s, hear) {
  const id = "vp" + ++serial;
  const pick = h("select", { class: "field", id });
  const row = h("div", { class: "set-row set-voice" }, h("label", { for: id, text: "Which voice" }), pick);
  const place = (lang) => { try { return new Intl.DisplayNames("en", { type: "region" }).of(String(lang).split(/[-_]/)[1].toUpperCase()); } catch { return ""; } };
  const fill = () => {
    const voices = platform.deviceVoices();
    row.hidden = voices.length < 2;
    pick.replaceChildren(h("option", { value: "", text: "Best guess" }), ...voices.map((v) => {
      const where = place(v.lang);
      return h("option", { value: v.voiceURI, text: v.name + (where && !v.name.includes(where) ? ", " + where : "") });
    }));
    pick.value = voices.some((v) => v.voiceURI === s.deviceVoice) ? s.deviceVoice : "";
  };
  fill();
  const stop = platform.onDeviceVoices(() => (row.isConnected ? fill() : stop()));
  pick.addEventListener("change", () => { sfx("tap"); changeSettings({ deviceVoice: pick.value }); hear(`You wake face down in the road. "Are you dead?" asks Tamsin.`); });
  return row;
}

/** The voice controls, shared by Settings and the title's Listen sheet. sample is said when a change needs hearing. */
export function voiceSettings(sample = "") {
  const s = app.settings;
  if (!("speechSynthesis" in globalThis || inArtifact())) return [h("p", { class: "note", text: "This browser has no voice to read with." })];
  const hear = (text) => { if (text) sayAloud(text); };
  return [
    toggle("Read every page aloud", inArtifact() ? "In Claude's voices, or this device's own where those are missing." : "In this device's own voice.", s.narrate, (v) => { changeSettings({ narrate: v }); if (v) hear(sample); else hush(); }),
    inArtifact() && toggle("A voice for each person", "The people you meet sound different from the story.", s.castVoices, (v) => { changeSettings({ castVoices: v }); hear(sample && `"Are you dead?" asks Tamsin.`); }),
    segments("Reading speed", [[0.85, "Slow"], [1, "Normal"], [1.2, "Quick"]], s.voiceRate, (v) => { changeSettings({ voiceRate: v }); hear(sample && "This is how fast I'll go."); }),
    ...(inArtifact() ? [] : [
      voicePicker(s, hear),
      h("p", { class: "note", text: "This is your device's own voice, so it is plainer than Claude's. Your phone may have better ones, in its settings under \"text to speech\"." }),
    ]),
  ];
}

const group = (title, ...kids) => h("section", { class: "set-group" }, h("h3", { text: title }), kids);

// ------------------------------------------------------------ live DM
function liveGroup() {
  const box = h("section", { class: "set-group" });
  const paint = () => {
    const on = !!app.settings.liveDm;
    box.replaceChildren(h("h3", { text: "Live dungeon master" }));
    if (inArtifact()) {
      box.append(
        toggle("Let Claude run the table", "Type anything and Claude answers in the story. It uses your own Claude usage.", on, async (v) => {
          await setLive(v);
          if (v && !app.transport) toast("The live DM is not available here. The written story still answers.", { glyph: "info" });
          paint();
        }),
        status(on), closing(on));
      return;
    }
    box.append(h("p", { class: "note", text: "The whole story plays without this. With an Anthropic API key, Claude answers whatever you type. Your key is used from this browser and billed to your account." }));
    if (on && (app.transport || savedKey())) {
      box.append(status(true), closing(true), h("button", { type: "button", class: "btn", text: "Disconnect and forget the key", onclick: async () => { await forgetKey(); toast("Key forgotten."); paint(); } }));
      return;
    }
    const key = h("input", { type: "password", id: "api-key", class: "field", autocomplete: "off", spellcheck: "false", autocapitalize: "off", placeholder: "sk-ant-...", "aria-label": "Anthropic API key" });
    let remember = false;
    const go20 = h("button", { type: "submit", class: "btn btn-main", text: "Connect" });
    const form = h("form", { class: "key-form", autocomplete: "off" }, key, go20);
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      if (!key.value.trim()) { key.focus(); return; }
      go20.disabled = true;
      await setLive(true, { key: key.value, remember });
      if (app.transport) toast("The live DM will answer what you type.", { glyph: "check", tone: "good" });
      else { await changeSettings({ liveDm: false }); toast("That key could not be used.", { glyph: "info", tone: "bad" }); }
      paint();
    });
    box.append(form,
      toggle("Remember the key in this browser", "Off means it is gone when you close the page.", false, (v) => { remember = v; }),
      h("p", { class: "warn" }, ico("info"), h("span", { text: "A key kept in a browser can be read by any other page on this same site. Use a key with a low spending limit, and never one that belongs to someone else." })));
  };
  const closing = (on) => (on ? toggle("Closing words after a fight", "Claude tells the quiet after each win. One more request per fight.", app.settings.fightWords, (v) => changeSettings({ fightWords: v })) : null);
  const status = (on) => h("p", { class: "status " + (on && (app.transport || savedKey()) ? "on" : "") },
    on && (app.transport || savedKey()) ? "Connected. Typed actions go to Claude." : on ? "Not connected yet. It will try when you type something." : "Off. Typed actions are answered by the written story.");
  paint();
  return box;
}

// ------------------------------------------------------------ saves
const when = (stamp) => {
  if (!stamp) return "";
  try { return new Date(stamp).toLocaleString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }); } catch (_) { return ""; }
};
const sceneTitle = (id) => { try { return (storyIndex.SCENES[id] || {}).title || ""; } catch (_) { return ""; } };

async function copyBackup(id) {
  try {
    if (app.state && app.state.id === id) await saved();
    const state = await store.loadSave(id);
    const code = await store.exportCode(state);
    if (!code) throw new Error("no code");
    let ok = false;
    try { ok = (await platform.copyText(code)) !== false; } catch (_) { ok = false; }
    if (ok) return toast("Backup code copied. Paste it somewhere safe.", { glyph: "check", tone: "good" });
    const area = h("textarea", { class: "field code", rows: "6", readonly: true, "aria-label": "Backup code" });
    area.value = code;
    sheet({ title: "Backup code", body: [h("p", { class: "lede", text: "Copy all of this and keep it somewhere safe." }), area] });
    area.focus();
    area.select();
  } catch (error) { report(error, "The backup code could not be made."); }
}

function saveList(host, { onOpen } = {}) {
  const paint = async () => {
    let saves = [];
    try { saves = await store.listSaves(); } catch (_) { /* shown as empty */ }
    if (!saves.length) {
      host.replaceChildren(h("p", { class: "empty", text: "No journeys yet. Begin one and it is kept here after every step." }));
      return;
    }
    host.replaceChildren(...saves.map((s) => {
      const here = app.state && app.state.id === s.id;
      const open = h("button", { type: "button", class: "save-open" },
        pic(draw("portrait", { species: s.species, cls: s.cls, seed: s.id, look: s.look, expression: "calm" }), "save-face"),
        h("span", { class: "save-text" },
          h("b", { text: s.name + (here ? " (playing now)" : "") }),
          h("span", { text: "Level " + s.level + " " + speciesOf(s.species).name + " " + classOf(s.cls).name }),
          h("small", { text: [s.ending ? "Story finished" : sceneTitle(s.scene), when(s.savedAt), s.hardcore ? "Iron oath" : ""].filter(Boolean).join(" . ").replace(/ \. /g, ", ") })));
      open.addEventListener("click", async () => {
        try {
          const state = await store.loadSave(s.id);
          if (!state) throw new Error("gone");
          app.state = state;
          await changeSettings({ lastGame: s.id });
          audio.unlock();
          sfx("page");
          if (onOpen) onOpen();
          resume({ restored: true });
        } catch (error) { report(error, "That save would not open."); }
      });
      return h("li", { class: "save" }, open, h("div", { class: "save-tools" },
        h("button", { type: "button", class: "btn btn-small", onclick: () => copyBackup(s.id) }, ico("copy"), "Backup code"),
        h("button", { type: "button", class: "btn btn-small btn-quiet", "aria-label": "Delete " + s.name + "'s journey", onclick: async () => {
          const sure = await ask({ title: "Delete this journey?", text: s.name + ", level " + s.level + ", will be gone from this device. This cannot be undone.", yes: "Delete", no: "Keep it", danger: true });
          if (!sure) return;
          await store.deleteSave(s.id);
          if (here) { app.state = null; if (onOpen) onOpen(); go("title"); }
          toast("Journey deleted.");
          paint();
        } }, ico("trash"), "Delete")));
    }));
  };
  paint();
  return paint;
}

function restoreForm(onDone) {
  const area = h("textarea", { class: "field code", id: "restore-code", rows: "3", placeholder: "Paste a backup code here", "aria-label": "Backup code to restore", spellcheck: "false", autocapitalize: "off" });
  const note = h("p", { class: "warn", role: "alert", hidden: true });
  const form = h("form", { class: "restore" }, area, note, h("button", { type: "submit", class: "btn", id: "restore-go", text: "Restore from code" }));
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    note.hidden = true;
    let result;
    try { result = await store.importCode(area.value, { knownScene: (id) => !!(storyIndex.SCENES || {})[id] }); } catch (_) { result = { ok: false, error: "That code could not be read." }; }
    const state = result && (result.state || (result.hero ? result : null));
    if (!state) { note.textContent = (result && result.error) || "That code could not be read."; note.hidden = false; return; }
    try { await store.putSave(state); } catch (_) { /* reported by the next autosave */ }
    area.value = "";
    toast("Journey restored.", { glyph: "check", tone: "good" });
    onDone();
  });
  return form;
}

export function openSaves() {
  const list = h("ul", { class: "saves" });
  const box = sheet({ title: "Your journeys", className: "sheet-tall", body: [list, h("h3", { class: "sub", text: "Restore a journey" })] });
  const paint = saveList(list, { onOpen: () => box.close() });
  box.body.append(restoreForm(paint));
}

// ------------------------------------------------------------ the sheet
export function openSettings() {
  const s = app.settings;
  const list = h("ul", { class: "saves" });
  const kind = h("p", { class: "note", text: "Checking storage." });
  Promise.resolve().then(() => store.storageKind()).then((k) => {
    kind.textContent = k === "memory" || !app.storageOk
      ? "This browser is not keeping saves. They last until the page closes, so copy a backup code before you leave."
      : "Saves are kept on this device, in this browser (" + (k === "indexeddb" ? "IndexedDB" : "local storage") + "). Clearing site data removes them.";
  }).catch(() => { kind.textContent = "Storage could not be checked. Keep a backup code."; });
  let shake = null;
  const canShake = typeof DeviceMotionEvent !== "undefined" && matchMedia("(pointer: coarse)").matches && !inArtifact();
  if (canShake) {
    shake = toggle("Shake to roll", "Shake the phone when a die is waiting.", s.shake, async (v, input) => {
      if (!v) return changeSettings({ shake: false });
      try {
        const stop = await platform.enableShake(() => {});
        if (!stop) throw new Error("denied");
        if (typeof stop === "function") stop();
        await changeSettings({ shake: true });
        toast("Shake the phone when a die is waiting.", { glyph: "dice" });
      } catch (_) { input.checked = false; toast("This phone did not allow motion. A tap or a flick works too.", { glyph: "info" }); }
    });
  }
  const box = sheet({
    title: "Settings", className: "sheet-tall settings",
    body: [
      liveGroup(),
      group("Sound",
        slider("Volume", s.volume, (v, done) => { s.volume = v; audio.setVolume(v); if (done) { changeSettings({ volume: v }); sfx("coin"); } }),
        toggle("Music", "", s.music, (v) => changeSettings({ music: v })),
        toggle("Sound effects", "", s.sfx, (v) => changeSettings({ sfx: v })),
        "vibrate" in navigator ? toggle("Vibration", "", s.haptics, (v) => changeSettings({ haptics: v })) : null),
      group("Voice", voiceSettings("The lantern is lit.")),
      group("Dice",
        toggle("Roll by hand", "The die waits for a tap or a flick on story checks.", s.handRoll, (v) => changeSettings({ handRoll: v })),
        toggle("Fast dice", "Quick rolls that never wait for you.", s.fastDice, (v) => changeSettings({ fastDice: v })),
        shake),
      group("Reading",
        segments("Text size", [[0.9, "Small"], [1, "Medium"], [1.15, "Large"], [1.32, "Largest"]], s.textSize, (v) => changeSettings({ textSize: v })),
        toggle("Show text at once", "Skips the paced reveal.", s.instantText, (v) => changeSettings({ instantText: v })),
        toggle("Reduce motion", "Still dice, no shaking, no drifting.", isCalm(), (v) => changeSettings({ calm: v }))),
      h("section", { class: "set-group" }, h("h3", { text: "Journeys" }), kind, list),
      h("details", { class: "about" }, h("summary", { text: "About this game" }),
        h("p", { text: "Kevin and the Sundered Oath is a one-player tabletop adventure that runs on your device. Nothing you do is sent anywhere unless you switch on the live dungeon master, which sends the current scene and what you type to Claude." }),
        h("p", { class: "legal", text: SRD })),
    ],
  });
  const paint = saveList(list, { onOpen: () => box.close() });
  list.after(restoreForm(paint));
  if (app.screen !== "title") {
    box.body.append(h("button", { type: "button", class: "btn btn-wide", id: "to-title", onclick: () => { box.close(); go("title"); } }, "Save and return to the title"));
  }
  return box;
}

/** First time someone types their own action in an artifact: offer the live DM, once. */
export async function offerLive() {
  if (!inArtifact() || app.settings.liveDm !== null) return;
  const yes = await ask({
    title: "Who should answer?",
    text: "Claude can run this scene live and answer anything you type. It uses your own Claude usage. The written story can answer too, with simpler replies. You can change this in Settings.",
    yes: "Let Claude answer", no: "Written story",
  });
  await setLive(yes);
}
export { connect };
