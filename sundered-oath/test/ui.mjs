// Drives the real interface in Chromium: node test/ui.mjs [--shots=folder]
// Needs Playwright, either in node_modules or installed globally.
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
function playwright() {
  for (const from of [import.meta.url, path.join(path.dirname(process.execPath), "../lib/node_modules/"), "/usr/lib/node_modules/", "/usr/local/lib/node_modules/"]) {
    try { return createRequire(from)("playwright"); } catch (_) { /* try the next place */ }
  }
  throw new Error("Playwright is not installed. Try: npm install -g playwright");
}
const { chromium } = playwright();
const shots = (process.argv.find((a) => a.startsWith("--shots=")) || "").slice(8);

const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".webmanifest": "application/manifest+json", ".png": "image/png", ".svg": "image/svg+xml" };
// Served under a subpath, as GitHub Pages does.
const server = http.createServer((req, res) => {
  let name = decodeURIComponent(new URL(req.url, "http://x").pathname).replace(/^\/quest\//, "/");
  if (name.endsWith("/")) name += "index.html";
  const file = path.join(ROOT, name);
  if (!file.startsWith(ROOT) || !fs.existsSync(file) || !fs.statSync(file).isFile()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { "content-type": TYPES[path.extname(file)] || "application/octet-stream" });
  fs.createReadStream(file).pipe(res);
});
await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
const HOME = `http://127.0.0.1:${server.address().port}/quest/?debug`;

let passed = 0;
const failures = [];
const check = (ok, what) => { if (ok) passed++; else { failures.push(what); console.log("  FAIL " + what); } };
const browser = await chromium.launch();

async function visit({ w, h, workers = "block", calm = false }) {
  const context = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: w < 900, isMobile: w < 900, serviceWorkers: workers, reducedMotion: calm ? "reduce" : "no-preference" });
  const page = await context.newPage();
  page.setDefaultTimeout(8000);
  const errors = [];
  page.on("console", (m) => { if (m.type() === "error" || (m.type() === "warning" && !/Service Worker registration blocked/.test(m.text()))) errors.push(m.text()); });
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("response", (r) => { if (r.status() >= 400) errors.push(r.status() + " " + r.url()); });
  await page.goto(HOME);
  await page.waitForSelector("#quick-start");
  return { context, page, errors };
}
const shot = (page, name) => (shots ? page.screenshot({ path: path.join(shots, "ui-" + name + ".png") }) : null);

/** Nothing sticks out sideways, and everything you tap is at least 44 px. */
async function layout(page, where) {
  const bad = await page.evaluate(() => {
    const out = [];
    if (document.documentElement.scrollWidth > innerWidth + 1) out.push("page is " + document.documentElement.scrollWidth + " wide");
    for (const el of document.querySelectorAll(".scroller, .sheet-body, .drawer-panel, .hand, .maker-scroll")) if (el.scrollWidth > el.clientWidth + 1) out.push(el.className + " scrolls sideways");
    const top = [...document.querySelectorAll("dialog[open]")].pop() || document;
    for (const el of top.querySelectorAll("button, input:not([type=radio]):not([type=checkbox]), textarea, summary, .set-row")) {
      if (el.closest("[hidden]") || !el.checkVisibility()) continue;
      const box = el.getBoundingClientRect();
      if (box.width && (box.width < 43.5 || box.height < 43.5)) out.push((el.id || el.className || el.tagName) + " is " + Math.round(box.width) + "x" + Math.round(box.height));
    }
    return [...new Set(out)];
  });
  check(!bad.length, where + ": " + bad.join("; "));
}

const state = (page) => page.evaluate(() => { const s = window.quest.state; return s && { scene: s.scene, turn: s.turn, hp: s.hero.hp, combat: s.combat && { round: s.combat.round, hp: s.combat.enemies.map((e) => e.hp) }, level: s.hero.level, name: s.hero.name, screen: window.quest.screen }; });

