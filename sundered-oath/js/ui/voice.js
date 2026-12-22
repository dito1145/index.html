// The story, spoken. Narration has one voice and people have their own; any passage can be heard again.
import { app, platform, audio, toast, ico, sfx, npcOf, NPCS } from "./core.js";
import { h } from "./dom.js";

// voice is one of Claude's four. pitch is for the phone's own single voice, and stays close to 1: further out, it sounds broken.
const TELLER = { voice: "buttery", pitch: 1 };
const HERO = { voice: "buttery", pitch: 1 };
const SOMEBODY = { voice: "glassy", pitch: 0.96 };
const CAST = {
  mira: { voice: "glassy", pitch: 0.97 }, oren: { voice: "rounded", pitch: 0.94 }, sable: { voice: "glassy", pitch: 1.03 },
  tamsin: { voice: "airy", pitch: 1.1 }, garrick: { voice: "rounded", pitch: 0.91 }, isolde: { voice: "glassy", pitch: 0.95 },
  wren: { voice: "airy", pitch: 1.05 }, archivist: { voice: "airy", pitch: 0.98 }, pip: { voice: "airy", pitch: 1.12 }, vaelor: { voice: "rounded", pitch: 0.9 },
};
const SHORT = 26; // a tag like "says Mira." stays in the voice around it, so the reading does not stutter

const nameIn = (text) => Object.keys(NPCS).find((id) => new RegExp("\\b" + npcOf(id).name.split(" ").pop() + "\\b|\\b" + id + "\\b", "i").test(text));
const youSay = /\byou (?:say|tell|ask|answer|call|whisper|reply|admit|report|suggest|explain|try|shout|agree)\b/i;

/** Splits a passage into lines, each with a voice. speaker is who the page belongs to, if anyone. */
export function cast(text, speaker) {
  const paragraphs = String(text || "").split(/\n+/).map((p) => p.trim()).filter(Boolean);
  if (!app.settings.castVoices) return paragraphs.map((p, para) => ({ text: p, para, ...TELLER }));
  const lines = [];
  for (const [para, paragraph] of paragraphs.entries()) {
    const parts = (paragraph.match(/"[^"]*"|\u201c[^\u201d]*\u201d|[^"\u201c]+|["\u201c]/g) || []).map((t) => ({ text: t, said: /^["\u201c]./.test(t) }));
    let last = null;
    parts.forEach((part, i) => {
      if (!part.said) return;
      const after = (parts[i + 1] && !parts[i + 1].said ? parts[i + 1].text : "").slice(0, 48).split(/[.!?]/)[0];
      const before = (parts[i - 1] && !parts[i - 1].said ? parts[i - 1].text : "").split(/[.!?]/).pop().slice(-48);
      const who = youSay.test(after) || youSay.test(before) ? HERO : CAST[nameIn(after)] || CAST[nameIn(before)] || last || CAST[speaker] || SOMEBODY;
      part.as = last = who;
    });
    const own = [];
    parts.forEach((part, i) => {
      const as = part.as || (part.text.trim().length <= SHORT && own.length ? own[own.length - 1].as : i === 0 && part.text.trim().length <= 12 && parts[1] ? parts[1].as : TELLER);
      if (own.length && own[own.length - 1].as === as) own[own.length - 1].text += part.text;
      else own.push({ text: part.text, as });
    });
    for (const line of own) if (/[\p{L}\p{N}]/u.test(line.text)) lines.push({ text: line.text.trim(), para, ...line.as });
  }
  return lines;
}

let drawn = false; // Claude has put its own sound button on the page
let soundOn = false;
export const voiceOn = () => !!app.settings.narrate || (drawn && soundOn);

const TROUBLE = {
  not_granted: "Reading aloud is off for this page. You can turn it on in the page's Permissions menu.",
  rate_limited: "The voice needs a rest. Try again in a while.",
  unavailable: "There is no voice on this device. Another browser may have one.",
  busy: "The microphone is in use. Try again when it is done.",
  no_gesture: "Tap the speaker once more to start the voice.",
};
const how = () => ({ rate: app.settings.voiceRate || 1, device: app.settings.deviceVoice || "" });

/** Reads a passage because the player asked, whatever the settings say. */
export async function sayAloud(text, speaker) {
  const lines = Array.isArray(text) ? text : cast(text, speaker);
  if (!lines.length) return false;
  const done = await platform.speak(lines, how());
  const why = done ? "" : platform.speechTrouble();
  if (TROUBLE[why]) toast(TROUBLE[why], { glyph: "sound" });
  else if (!done && drawn && !soundOn && why) toast("Turn the sound on with the speaker button first.", { glyph: "sound" });
  else if (why === "upstream_error") toast("The voice broke off. Tap to try again.", { glyph: "sound" });
  return done;
}
/** Reads a passage only if the player wants everything read. */
export function narrateAloud(text, speaker) {
  const lines = Array.isArray(text) ? text : cast(text, speaker);
  if (!voiceOn() || !lines.length) return;
  platform.speak(lines, how()).catch(() => {});
}

platform.onSpeaking((on) => {
  audio.voiceOver(on);
  document.body.classList.toggle("speaking", on);
  if (!on) playing = null;
  for (const paint of [...painters]) paint();
});
let playing = null; // the button whose passage is being read
const painters = new Set();

/**
 * A speaker button. say() gives { text, speaker } when pressed. A second press stops it.
 * any: also shows Stop while something else is being read, for the button that is always there.
 */
export function voiceButton({ say, label = "Hear this page", stop = "Stop reading", text = "", className = "", id, any = false }) {
  const button = h("button", { type: "button", class: "voice-btn " + className, id });
  const paint = () => {
    if (button.wasShown && !button.isConnected) { painters.delete(paint); return; }
    button.wasShown = button.wasShown || button.isConnected;
    const on = platform.isSpeaking() && (any || playing === button);
    button.classList.toggle("on", on);
    button.setAttribute("aria-label", on ? stop : label);
    button.replaceChildren(ico(on ? "stop" : "sound"), text ? h("span", { text: on ? "Stop" : text }) : "");
  };
  button.addEventListener("click", () => {
    if (platform.isSpeaking() && (any || playing === button)) { platform.stopSpeaking(); return; }
    const words = say();
    if (!words || !words.text || !words.text.length) return;
    audio.unlock();
    sfx("tick");
    const reading = sayAloud(words.text, words.speaker);
    playing = button;
    paint();
    reading.catch(() => {});
  });
  painters.add(paint);
  paint();
  platform.canSpeak().then((can) => { button.hidden = !can; });
  return button;
}

/**
 * The always present speaker. Where Claude draws its own sound button it takes this place,
 * and turning the sound on reads the page you are on.
 */
export function voiceSlot(say, options = {}) {
  const button = voiceButton({ say, any: true, ...options });
  const slot = h("span", { class: "voice-slot" }, button);
  requestAnimationFrame(() => {
    if (!slot.isConnected) return;
    platform.soundSlot(slot, (on) => {
      const fresh = on && !soundOn;
      soundOn = on;
      if (fresh) { const words = say(); if (words && words.text && words.text.length) sayAloud(words.text, words.speaker); }
    }).then((taken) => { drawn = taken; if (taken) { button.remove(); slot.hidden = false; } });
  });
  return slot;
}
