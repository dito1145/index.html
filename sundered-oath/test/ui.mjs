// Drives the real interface in Chromium: node test/ui.mjs [phone small desk pieces voice offline] [--shots=folder]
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

async function visit({ w, h, workers = "block", calm = false, before }) {
  const context = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: w < 900, isMobile: w < 900, serviceWorkers: workers, reducedMotion: calm ? "reduce" : "no-preference" });
  const page = await context.newPage();
  if (before) await page.addInitScript(before);
  page.setDefaultTimeout(8000);
  const errors = [];
  page.on("console", (m) => { if (m.type() === "error" || (m.type() === "warning" && !/Service Worker registration blocked/.test(m.text()))) errors.push(m.text()); });
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("response", (r) => { if (r.status() >= 400) errors.push(r.status() + " " + r.url()); });
  await page.goto(HOME);
  await page.waitForSelector("#new-journey");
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

/** The shortest way in: Kevin, as he was written. */
async function asKevin(page) {
  await page.click("#new-journey");
  await page.waitForSelector(".maker[data-step=dark]");
  await page.click("#fate");
  await page.waitForSelector(".maker[data-step=sheet]");
  await page.click("#onward");
  await page.waitForSelector(".story");
}

/** Every step of the making, by hand, with a reload in the middle. */
async function makeHero(page, w) {
  const on = async (step) => { await page.waitForSelector(".maker[data-step=" + step + "]"); await layout(page, "making, " + step); await shot(page, "make-" + step + "-" + w); };
  const next = () => page.click("#onward");
  await page.click("#new-journey");
  await on("dark"); await next();
  await on("body"); await page.click("#surprise"); await next();
  await on("face");
  if (await page.$(".swatches .option:nth-child(2)")) await page.click(".swatches .option:nth-child(2)");
  await next();
  await on("calling"); await page.click("#surprise");
  const made = await page.evaluate(() => JSON.parse(sessionStorage.getItem("cq.making")).draft);
  await next();
  await on("scores"); await next();
  await page.waitForSelector(".throw.has");
  await page.waitForFunction(() => !document.querySelector("#fate").disabled);
  await page.click("#fate");
  await page.waitForSelector(".weight", { timeout: 15000 });
  await layout(page, "making, weights");
  const sizes = () => page.$$eval(".weight-n", (n) => n.map((x) => Number(x.textContent)));
  const before = await sizes();
  check(before.every((n) => n >= 3 && n <= 20), "six fair scores: " + before);
  await page.click(".weight:nth-child(1)");
  await page.click(".weight:nth-child(2)");
  await page.waitForFunction(() => !document.querySelector("#onward").disabled);
  const kept = await sizes();
  await next();
  await on("echo");
  check(await page.getAttribute("#onward", "aria-disabled") === "true", "a thing known by heart has to be picked");
  await page.click(".cards .option:nth-child(9)"); await next();
  await on("vow"); await page.fill("#vow-own", "I'll say so when I'm lost"); await next();
  await on("flaw"); await page.click(".cards .option:nth-child(4)");
  await page.reload();
  await page.click("#new-journey");
  await on("flaw");
  check(await page.getAttribute(".cards .option:nth-child(4)", "aria-checked") === "true", "a reload keeps the hero half made");
  await next();
  await on("name"); await page.fill("#hero-name", "Kevin"); await next();
  await on("sheet");
  await next();
  await page.waitForSelector(".story");
  await settle(page);
  const hero = await page.evaluate(() => window.quest.state.hero);
  check(hero.name === "Kevin", "the name chosen is the name used");
  check(hero.species === made.species && hero.cls === made.cls && JSON.stringify(hero.look) === JSON.stringify(made.look), "the body, the calling and the face are the ones chosen");
  check(["str", "dex", "con", "int", "wis", "cha"].every((k, i) => hero.stats[k] === kept[i]), "the scores are the ones thrown and traded");
  check(hero.vow === "I'll say so when I'm lost." && hero.flaw === "keeps" && hero.echo === "asking", "the promise, the flaw and the echo are kept");
}

