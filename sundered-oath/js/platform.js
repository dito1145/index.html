// What the phone can do, behind wrappers that answer null or false when it cannot.
//
//   speak(text or [{ text, voice, pitch, para }], { voice, rate, device }) -> Promise<boolean>   true once it was read aloud to the end
//   deviceVoices() -> English voices on this device, best first; onDeviceVoices(() => ...)
//   stopSpeaking(), onSpeaking((speaking) => ...), isSpeaking(), speechTrouble() -> why the last one failed, or ""
//   canSpeak() -> Promise<boolean>
//   soundSlot(element, (on) => ...) -> Promise<boolean>   true where Claude draws its own sound button over the element
//   dictation({ onPartial, onFinal, onState }) -> Promise<{ start, stop, active } | null>
//       ask for it when the page loads, then call start() straight from the tap
//   haptic("tap" | "roll" | "success" | "fail" | "crit" | "hit" | "level" | ms | [ms, ...]) -> boolean
//   enableShake(callback) -> Promise<stop function | false>   call straight from a tap
//   copyText(text) -> Promise<boolean>
//   isArtifact() -> boolean

const host = () => (typeof window !== "undefined" ? window : globalThis);

export function isArtifact() {
  return typeof host().claude?.use === "function";
}

// Capabilities take a while to resolve, so each is asked for once and early.
const capabilities = new Map();
function capability(name) {
  if (!isArtifact()) return Promise.resolve(null);
  if (!capabilities.has(name)) {
    capabilities.set(name, Promise.resolve().then(() => host().claude.use(name)).then((c) => c ?? null).catch(() => null));
  }
  return capabilities.get(name);
}

function within(promise, ms) {
  let timer;
  const late = new Promise((resolve) => { timer = setTimeout(resolve, ms, null); });
  return Promise.race([promise, late]).finally(() => clearTimeout(timer));
}

// For tests.
export function resetPlatform() {
  capabilities.clear();
  speakingListeners.clear();
  reading = 0;
  readAloudRefused = false;
  speaking = false;
  trouble = "";
  listening = false;
  slotListener = null;
}

// ---------------------------------------------------------------- speech

const MAX_SPOKEN = 6000;
const LINE_CHARS = 1900;      // the artifact voice takes up to 2000 per line
const UTTERANCE_CHARS = 220;  // some browsers cut a long utterance off part-way
const TTS_WAIT_MS = 2500;

const speakingListeners = new Set();
let reading = 0;              // the number of the current reading; older ones stop when it moves on
let readAloudRefused = false; // the viewer switched reading aloud off: do not route around that

let speaking = false;
let trouble = "";
export const isSpeaking = () => speaking;
export const speechTrouble = () => trouble;
const hasBrowserVoice = () => !!host().speechSynthesis && typeof host().SpeechSynthesisUtterance === "function";

export async function canSpeak() {
  if (readAloudRefused) return false;
  if (isArtifact() && await capability("tts")) return true;
  return hasBrowserVoice();
}

// On phones Claude draws the sound button itself, and nothing is heard until it is pressed.
let slotListener = null;
let listening = false;
export async function soundSlot(element, onChange) {
  slotListener = element ? onChange ?? null : null;
  const tts = await capability("tts");
  if (!tts?.soundButton) return false;
  try {
    if (!listening && tts.onSound) {
      listening = true;
      tts.onSound((e) => { if (e.drawn) slotListener?.(!!e.on); });
    }
    return await tts.soundButton(element, { tone: "dark" }) === true;
  } catch { return false; }
}

export function onSpeaking(listener) {
  speakingListeners.add(listener);
  return () => speakingListeners.delete(listener);
}

function tell(on) {
  speaking = on;
  for (const listener of [...speakingListeners]) {
    try { listener(on); } catch { /* not our problem */ }
  }
}

