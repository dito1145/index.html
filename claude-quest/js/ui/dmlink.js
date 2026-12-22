// The one place that knows whether a live DM is at the table.
import { app, changeSettings } from "./core.js";
import * as transports from "../dm/transport.js";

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