/** Skips dice and reveals, and takes any level on offer, until there is something to choose. */
async function settle(page) {
  for (let i = 0; i < 90; i++) {
    const ready = await page.evaluate(() => {
      const roll = document.querySelector("dialog.roll");
      if (roll) { roll.dispatchEvent(new PointerEvent("pointerup", { bubbles: true })); return false; }
      const level = document.querySelector(".sheet-level[open]");
      if (level) {
        const pick = level.querySelector(".learn-main[aria-checked=false]");
        if (pick && !level.querySelector(".learn-main[aria-checked=true]")) pick.click();
        const stat = level.querySelector(".stat-opt:not(:disabled)");
        if (stat && !level.querySelector(".stat-opt[aria-checked=true]")) stat.click();
        level.querySelector("#level-confirm").click();
        return false;
      }
      const banner = document.querySelector(".banner");
      if (banner) { banner.click(); return false; }
      if (window.quest.busy) { const f = document.querySelector(".fight"); if (f) f.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true })); return false; }
      const beat = document.querySelector(".beat:not(.shown)");
      if (beat) { beat.click(); return false; }
      return !!document.querySelector(".choices .choice, .hand .card, #stay");
    });
    if (ready) return;
    await page.waitForTimeout(90);
  }
  throw new Error("never settled: " + await page.evaluate(() => JSON.stringify({ scene: window.quest.state.scene, screen: window.quest.screen, busy: window.quest.busy, dialog: [...document.querySelectorAll("dialog[open]")].map((d) => d.className), choices: document.querySelector(".choices, .hand")?.innerText.slice(0, 200) })));
}

/** Plays a fight from the player's side of the screen until it ends. Returns the number of turns taken. */
async function fight(page) {
  let turns = 0;
  for (; turns < 160; turns++) {
    await settle(page);
    if ((await state(page)).screen !== "combat") return turns;
    await page.click("#tab-main");
    const card = await page.$(".hand .card-main:not([aria-disabled=true])");
    if (card) {
      await card.click();
      const target = await page.$(".foe.target .foe-press");
      if (target) await target.click();
    } else await page.click("#end-turn");
  }
  return turns;
}

async function playthrough(w, h) {
  console.log(`${w} x ${h}`);
  const { context, page, errors } = await visit({ w, h });
  await layout(page, "title");
  await shot(page, "title-" + w);
  await page.click("#new-journey");
  await page.waitForSelector("#begin");
  await page.click("#surprise");
  await layout(page, "creation");
  await page.fill("#hero-name", "Kevin");
  await shot(page, "create-" + w);
  await page.click("#begin");
  await settle(page);
  check((await state(page)).name === "Kevin", "the name chosen is the name used");
  await layout(page, "first scene");
  await shot(page, "story-" + w);

  let steps = 0;
  let fights = 0;
  let reloaded = false;
  for (let i = 0; steps < 20 && i < 60; i++) {
    await settle(page);
    const now = await state(page);
    if (now.screen === "ending") break;
    if (now.screen === "combat") {
      if (!reloaded) {
        reloaded = true;
        await layout(page, "combat");
        await shot(page, "combat-" + w);
        await page.click(".hand .card-main:not([aria-disabled=true])");
        const target = await page.$(".foe.target .foe-press");
        if (target) await target.click();
        await settle(page);
        const before = await state(page);
        await page.reload();
        await page.waitForFunction(() => window.quest && window.quest.state);
        await settle(page);
        check(JSON.stringify(await state(page)) === JSON.stringify(before), "a reload in a fight resumes exactly");
        if ((await state(page)).screen !== "combat") continue;
      }
      const turns = await fight(page);
      check(turns < 160, "the fight ends");
      fights++;
      steps++;
      continue;
    }
    const battle = await page.$("#to-battle");
    if (battle) { await battle.click(); await page.waitForSelector(".fight"); continue; }
    const cards = await page.$$("[data-choice]");
    if (!cards.length) { const on = await page.$("#travel, #the-end"); if (!on) break; await on.click(); await page.waitForTimeout(400); const to = await page.$("dialog[open] .choice"); if (to) await to.click(); steps++; continue; }
    const boost = await page.$(".boost[aria-pressed=false]");
    if (boost) await boost.click();
    await cards[(steps * 7) % cards.length].click();
    steps++;
  }
  check(steps >= 20, "twenty steps were played, got " + steps);
  check(fights > 0, "a whole fight was played");

  await settle(page);
  const at = await state(page);
  await page.reload();
  await page.waitForFunction(() => window.quest && window.quest.state);
  await settle(page);
  check(JSON.stringify(await state(page)) === JSON.stringify(at), "a reload in the story resumes exactly");

  // Free text with no live DM.
  if (at.screen === "story" && await page.isVisible("#say")) {
    await page.fill("#say", "I look around carefully and listen");
    await page.click("#send");
    await settle(page);
    check((await state(page)).turn > at.turn || await page.evaluate(() => document.querySelectorAll(".beat").length > 1), "typing something offline gets an answer");
    check(await page.inputValue("#say").catch(() => "") === "", "the line is cleared once it is answered");
    await shot(page, "freetext-" + w);
  } else check(false, "the typing line was not on screen at " + at.scene);

  // The sheet, the market and the settings.
  if ((await state(page)).screen === "story") {
    await page.click("#open-sheet");
    for (const tab of ["self", "pack", "people", "journal", "clock"]) {
      await page.click("#d-" + tab);
      check(await page.evaluate(() => document.querySelector(".drawer-panel").childElementCount > 0), tab + " tab has something in it");
      await layout(page, tab + " tab");
    }
    await page.click("dialog[open] .sheet-close");
    await page.waitForSelector("dialog", { state: "detached" });
    await page.click("#open-menu");
    await layout(page, "settings");
    await page.click("dialog[open] #to-title");
    await page.waitForSelector("#continue");
    await page.click("#continue");
    await settle(page);
    check((await state(page)).scene, "Continue opens the save");
  }
  check(!errors.length, "console: " + [...new Set(errors)].slice(0, 5).join(" | "));
  await context.close();
}

