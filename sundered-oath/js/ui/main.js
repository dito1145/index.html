// Boot: settings, storage, screens, then the title. Everything else is reached from there.
import { app, engine, store, loadSettings, applySettings, screen, go, resume, audio, hush, report, toast, ico } from "./core.js";
import { h } from "./dom.js";
import { titleScreen } from "./title.js";
import { createScreen } from "./create.js";
import { storyScreen } from "./story.js";
import { combatScreen } from "./combat.js";
import { endingScreen } from "./endings.js";
import { connect, inArtifact } from "./dmlink.js";

screen("title", titleScreen);
screen("create", createScreen);
screen("story", storyScreen);
screen("combat", combatScreen);
screen("ending", endingScreen);

// ------------------------------------------------------------ the page around the game
/** Keeps the app the height of what can be seen, so the keyboard never covers the line you type in. */
function fitViewport() {
  const view = window.visualViewport;
  if (!view) return;
  const root = document.documentElement;
  const fit = () => {
    const typing = document.activeElement && /^(INPUT|TEXTAREA)$/.test(document.activeElement.tagName);
    const covered = window.innerHeight - view.height > 120 && view.scale < 1.05;
    if (typing && covered) {
      root.style.setProperty("--app-h", view.height + "px");
      root.classList.add("keyboard");
      window.scrollTo(0, 0);
    } else {
      root.style.removeProperty("--app-h");
      root.classList.toggle("keyboard", !!typing && window.innerHeight < 480);
    }
  };
  view.addEventListener("resize", fit);
  document.addEventListener("focusout", () => setTimeout(fit, 60));
}

function firstTouch() {
  audio.unlock();
}

function leaving() {
  hush();
  try { if (app.state && app.screen !== "title") store.flushSave(app.state); } catch (_) { /* the last autosave stands */ }
}

function offlineReady() {
  if (!("serviceWorker" in navigator) || inArtifact()) return;
  const local = /^(localhost|127\.|\[::1\])/.test(location.hostname);
  let framed = true;
  try { framed = window.self !== window.top; } catch (_) { /* framed by another site */ }
  if (framed || (location.protocol !== "https:" && !local)) return;
  const hadOne = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.register("./sw.js", { scope: "./" }).then((reg) => {
    reg.addEventListener("updatefound", () => {
      const fresh = reg.installing;
      if (!fresh) return;
      fresh.addEventListener("statechange", () => {
        if (fresh.state === "activated" && hadOne) toast("A new version is ready. It opens next time.", { glyph: "info" });
      });
    });
  }).catch(() => { /* the game plays without it */ });
}

window.addEventListener("pointerdown", firstTouch, { once: true, capture: true });
window.addEventListener("keydown", firstTouch, { once: true, capture: true });
window.addEventListener("pagehide", leaving);
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") leaving(); });
matchMedia("(prefers-reduced-motion: reduce)").addEventListener?.("change", applySettings);
window.addEventListener("unhandledrejection", (event) => { console.error(event.reason); event.preventDefault(); });

/** A republished artifact reloads the page: hand the running game to the new one. */
function handOver() {
  const hot = window.claude && window.claude.hot;
  if (!hot || !hot.snapshot) return;
  hot.snapshot(() => ({ game: app.state && app.screen !== "title" ? app.state : null }));
}

async function start(data = {}) {
  await loadSettings();
  audio.load();
  fitViewport();
  handOver();
  offlineReady();
  if (app.settings.liveDm) connect({ waitMs: 15000 }).catch(() => {});
  try {
    if (data && data.game && data.game.hero) {
      app.state = data.game;
      return resume({ restored: true });
    }
    // A reload lands back in the middle of the story, not on the title.
    const id = sessionGame();
    if (id) {
      const state = await store.loadSave(id);
      if (state) { app.state = state; return resume({ restored: true }); }
    }
  } catch (error) { report(error, "That journey would not open. It is still in Load."); }
  go("title");
}

const TAB = "cq.playing";
function sessionGame() { try { return sessionStorage.getItem(TAB); } catch (_) { return null; } }
/** Remembers, for this tab only, that a game is open. */
app.mark = (id) => { try { if (id) sessionStorage.setItem(TAB, id); else sessionStorage.removeItem(TAB); } catch (_) { /* fine */ } };

function broken(error) {
  console.error(error);
  document.getElementById("screen").replaceChildren(h("div", { class: "boot" }, h("p", { class: "boot-title", text: "The lantern went out" }),
    h("p", { text: "The game could not start. Your saves are safe." }), h("button", { type: "button", class: "btn btn-main", onclick: () => location.reload() }, ico("dice"), "Try again")));
}

if (typeof engine.createGame !== "function") broken(new Error("engine missing"));
else if (window.claude && window.claude.hot && window.claude.hot.ready) window.claude.hot.ready((data) => start(data || {}).catch(broken));
else start((window.claude && window.claude.hot && window.claude.hot.data) || {}).catch(broken);

if (/[?&]debug\b/.test(location.search)) window.quest = app;
