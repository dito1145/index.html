// One interface over two ways to reach Claude.
//
//   const t = await getTransport({ key, remember });
//   null                               no live DM here, play offline
//   { kind: "artifact" | "key", ask }  a live DM
//
//   await t.ask({ prompt, tier: "fast" | "story", json, schema, onText, signal, maxTokens })
//     prompt   a string, or { system, user }: fixed instructions apart from this turn's data
//     json     true resolves to a parsed value, false to the text of the reply
//     schema   JSON schema, used only by the key transport
//     onText   receives the WHOLE text so far, each time it grows
//
// Every failure is a DMError. Nothing here retries: the player decides whether to try again.

export const FAST_MODEL = "claude-haiku-4-5";
export const STORY_MODEL = "claude-sonnet-5-6";

const API_URL = "https://api.anthropic.com/v1/messages";
const API_VERSION = "2023-06-01";
const KEY_SLOT = "sundered-oath.key";
const FAST_MAX_TOKENS = 1000;
const STORY_MAX_TOKENS = 4000; // thinking counts against this
const ARTIFACT_WAIT_MS = 15000;
const IDLE_TIMEOUT_MS = 75000; // the API pings a quiet stream well inside this
const MAX_REPLY_CHARS = 60000;

// ---------------------------------------------------------------- errors

// Codes that mean "no live DM in this session": hide it and stop asking.
export const HIDE_CODES = new Set([
  "not_granted", "sampling_disabled", "not_declared", "capability_disabled", "capability_removed",
]);

const MESSAGES = {
  not_granted: "The live DM is off for this session. The written campaign carries on without it.",
  sampling_disabled: "Claude is not available on this account. The written campaign works without it.",
  not_declared: "This copy of the game has no live DM. The written campaign works without it.",
  capability_disabled: "The live DM cannot run in this view. The written campaign works without it.",
  capability_removed: "The live DM cannot run in this view. The written campaign works without it.",
  rate_limited: "The DM needs a short rest. Give it a minute, or carry on with the written choices.",
  usage_limit: "You have reached your Claude usage limit for now. The written campaign carries on without it.",
  session_expired: "Your Claude session has ended. Sign in again to bring the live DM back.",
  refused: "The DM passes on that one. Try putting it another way.",
  empty_completion: "The DM opened their mouth and nothing came out. Try a simpler wording.",
  invalid_json: "The DM lost their notes for a moment. Try that again.",
  upstream_error: "The DM was called away from the table. Try again in a moment.",
  overloaded: "Every DM in the Vale is busy just now. Try again in a moment.",
  cancelled: "Stopped.",
  prompt_too_large: "That was a lot to say at once. Try a shorter version.",
  invalid_request: "The DM could not make sense of that request. The written choices still work.",
  bad_key: "That API key was not accepted. Check it in settings.",
  no_credit: "That API key has no credit left. Top it up, or play on with the written choices.",
  network: "No connection to the DM. The written campaign works offline.",
  timeout: "The DM took too long to answer. Try again, or use the written choices.",
};

export class DMError extends Error {
  constructor(code, { reason = null, partial = null, status = null } = {}) {
    const known = Object.hasOwn(MESSAGES, code) ? code : "upstream_error";
    super(MESSAGES[Object.hasOwn(MESSAGES, reason ?? "") ? reason : known]);
    this.name = "DMError";
    this.code = known;
    this.reason = reason;
    this.status = status;
    this.partial = partial; // text that may stay on screen; always null after a refusal
    this.hide = HIDE_CODES.has(known);
    this.canContinueOffline = known !== "cancelled";
  }
}

export function isCancel(err) {
  return err?.code === "cancelled" || err?.name === "AbortError";
}

// Any thrown value becomes a DMError. Raw messages never reach the player.
export function toDMError(err, signal) {
  if (err instanceof DMError) return err;
  if (signal?.aborted || isCancel(err)) return new DMError("cancelled", { partial: textOrNull(err?.text) });
  const code = typeof err?.code === "string" ? err.code : null;
  if (code && Object.hasOwn(MESSAGES, code)) {
    return new DMError(code, {
      reason: err.reason === "usage_limit" ? "usage_limit" : null,
      partial: code === "refused" ? null : textOrNull(err.text),
    });
  }
  if (code === "transform_error" || code === "queue_overflow") return new DMError("invalid_request");
  const failure = new DMError("upstream_error", { partial: textOrNull(err?.text) });
  if (err instanceof Error) failure.cause = err; // for the console, never for the player
  return failure;
}