// Splits text at paragraph, then sentence, then word breaks.
export function splitSpeech(text, max) {
  const pieces = [];
  for (const paragraph of text.split(/\n+/)) {
    let line = "";
    for (const sentence of paragraph.match(/[^.!?]+[.!?]*["'\u201d\u2019)]*\s*|[.!?]+\s*/g) ?? []) {
      if (line && line.length + sentence.length > max) { pieces.push(line.trim()); line = ""; }
      line += sentence;
      while (line.length > max) {
        const cut = line.lastIndexOf(" ", max);
        const at = cut > 0 ? cut : max;
        pieces.push(line.slice(0, at).trim());
        line = line.slice(at);
      }
    }
    if (line.trim()) pieces.push(line.trim());
  }
  return pieces.filter(Boolean);
}

export async function speak(text, { voice, rate, device } = {}) {
  let room = MAX_SPOKEN;
  const parts = (Array.isArray(text) ? text : [{ text }]).map((part) => {
    const words = String(part?.text ?? "").slice(0, room).trim();
    room -= words.length;
    return { ...part, text: words };
  }).filter((part) => part.text);
  if (!parts.length) return false;
  if (readAloudRefused) { trouble = "not_granted"; return false; }
  const mine = ++reading;
  trouble = "";
  tell(true);
  try {
    // Outside Claude nothing is awaited first: some browsers only speak straight from the tap.
    const tts = isArtifact() ? await within(capability("tts"), TTS_WAIT_MS) : null;
    if (mine !== reading) return false;
    return tts ? await speakWithClaude(tts, parts, { voice, rate, mine }) : await speakWithBrowser(parts, { rate, device, mine });
  } catch {
    return false;
  } finally {
    if (mine === reading) tell(false);
  }
}

async function speakWithClaude(tts, parts, { voice, rate, mine }) {
  const options = {};
  if (voice) options.voice = voice;
  if (rate) options.rate = rate;
  const lines = parts.flatMap((part) => splitSpeech(part.text, LINE_CHARS).map((line) => (part.voice ? { text: line, voice: part.voice } : { text: line }))).slice(0, 100);
  try {
    await tts.speak(lines.length === 1 && !lines[0].voice ? lines[0].text : lines, options);
    return true;
  } catch (err) {
    if (err?.code === "not_granted") readAloudRefused = true;
    if (mine === reading) trouble = err?.code === "stopped" ? err.reason || "" : err?.code || "upstream_error";
    return false;
  }
}

// ---- the device's own voice

const FRAGMENT = 26;          // shorter than this and it stays with its neighbour: a new voice for one word sounds broken
const tag = (lang) => String(lang || "").replace("_", "-").toLowerCase();
const JOKES = /albert|bad news|bahh|bells|boing|bubbles|cellos|good news|jester|organ|superstar|trinoids|whisper|wobble|zarvox|eddy|flo\b|grandma|grandpa|reed|rocko|sandy|shelley|espeak|compact/i;
function goodness(voice, home) {
  let n = 0;
  if (tag(voice.lang) === home) n += 4;
  if (/natural|neural|premium|enhanced|siri/i.test(voice.name)) n += 5;
  else if (/google/i.test(voice.name)) n += 2;
  if (voice.default) n += 2;
  if (JOKES.test(voice.name)) n -= 9;
  return n;
}
/** The English voices on this device, best guess first. Some browsers only know them a moment after they are first asked. */
export function deviceVoices() {
  let all = [];
  try { all = [...(host().speechSynthesis?.getVoices?.() ?? [])]; } catch { /* none to offer */ }
  const home = tag(host().navigator?.language);
  const from = home.startsWith("en") ? home : "en-us";
  return all.filter((v) => tag(v.lang).startsWith("en")).sort((x, y) => goodness(y, from) - goodness(x, from));
}
/** Calls back when the list of voices arrives or changes. Returns a way to stop listening. */
export function onDeviceVoices(listener) {
  const synth = host().speechSynthesis;
  if (!synth?.addEventListener) return () => {};
  synth.addEventListener("voiceschanged", listener);
  return () => synth.removeEventListener("voiceschanged", listener);
}
deviceVoices(); // asking once early is what makes some browsers load them

/** Joins scraps of a paragraph to the line beside them, in the voice of whoever says more. */
export function joinScraps(parts) {
  const out = [];
  for (const part of parts) {
    const last = out[out.length - 1];
    const together = last && part.para !== undefined && last.para === part.para;
    if (together && (last.pitch === part.pitch || Math.min(last.text.length, part.text.length) <= FRAGMENT)) {
      if (part.text.length > last.text.length) last.pitch = part.pitch;
      last.text += " " + part.text;
    } else out.push({ ...part });
  }
  return out;
}

let queued = []; // held on purpose: some browsers drop an utterance nobody holds, and then never say it ended
async function speakWithBrowser(parts, { rate, device, mine }) {
  const synth = host().speechSynthesis;
  const Utterance = host().SpeechSynthesisUtterance;
  if (!synth || typeof Utterance !== "function") { trouble = "unavailable"; return false; }
  if (synth.speaking || synth.pending) synth.cancel();
  const voices = deviceVoices();
  const voice = voices.find((v) => v.voiceURI === device) || voices[0];
  const make = (piece, pitch) => {
    const utterance = new Utterance(piece);
    if (voice) utterance.voice = voice;
    utterance.lang = voice?.lang || "en-US";
    if (rate) utterance.rate = rate;
    if (pitch) utterance.pitch = pitch;
    return utterance;
  };
  // The whole passage is handed over at once, so there is no wait between one line and the next.
  queued = joinScraps(parts).flatMap((part) => splitSpeech(part.text, UTTERANCE_CHARS).map((piece) => make(piece, part.pitch)));
  const spoken = await new Promise((resolve) => {
    queued.forEach((utterance, i) => {
      utterance.onend = () => { if (i === queued.length - 1 || mine !== reading) resolve(true); };
      utterance.onerror = (event) => { if (mine === reading) trouble = event?.error === "not-allowed" ? "no_gesture" : "upstream_error"; resolve(false); };
    });
    for (const utterance of [...queued]) synth.speak(utterance);
  });
  return spoken && mine === reading;
}

export function stopSpeaking() {
  const wasReading = reading;
  reading++;
  if (wasReading) tell(false);
  try { host().speechSynthesis?.cancel(); } catch { /* nothing was playing */ }
  if (isArtifact() && capabilities.has("tts")) {
    capability("tts").then((tts) => tts?.stop()).catch(() => {});
  }
}

// ---------------------------------------------------------------- dictation

// onPartial(text) replaces the last guess, onFinal(text) is settled and can be appended,
// onState("starting" | "listening" | "finishing" | "idle", reason) drives the button.
export async function dictation({ onPartial = () => {}, onFinal = () => {}, onState = () => {} } = {}) {
  if (isArtifact()) {
    const d = await capability("dictation");
    if (!d) return null;
    d.onPartial(({ text }) => onPartial(text));
    d.onFinal(({ text }) => onFinal(text));
    d.onState(({ state, reason }) => onState(state, reason));
    return {
      // Nothing may be awaited before d.start(): it needs the tap itself.
      start: () => d.start().then(() => true, () => false),
      stop: () => d.stop().then(() => true, () => false),
      active: () => d.active(),
    };
  }
  const Recognition = host().SpeechRecognition ?? host().webkitSpeechRecognition;
  return typeof Recognition === "function" ? browserDictation(Recognition, { onPartial, onFinal, onState }) : null;
}

function browserDictation(Recognition, { onPartial, onFinal, onState }) {
  let current = null;
  let reason;
  const start = () => {
    if (current) return Promise.resolve(true);
    return new Promise((resolve) => {
      const r = new Recognition();
      r.lang = host().navigator?.language ?? "en-US";
      r.interimResults = true;
      r.continuous = false;
      reason = undefined;
      r.onstart = () => { onState("listening"); resolve(true); };
      r.onresult = (event) => {
        let guess = "";
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const words = event.results[i][0]?.transcript ?? "";
          if (event.results[i].isFinal) { onPartial(""); onFinal(words); } else guess += words;
        }
        if (guess) onPartial(guess);
      };
      r.onerror = (event) => { reason = event.error === "not-allowed" ? "not_granted" : event.error; };
      r.onend = () => {
        current = null;
        onState("idle", reason ?? "stopped");
        resolve(false); // no effect if it had started
      };
      current = r;
      onState("starting");
      try { r.start(); } catch { r.onend(); }
    });
  };
  return {
    start,
    stop: () => {
      try { current?.stop(); } catch { /* already over */ }
      return Promise.resolve(true);
    },
    active: () => current !== null,
  };
}

// ---------------------------------------------------------------- haptics, shake, clipboard

const PATTERNS = {
  tap: 8,
  roll: [12, 40, 12, 40, 18],
  success: [18, 50, 30],
  fail: 70,
  crit: [30, 40, 30, 40, 90],
  hit: 40,
  level: [20, 60, 20, 60, 20, 60, 120],
};

export function haptic(pattern = "tap") {
  try {
    const navigator = host().navigator;
    if (typeof navigator?.vibrate !== "function") return false;
    const beats = Object.hasOwn(PATTERNS, pattern) ? PATTERNS[pattern] : pattern;
    const valid = typeof beats === "number" || Array.isArray(beats);
    return valid ? Boolean(navigator.vibrate(beats)) : false;
  } catch { return false; }
}

const SHAKE_JOLT = 14;        // change in acceleration, m/s2, that counts as a jolt
const SHAKE_JOLTS = 3;
const SHAKE_WINDOW_MS = 900;
const SHAKE_REST_MS = 1400;

export async function enableShake(onShake) {
  const Motion = host().DeviceMotionEvent;
  if (isArtifact() || typeof Motion !== "function" || typeof host().addEventListener !== "function") return false;
  try {
    // iOS asks the player, and only when called from a tap.
    if (typeof Motion.requestPermission === "function" && (await Motion.requestPermission()) !== "granted") return false;
  } catch { return false; }
  let last = null;
  let jolts = [];
  let quietUntil = 0;
  const handler = (event) => {
    const a = event.accelerationIncludingGravity ?? event.acceleration;
    if (!a || a.x == null) return;
    const now = event.timeStamp ?? 0;
    if (last) {
      const jolt = Math.abs(a.x - last.x) + Math.abs(a.y - last.y) + Math.abs(a.z - last.z);
      if (jolt > SHAKE_JOLT) jolts.push(now);
    }
    last = { x: a.x, y: a.y, z: a.z };
    jolts = jolts.filter((t) => now - t < SHAKE_WINDOW_MS);
    if (jolts.length >= SHAKE_JOLTS && now >= quietUntil) {
      jolts = [];
      quietUntil = now + SHAKE_REST_MS;
      onShake();
    }
  };
  host().addEventListener("devicemotion", handler);
  return () => host().removeEventListener("devicemotion", handler);
}

export async function copyText(text) {
  const value = String(text ?? "");
  try {
    await host().navigator.clipboard.writeText(value);
    return true;
  } catch { /* blocked in some frames: use the older way */ }
  const document = host().document;
  if (!document?.body) return false;
  const area = document.createElement("textarea");
  area.value = value;
  area.setAttribute("readonly", "");
  area.style.cssText = "position:fixed;top:0;left:0;opacity:0;font-size:16px";
  document.body.append(area);
  try {
    area.select();
    area.setSelectionRange(0, value.length); // iOS
    return Boolean(document.execCommand("copy"));
  } catch { return false; } finally { area.remove(); }
}

// Start resolving the slow ones now, so the first tap finds them ready.
if (isArtifact()) {
  capability("tts");
  capability("dictation");
}