/** Parts a random twenty steps may miss, reached by editing the saved state. */
async function setPieces() {
  console.log("market, level up, endings, saves");
  const { context, page, errors } = await visit({ w: 390, h: 844, calm: true });
  await page.click("#quick-start");
  await settle(page);
  const jump = (patch, screen, args) => page.evaluate(async ([p, to, a]) => {
    const core = await import(new URL("./js/ui/core.js", document.baseURI).href);
    const s = structuredClone(core.app.state);
    Object.assign(s, p.state || {});
    Object.assign(s.hero, p.hero || {});
    await core.commit(s);
    core.go(to, a || {});
  }, [patch, screen, args]);

  await jump({ state: { scene: "hub.market" }, hero: { gold: 60 } }, "story", { restored: true });
  await settle(page);
  await page.click("#open-market");
  await layout(page, "market");
  await page.click("dialog[open] .price:not(:disabled):not([aria-disabled=true])");
  check(await page.evaluate(() => window.quest.state.hero.gold) < 60, "buying costs gold");
  await page.click("dialog[open] .sheet-close");
  await page.waitForSelector("dialog", { state: "detached" });

  await jump({ state: { pendingLevels: 1 } }, "story", { restored: true });
  await page.waitForSelector(".sheet-level[open]");
  await layout(page, "level up");
  const level = (await state(page)).level;
  await settle(page);
  check((await state(page)).level === level + 1, "a level can be taken");

  await jump({ state: { ending: "rewritten" } }, "ending");
  await page.waitForSelector(".ending-title");
  await layout(page, "ending");
  await jump({ state: { ending: null } }, "title");
  await page.waitForSelector("#continue");
  await page.click("#load-game");
  await page.waitForSelector(".save");
  check(await page.$$eval(".save", (n) => n.length) === 1, "the save is listed once");
  await page.click(".save .btn-quiet");
  await page.waitForSelector(".sheet-ask[open]");
  await page.click(".sheet-ask .btn-danger");
  await page.waitForFunction(() => !document.querySelector(".save"));
  check(true, "a save can be deleted");
  check(!errors.length, "console: " + [...new Set(errors)].slice(0, 5).join(" | "));
  await context.close();
}

async function offline() {
  console.log("offline");
  const listed = [...fs.readFileSync(path.join(ROOT, "sw.js"), "utf8").matchAll(/"\.\/([^"]+)"/g)].map((m) => m[1]);
  const walk = (dir) => fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? walk(dir + "/" + f.name) : [dir + "/" + f.name]));
  const missing = walk("js").filter((f) => !listed.includes(f));
  const ghosts = listed.filter((f) => !fs.existsSync(path.join(ROOT, f)));
  check(!missing.length, "sw.js does not list " + missing.join(", "));
  check(!ghosts.length, "sw.js lists files that do not exist: " + ghosts.join(", "));
  const { context, page, errors } = await visit({ w: 390, h: 844, workers: "allow" });
  await page.waitForFunction(() => navigator.serviceWorker.controller, null, { timeout: 15000 }).catch(() => {});
  check(await page.evaluate(() => !!navigator.serviceWorker.controller), "the service worker takes over");
  await context.setOffline(true);
  await page.reload();
  await page.waitForSelector("#quick-start");
  await page.click("#quick-start");
  await settle(page);
  check((await state(page)).screen === "story", "the game starts with no network");
  check(!errors.length, "console: " + [...new Set(errors)].slice(0, 5).join(" | "));
  await context.close();
}

for (const run of [() => playthrough(390, 844), () => playthrough(360, 640), () => playthrough(1024, 768), setPieces, offline]) {
  try { await run(); } catch (error) { failures.push(error.message.split("\n").slice(0, 3).join(" ")); console.log("  FAIL " + error.message.split("\n").slice(0, 3).join(" ")); }
}
await browser.close();
server.close();
console.log(`${passed} checks passed, ${failures.length} failed`);
process.exitCode = failures.length ? 1 : 0;