const textOrNull = (v) => (typeof v === "string" && v.trim() ? v : null);

// ---------------------------------------------------------------- lenient JSON

const UNSAFE_KEYS = new Set(["__proto__", "constructor", "prototype"]);
const reviver = (key, value) => (UNSAFE_KEYS.has(key) ? undefined : value);

// Reads the first JSON object or array in a string: tolerates code fences, chatter around it,
// trailing commas, and a tail that was cut off. Returns undefined when nothing is usable.
export function parseLoose(text) {
  if (typeof text !== "string") return undefined;
  const start = text.search(/[[{]/);
  if (start < 0) return undefined;
  const { body, open } = scanJson(text.slice(start, start + MAX_REPLY_CHARS));
  for (const candidate of open.length ? repairs(body, open) : [body, dropCommas(body)]) {
    try {
      const value = JSON.parse(candidate, reviver);
      if (!open.length || Object.keys(value).length) return value; // a repair that saved nothing is no repair
    } catch { /* try the next repair */ }
  }
  return undefined;
}

const dropCommas = (s) => s.replace(/,\s*([\]}])/g, "$1");

// The balanced value at the start of s, or all of s with the brackets still open.
function scanJson(s) {
  const open = [];
  let inString = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (inString) {
      if (c === "\\") i++;
      else if (c === '"') inString = false;
    } else if (c === '"') inString = true;
    else if (c === "{") open.push("}");
    else if (c === "[") open.push("]");
    else if (c === "}" || c === "]") {
      open.pop();
      if (!open.length) return { body: s.slice(0, i + 1), open };
    }
  }
  return { body: s, open };
}

// A cut-off value: keep everything up to the last complete object inside it.
function* repairs(body, open) {
  yield dropCommas(body + open.slice().reverse().join(""));
  let end = body.lastIndexOf("}");
  for (let tries = 0; end > 0 && tries < 6; tries++) {
    const head = body.slice(0, end + 1);
    const rest = scanJson(head).open;
    yield dropCommas(head + rest.slice().reverse().join(""));
    end = body.lastIndexOf("}", end - 1);
  }
}

// ---------------------------------------------------------------- choosing a transport

const host = () => (typeof window !== "undefined" ? window : globalThis);

let samplePromise = null;   // resolves to the sample function or null, however long it takes
let hiddenCode = null;      // set once a call says the live DM is gone for this session
let memoryKey = "";
const listeners = new Set();

export function inArtifact() {
  return typeof host().claude?.use === "function";
}

