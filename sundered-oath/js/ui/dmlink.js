// The one place that knows whether a live DM is at the table.
import { app, engine, changeSettings, toast } from "./core.js";
import * as transports from "../dm/transport.js";
import * as offline from "../dm/fallback.js";
import * as swarm from "../dm/swarm.js";

export const inArtifact = () => { try { return transports.inArtifact(); } catch (_) { return false; } };
export const savedKey = () => { try { return transports.savedKey(); } catch (_) { return ""; } };

let left = false; // the live DM said it cannot come back this session
let watching = false;
function watch() {
  if (watching || !transports.onTransportChange) return;
  watching = true;
  transports.onTransportChange((transport) => { if (app.settings.liveDm && !left) app.transport = transport; });
}

/** Connects if the player has asked for a live DM. Returns the transport or null. */
export async function connect({ key, remember, waitMs } = {}) {
  watch();
  if (!app.settings.liveDm || left) { app.transport = null; return null; }
  try { app.transport = await transports.getTransport({ key, remember, waitMs }); } catch (_) { app.transport = null; }
  return app.transport;
}

export async function setLive(on, options) {
  left = false;
  await changeSettings({ liveDm: !!on });
  return connect(options);
}

export async function forgetKey() {
  try { transports.forgetKey(); } catch (_) { /* nothing stored */ }
  app.transport = null;
  await changeSettings({ liveDm: false });
}

const PHASES = { reading: "Reading your intent", dice: "Rolling", world: "The world reacts", narrate: "Telling it", done: "Telling it" };
/** A readable label for whatever the live DM calls its current stage. */
export function phaseText(phase) {
  return PHASES[phase] || "Reading your intent";
}

/**
 * Plays something the player typed (or an improvised choice) through the live DM, or the written answers.
 * Nothing is committed here. Throws a DMError the caller can show; the player's words are the caller's to keep.
 */
export async function playText({ text, choice, written, onLive, onPhase, onText, onEvents, signal }) {
  const state = app.state;
  const ruling = choice ? choice.ruling : undefined;
  const fromTheBook = () => offline.offlineFreeText({ state, text, ruling, engine });
  const transport = app.settings.liveDm && !written ? app.transport || (await connect()) : null;
  if (!transport) return fromTheBook();
  if (onLive) onLive();
  const playing = swarm.playFreeText({
    state, text, ruling, transport, engine, signal,
    onPhase: (phase, data) => {
      if (onPhase) onPhase(phaseText(phase));
      if (phase === "dice" && data && data.events && onEvents) onEvents(data.events);
    },
    onText,
  });
  return playing.catch((error) => {
    if (!error || !error.hide || cancelled(error)) throw error;
    // It is not coming back this session: stop asking, and let the written story answer these same words.
    left = true;
    app.transport = null;
    toast(reason(error) + " The written story carries on.", { glyph: "info", ms: 5000 });
    return fromTheBook();
  });
}

/** One paragraph for the quiet after a won fight. Off unless the player asked for it, since it costs a request. */
export function closingWords({ events, before, onText, signal }) {
  if (!app.settings.fightWords || !app.settings.liveDm || !app.transport) return null;
  return swarm.narrateCombatEnd({ state: app.state, events, before, transport: app.transport, engine, onText, signal });
}
export const remember = (state, narrative) => swarm.remember(state, { narrative, choices: state.aiChoices || [] });
export const cancelled = (error) => !!(error && (error.code === "cancelled" || error.name === "AbortError"));
export const reason = (error) => (error && error.name === "DMError" && error.message) || "The answer did not come through.";
