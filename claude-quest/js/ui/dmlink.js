// The one place that knows whether a live DM is at the table.
import { app, engine, changeSettings } from "./core.js";
import * as transports from "../dm/transport.js";
import * as offline from "../dm/fallback.js";
import * as swarm from "../dm/swarm.js";

export const inArtifact = () => { try { return transports.inArtifact(); } catch (_) { return false; } };
export const savedKey = () => { try { return transports.savedKey(); } catch (_) { return ""; } };

let watching = false;
function watch() {
  if (watching || !transports.onTransportChange) return;
  watching = true;
  transports.onTransportChange((transport) => { if (app.settings.liveDm) app.transport = transport; });
}

/** Connects if the player has asked for a live DM. Returns the transport or null. */
export async function connect({ key, remember, waitMs } = {}) {
  watch();
  if (!app.settings.liveDm) { app.transport = null; return null; }
  try { app.transport = await transports.getTransport({ key, remember, waitMs }); } catch (_) { app.transport = null; }
  return app.transport;
}

export async function setLive(on, options) {
  await changeSettings({ liveDm: !!on });
  return connect(options);
}

export async function forgetKey() {
  try { transports.forgetKey(); } catch (_) { /* nothing stored */ }
  app.transport = null;
  await changeSettings({ liveDm: false });
}

/** True for errors that mean the live DM is gone for this session rather than briefly away. */
export const goneForGood = (error) => !!(error && error.hide);

const PHASES = {
  intent: "Reading your intent", rules: "Reading your intent", arbiter: "Reading your intent",
  roll: "Rolling", dice: "Rolling",
  world: "The world reacts", npc: "The world reacts", react: "The world reacts",
  narrate: "Telling it", story: "Telling it", telling: "Telling it",
};
/** A readable label for whatever the live DM calls its current stage. */
export function phaseText(phase) {
  const id = typeof phase === "string" ? phase : (phase && (phase.label || phase.phase || phase.id)) || "";
  if (PHASES[id]) return PHASES[id];
  const near = Object.keys(PHASES).find((k) => id.toLowerCase().includes(k));
  return near ? PHASES[near] : / /.test(id) ? id : PHASES.intent;
}

/**
 * Plays something the player typed (or an improvised choice) through the live DM, or the written answers.
 * Nothing is committed here. Throws a DMError the caller can show; the player's words are the caller's to keep.
 */
export async function playText({ text, choice, onLive, onPhase, onText, onEvents, signal }) {
  const state = app.state;
  const ruling = choice ? choice.ruling : undefined;
  const transport = app.settings.liveDm ? app.transport || (await connect()) : null;
  if (!transport) return offline.offlineFreeText({ state, text, ruling, engine });
  if (onLive) onLive();
  let told = false;
  return swarm.playFreeText({
    state, text, ruling, transport, engine, signal,
    onPhase: (phase, data) => {
      if (onPhase) onPhase(phaseText(phase));
      const events = (data && (data.events || (Array.isArray(data) ? data : null))) || (phase && phase.events);
      if (events && !told && onEvents) { told = true; onEvents(events); }
    },
    onText,
  });
}
export const cancelled = (error) => !!(error && (error.code === "cancelled" || error.name === "AbortError"));
export const reason = (error) => (error && error.name === "DMError" && error.message) || "The answer did not come through.";