// Called with a transport when one turns up late, and with null when the live DM goes away.
export function onTransportChange(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function announce(transport) {
  for (const listener of [...listeners]) {
    try { listener(transport); } catch { /* a broken listener must not break the DM */ }
  }
}

// The code that hid the live DM in this session, or null.
export const transportHidden = () => hiddenCode;

function artifactSample() {
  samplePromise ??= Promise.resolve()
    .then(() => host().claude.use("sample"))
    .then((sample) => (typeof sample === "function" ? sample : null))
    .catch(() => null);
  return samplePromise;
}

// key: the player's own API key. remember: true stores it on this device, false forgets a stored
// one, undefined leaves storage alone. Without a key, the stored one is used if there is one.
// Resolves within waitMs. If the artifact answers later, onTransportChange listeners hear of it.
export async function getTransport({ key, remember, waitMs = ARTIFACT_WAIT_MS } = {}) {
  if (inArtifact()) {
    // An artifact page cannot reach the API directly, so a key would be no use there.
    if (hiddenCode) return null;
    const pending = artifactSample();
    const LATE = Symbol("late");
    let timer;
    const late = new Promise((resolve) => { timer = setTimeout(resolve, waitMs, LATE); });
    const sample = await Promise.race([pending, late]);
    clearTimeout(timer);
    if (sample === LATE) {
      pending.then((s) => { if (s && !hiddenCode) announce(artifactTransport(s)); });
      return null;
    }
    return sample && !hiddenCode ? artifactTransport(sample) : null;
  }
  if (typeof key === "string") memoryKey = key.trim();
  if (remember === true) writeKey(memoryKey);
  if (remember === false) writeKey("");
  const useKey = memoryKey || savedKey();
  return useKey ? keyTransport(useKey) : null;
}

export function savedKey() {
  try { return host().localStorage?.getItem(KEY_SLOT) ?? ""; } catch { return ""; }
}

export function forgetKey() {
  memoryKey = "";
  writeKey("");
}

function writeKey(value) {
  try {
    if (value) host().localStorage?.setItem(KEY_SLOT, value);
    else host().localStorage?.removeItem(KEY_SLOT);
  } catch { /* private mode: the key lives in memory only */ }
}

// For tests: forget everything this module remembers.
export function resetTransport() {
  samplePromise = null;
  hiddenCode = null;
  memoryKey = "";
  listeners.clear();
}

// ---------------------------------------------------------------- inside a claude.ai artifact

const joinPrompt = (p) => (typeof p === "string" ? p : `${p.system}\n\n${p.user}`);

export function artifactTransport(sample) {
  return {
    kind: "artifact",
    async ask({ prompt, tier = "story", json = false, onText, signal }) {
      if (signal?.aborted) throw new DMError("cancelled");
      const options = { modelTier: tier === "fast" ? "quick" : "default", cache: false };
      if (signal) options.signal = signal;
      if (onText) options.onText = ({ text }) => onText(text);
      try {
        if (json) return await sample.json(joinPrompt(prompt), options);
        const { text } = await sample(joinPrompt(prompt), options);
        if (!textOrNull(text)) throw new DMError("empty_completion");
        return text; // a cut-off reply still has its opening; the caller fills in the rest
      } catch (err) {
        if (json && err?.code === "invalid_json") {
          const salvaged = parseLoose(err.text);
          if (salvaged !== undefined) return salvaged;
        }
        const failure = toDMError(err, signal);
        if (failure.hide && !hiddenCode) {
          hiddenCode = failure.code;
          announce(null);
        }
        throw failure;
      }
    },
  };
}

// ---------------------------------------------------------------- the player's own API key

function requestBody({ prompt, tier, json, schema, maxTokens }) {
  const parts = typeof prompt === "string" ? { user: prompt } : prompt;
  const fast = tier === "fast";
  const body = {
    model: fast ? FAST_MODEL : STORY_MODEL,
    max_tokens: maxTokens ?? (fast ? FAST_MAX_TOKENS : STORY_MAX_TOKENS),
    stream: true,
    messages: [{ role: "user", content: parts.user }],
  };
  if (parts.system) body.system = parts.system;
  const output = {};
  if (!fast) output.effort = "low"; // Haiku 4.5 rejects effort
  if (json && schema) output.format = { type: "json_schema", schema };
  if (Object.keys(output).length) body.output_config = output;
  return body;
}

export function keyTransport(key, { fetchFn, idleMs = IDLE_TIMEOUT_MS } = {}) {
  return {
    kind: "key",
    async ask({ prompt, tier = "story", json = false, schema, onText, signal, maxTokens }) {
      if (signal?.aborted) throw new DMError("cancelled");
      if (!/^[\x21-\x7e]{8,400}$/.test(key)) throw new DMError("bad_key");

      const control = new AbortController();
      const relay = () => control.abort();
      signal?.addEventListener("abort", relay, { once: true });
      let timedOut = false;
      let timer;
      const alive = () => {
        clearTimeout(timer);
        timer = setTimeout(() => { timedOut = true; control.abort(); }, idleMs);
      };
      try {
        alive();
        const response = await (fetchFn ?? host().fetch.bind(host()))(API_URL, {
          method: "POST",
          headers: {
            "content-type": "application/json",
            "x-api-key": key,
            "anthropic-version": API_VERSION,
            "anthropic-dangerous-direct-browser-access": "true",
          },
          body: JSON.stringify(requestBody({ prompt, tier, json, schema, maxTokens })),
          signal: control.signal,
        });
        if (!response.ok) throw await httpError(response);
        const { text, stop } = await readStream(response, { onText, alive, signal: control.signal });
        return finish(text, stop, json);
      } catch (err) {
        if (timedOut) throw new DMError("timeout");
        if (err instanceof DMError) throw err;
        if (signal?.aborted) throw new DMError("cancelled");
        // fetch and stream reads reject with TypeError when the connection fails.
        throw new DMError(err instanceof TypeError ? "network" : "upstream_error");
      } finally {
        clearTimeout(timer);
        signal?.removeEventListener("abort", relay);
      }
    },
  };
}

// Stop reasons come first: text next to a bad one must not be used.
function finish(text, stop, json) {
  if (stop === "refusal") throw new DMError("refused");
  if (stop === "model_context_window_exceeded") throw new DMError("prompt_too_large");
  if (json) {
    if (stop === "max_tokens" || stop === "schema_enforcement_failed") throw new DMError("invalid_json");
    const value = parseLoose(text);
    if (value === undefined) throw new DMError(textOrNull(text) ? "invalid_json" : "empty_completion");
    return value;
  }
  if (!textOrNull(text)) throw new DMError("empty_completion");
  return text;
}

async function httpError(response) {
  let error = {};
  try { error = (await response.json())?.error ?? {}; } catch { /* the status is enough */ }
  const status = response.status;
  const overSpend = error.details?.error_code === "enforced_spend_limit_reached";
  if (status === 401 || status === 403) return new DMError("bad_key", { status });
  if (status === 402) return new DMError("no_credit", { status });
  if (status === 413) return new DMError("prompt_too_large", { status });
  if (status === 429) return new DMError("rate_limited", { status, reason: overSpend ? "usage_limit" : null });
  if (status === 529) return new DMError("upstream_error", { status, reason: "overloaded" });
  if (status === 408 || status === 504) return new DMError("timeout", { status });
  if (status >= 400 && status < 500) return new DMError("invalid_request", { status });
  return new DMError("upstream_error", { status });
}

function streamError(error) {
  if (error?.type === "overloaded_error") return new DMError("upstream_error", { reason: "overloaded" });
  if (error?.type === "rate_limit_error") return new DMError("rate_limited");
  if (error?.type === "timeout_error") return new DMError("timeout");
  return new DMError("upstream_error");
}

async function readStream(response, { onText, alive, signal }) {
  let text = "";
  let stop = null;
  let done = false;

  const handle = (data) => {
    let event;
    try { event = JSON.parse(data); } catch { return; }
    if (event?.type === "error") throw streamError(event.error);
    if (event?.type === "content_block_delta" && event.delta?.type === "text_delta") {
      text += event.delta.text;
      if (text.length > MAX_REPLY_CHARS) throw new DMError("upstream_error");
      if (onText && !signal.aborted) onText(text);
    } else if (event?.type === "message_delta") {
      stop = event.delta?.stop_reason ?? stop;
    } else if (event?.type === "message_stop") {
      done = true;
    }
  };

  // Server-sent events: "data:" lines, ended by a blank line. Chunks can split anywhere.
  let buffer = "";
  let data = [];
  const feed = (chunk) => {
    buffer += chunk;
    let end;
    while ((end = buffer.indexOf("\n")) >= 0) {
      const line = buffer.slice(0, end).replace(/\r$/, "");
      buffer = buffer.slice(end + 1);
      if (line.startsWith("data:")) data.push(line.slice(5).trimStart());
      else if (line === "" && data.length) {
        const payload = data.join("\n");
        data = [];
        handle(payload);
      }
    }
  };

  if (response.body?.getReader) {
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    try {
      while (!done) {
        const { value, done: ended } = await reader.read();
        alive();
        if (ended) break;
        feed(decoder.decode(value, { stream: true }));
      }
    } finally {
      reader.cancel().catch(() => {});
    }
    feed(decoder.decode());
  } else {
    feed(await response.text()); // very old browsers: no progress, same result
  }
  feed("\n\n");
  if (!done) throw new DMError("upstream_error", { partial: textOrNull(text) });
  return { text, stop };
}