async function playthrough(w, h) {
  console.log(`${w} x ${h}`);
  const { context, page, errors } = await visit({ w, h });
  await layout(page, "title");
  await shot(page, "title-" + w);
  await makeHero(page, w);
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
  await asKevin(page);
  await settle(page);
  const jump = (patch, screen, args) => page.evaluate(async ([p, to, a]) => {
    const core = await import(new URL("./js/ui/core.js", document.baseURI).href);
    const s = structuredClone(core.app.state);
    Object.assign(s, p.state || {});
    Object.assign(s.hero, p.hero || {});
    await core.commit(s);
    core.go(to, a || {});
  }, [patch, screen, args]);

  // The map: where you are, a way to go somewhere, and never over the words.
  await jump({ state: { scene: "hub.square", visited: { "hub.wake": 1, "hub.tamsin": 1, "hub.coat": 1, "hub.square": 1, "hub.inn": 1 } } }, "story", { restored: true });
  await settle(page);
  check((await page.getAttribute("#open-map", "aria-label")).includes("Ashveil Square"), "the little map knows where you are");
  check((await page.$$(".hud-map [data-npc]")).length >= 2, "and who you have met");
  await page.click("#open-map");
  await layout(page, "map");
  await shot(page, "map");
  check(!(await page.$("dialog[open] [data-npc=vaelor]")), "and gives nobody away");
  await page.click("dialog[open] [data-place=inn] .btn");
  await page.waitForFunction(() => /Lantern/.test(document.querySelector("#open-map").getAttribute("aria-label")));
  await settle(page);
  check((await page.textContent("#scene-title")) === "The Lantern and Last", "a place on the map can be travelled to");
  for (const [w, h] of [[390, 844], [360, 640], [320, 568], [844, 390], [768, 1024], [1024, 768]]) {
    await page.setViewportSize({ width: w, height: h });
    const covered = await page.evaluate(async () => {
      const { SCENES } = await import(new URL("./js/story/index.js", document.baseURI).href);
      document.querySelector("#scroller").scrollTo(0, 0);
      await new Promise((r) => setTimeout(r, 80));
      const title = document.querySelector("#scene-title");
      const map = document.querySelector("#open-map").getBoundingClientRect();
      const was = title.textContent;
      const bad = [];
      for (const s of Object.values(SCENES)) {
        title.textContent = s.title;
        const range = document.createRange();
        range.selectNodeContents(title);
        if ([...range.getClientRects()].some((r) => r.right > map.left + 6 && r.left < map.right && r.top + 5 < map.bottom && r.bottom > map.top)) bad.push(s.title);
      }
      title.textContent = was;
      return bad;
    });
    check(!covered.length, "at " + w + " by " + h + " the map covers " + covered.length + " titles: " + covered.slice(0, 5).join("; "));
  }
  await page.setViewportSize({ width: 390, height: 844 });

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

/** The voice, with a stand-in that writes down what it was asked to say. */
async function voice() {
  console.log("voice");
  const { context, page, errors } = await visit({ w: 390, h: 844, calm: true, before: () => {
    window.said = [];
    window.hold = false;
    let now = null;
    Object.defineProperty(window, "speechSynthesis", { configurable: true, value: {
      getVoices: () => [["English India", "en_IN"], ["English United States", "en_US"], ["Deutsch", "de_DE"]].map(([name, lang]) => ({ name, lang, voiceURI: name })),
      speak(u) { window.said.push([u.text, u.pitch, u.rate, u.voice && u.voice.name]); now = u; if (!window.hold) setTimeout(() => u.onend && u.onend(), 5); },
      cancel() { const u = now; now = null; if (u && u.onerror) setTimeout(() => u.onerror({ error: "canceled" }), 1); },
    } });
    window.SpeechSynthesisUtterance = function (text) { this.text = text; this.pitch = 1; this.rate = 1; };
  } });
  const said = () => page.evaluate(() => window.said.splice(0));
  const quiet = () => page.waitForFunction(() => !document.body.classList.contains("speaking"));
  await page.click("#hear-story");
  await layout(page, "listen");
  await quiet();
  check((await said()).length >= 4, "the title reads how the story starts");
  await page.click("dialog[open] .sheet-close");
  await page.waitForSelector("dialog", { state: "detached" });
  await asKevin(page);
  await settle(page);
  check(!(await said()).length, "nothing is read until it is asked for");
  await page.click("#voice");
  await quiet();
  const first = await said();
  check(first.map((x) => x[0]).join(" ").includes("gravel in your teeth"), "the speaker reads the page");
  await page.click(".beat .voice-line");
  await quiet();
  check(JSON.stringify(await said()) === JSON.stringify(first), "a passage can be heard again, the same");
  check(first.every((x) => x[1] === 1 && x[2] < 0.9), "one steady, unhurried voice reads on a phone");
  await page.evaluate(() => { window.hold = true; });
  await page.click("#voice");
  await page.waitForSelector("body.speaking");
  check(await page.getAttribute("#voice", "aria-label") === "Stop reading", "the speaker becomes a stop button");
  await page.click("#voice");
  await quiet();
  check(true, "and it stops");
  await page.evaluate(() => { window.hold = false; window.said.length = 0; });
  await page.click("#open-menu");
  await page.click("dialog[open] .set-row:has-text('Read every page aloud')");
  await page.click("dialog[open] .set-row label:has-text('Quick')");
  await quiet();
  check((await said()).every((x) => x[3] === "English United States"), "the voice nearest home is the one that reads");
  check((await page.$$("dialog[open] .set-voice option")).length === 3, "the English voices can be chosen between, and only those");
  await page.selectOption("dialog[open] .set-voice select", "English India");
  await quiet();
  check((await said()).some((x) => x[3] === "English India"), "a voice is heard as it is picked");
  await layout(page, "voice settings");
  await shot(page, "voice-settings");
  await page.click("dialog[open] .sheet-close");
  await page.waitForSelector("dialog", { state: "detached" });
  await said();
  await page.click("[data-choice]");
  await settle(page);
  await quiet();
  const next = await said();
  check(next.length > 2 && next.every((x) => x[2] > 1 && x[2] < 1.1 && x[3] === "English India"), "with reading on, the next page is read at the chosen speed, in the chosen voice");
  // Something risky, so there is a dice row on the page: the voice reads the story and not the arithmetic.
  await page.fill("#say", "I climb the signpost to look around");
  await page.click("#send");
  for (let i = 0; i < 40 && !(await page.$(".beat:last-of-type .voice-line") && await page.$(".beat .said")); i++) {
    const dialog = await page.$("dialog[open] .btn:last-of-type");
    if (dialog) await dialog.click().catch(() => {});
    else await page.mouse.click(195, 300);
    await page.waitForTimeout(150);
  }
  await quiet();
  await said();
  await page.click("#voice");
  await quiet();
  const risky = await said();
  check(risky.length && !risky.some((x) => /against DC|Natural \d/.test(x[0])), "the dice are not read out: " + JSON.stringify(risky.map((x) => x[0])).slice(0, 160));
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
  await asKevin(page);
  await settle(page);
  check((await state(page)).screen === "story", "the game starts with no network");
  check(!errors.length, "console: " + [...new Set(errors)].slice(0, 5).join(" | "));
  await context.close();
}

const RUNS = { phone: () => playthrough(390, 844), small: () => playthrough(360, 640), desk: () => playthrough(1024, 768), pieces: setPieces, voice, offline };
const only = process.argv.slice(2).filter((a) => a in RUNS);
for (const run of only.length ? only.map((name) => RUNS[name]) : Object.values(RUNS)) {
  try { await run(); } catch (error) { failures.push(error.message.split("\n").slice(0, 3).join(" ")); console.log("  FAIL " + error.message.split("\n").slice(0, 3).join(" ")); }
}
await browser.close();
server.close();
console.log(`${passed} checks passed, ${failures.length} failed`);
process.exitCode = failures.length ? 1 : 0;
