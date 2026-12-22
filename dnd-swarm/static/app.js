"use strict";

// All model and player text is inserted with textContent (see el()). Never innerHTML.

const STORE_KEY = "sundered.gameId";
const $ = (id) => document.getElementById(id);

let state = null; // current GameState, or null on the start screen
let busy = false; // a turn or a game switch is in flight
let lastFocus = null;

// ---------------------------------------------------------------- helpers

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined && text !== null) node.textContent = String(text);
  return node;
}

function add(parent, ...children) {
  parent.append(...children.filter(Boolean));
  return parent;
}

const signed = (n) => (n >= 0 ? "+" + n : String(n));
const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
const titleCase = (s) => String(s).replace(/(^|[\s_])(\w)/g, (_, a, b) => (a ? " " : "") + b.toUpperCase());

function remember(id) {
  try {
    if (id) localStorage.setItem(STORE_KEY, id);
    else localStorage.removeItem(STORE_KEY);
  } catch (_) { /* private mode or storage disabled */ }
}

function recall() {
  try { return localStorage.getItem(STORE_KEY); } catch (_) { return null; }
}

async function api(path, options = {}) {
  const init = { method: options.method || "GET", headers: {} };
  if (options.body) {
    init.headers["Content-Type"] = "application/json";
    init.body = JSON.stringify(options.body);
  }
  let response;
  try {
    response = await fetch(path, init);
  } catch (_) {
    throw new Error("Could not reach the server. Check your connection and try again.");
  }
  let data = null;
  try { data = await response.json(); } catch (_) { /* non JSON error page */ }
  if (!response.ok) {
    let detail = data && data.detail;
    if (Array.isArray(detail)) detail = detail.map((d) => d.msg).join(". ");
    const error = new Error(detail || "Something went wrong (error " + response.status + ").");
    error.status = response.status;
    throw error;
  }
  if (data === null) throw new Error("The server sent an unreadable reply.");
  return data;
}

function showError(message) {
  $("error-text").textContent = message;
  $("error").hidden = false;
}

function clearError() {
  $("error").hidden = true;
}

function scrollToBottom() {
  const s = $("scroller");
  s.scrollTop = s.scrollHeight;
}

// ---------------------------------------------------------------- feed

const KIND_NAMES = {
  check: "Ability check", save: "Saving throw", attack: "Attack roll", damage: "Damage",
  initiative: "Initiative", death_save: "Death save", healing: "Healing",
};

function rollCard(roll) {
  const isD20 = roll.kept !== null && roll.kept !== undefined && roll.sides === 20;
  const nat20 = isD20 && roll.kept === 20;
  const nat1 = isD20 && roll.kept === 1;
  const card = el("article", "roll roll-" + roll.kind);
  if (nat20 || roll.critical) card.classList.add("is-crit");
  if (nat1 || roll.fumble) card.classList.add("is-fumble");
  if (roll.success === true) card.classList.add("is-success");
  if (roll.success === false) card.classList.add("is-failure");

  const head = el("div", "roll-head");
  const names = el("div", "min-w-0 flex-1");
  add(names,
    el("p", "roll-kind", (KIND_NAMES[roll.kind] || roll.kind) +
      (roll.advantage && roll.advantage !== "normal" ? " with " + roll.advantage : "")),
    el("p", "roll-label", roll.actor + ": " + roll.label));
  let verdict = null;
  if (nat20) verdict = "Natural 20";
  else if (nat1) verdict = "Natural 1";
  else if (roll.critical) verdict = "Critical";
  if (roll.success !== null && roll.success !== undefined) {
    const word = roll.success ? "Success" : "Failure";
    verdict = verdict ? verdict + " - " + word : word;
  }
  add(head, names, verdict && el("span", "verdict", verdict));

  const math = el("div", "roll-math");
  const dice = el("div", "dice");
  let keptShown = false;
  for (const value of roll.dice) {
    const die = el("span", "die", value);
    if (isD20) {
      if (!keptShown && value === roll.kept) {
        keptShown = true;
        die.classList.add("die-kept");
        die.title = "d20 used";
      } else {
        die.classList.add("die-dropped");
        die.title = "discarded";
      }
    }
    die.setAttribute("aria-label", "d" + roll.sides + " showing " + value +
      (die.classList.contains("die-dropped") ? ", discarded" : ""));
    dice.append(die);
  }
  add(math, dice,
    roll.modifier ? el("span", "modifier", signed(roll.modifier)) : null,
    el("span", "equals", "="),
    el("span", "total", roll.total),
    roll.target !== null && roll.target !== undefined
      ? el("span", "versus", "vs " + (roll.target_label || "") + " " + roll.target) : null);

  add(card, head, math, roll.formula ? el("p", "formula", roll.formula) : null);
  return card;
}

function approvalNote(event) {
  const up = (event.delta || 0) >= 0;
  const note = el("div", "approval " + (up ? "approval-up" : "approval-down"));
  const headline = event.npc ? event.npc + (up ? " approves" : " disapproves") : event.text;
  // The engine's text is often just "Name approves (+5)", which the headline already says.
  const plain = !event.text || /^.+ (dis)?approves \([+-]\d+\)$/.test(event.text);
  add(note, el("span", "approval-head", headline),
    event.delta ? el("span", "approval-delta", signed(event.delta)) : null,
    event.npc && !plain ? el("span", "approval-reason", event.text) : null);
  return note;
}

function eventLine(event) {
  if (event.kind === "approval") return approvalNote(event);
  return el("p", "event event-" + event.kind, event.text);
}

function playerBubble(text) {
  const row = el("div", "flex justify-end");
  row.append(el("p", "player", text));
  return row;
}

function logEntry(entry) {
  const block = el("section", "space-y-3");
  if (entry.turn > 0 && entry.action) block.append(playerBubble(entry.action));
  for (const roll of entry.rolls || []) block.append(rollCard(roll));
  if (entry.narrative) {
    const prose = el("div", "narration");
    for (const para of entry.narrative.split(/\n+/)) {
      if (para.trim()) prose.append(el("p", "", para.trim()));
    }
    block.append(prose);
  }
  for (const event of entry.events || []) block.append(eventLine(event));
  return block;
}

function renderFeed() {
  const feed = $("feed");
  feed.replaceChildren();
  if (!state) return;
  for (const entry of state.log) feed.append(logEntry(entry));
  if (state.character.dead) {
    feed.append(el("p", "banner banner-error text-center", "Your story has ended. Open the Sheet to begin another."));
  }
}

/** Scroll so the newest turn is read from its top, not its end. */
function showLatest() {
  const last = $("feed").lastElementChild;
  if (!last) return;
  if (state.log.length < 2) { $("scroller").scrollTop = 0; return; }
  // Not scrollIntoView: that would also scroll the app shell and lift the input bar.
  const s = $("scroller");
  s.scrollTop += last.getBoundingClientRect().top - s.getBoundingClientRect().top;
}

function toast(event) {
  const node = approvalNote(event);
  node.classList.add("toast");
  $("toasts").style.top = $("scroller").offsetTop + 8 + "px"; // below the HUD, whatever its height
  $("toasts").append(node);
  setTimeout(() => node.remove(), 4000);
}

// ---------------------------------------------------------------- HUD, chips, sheet

function renderHud() {
  const c = state && state.character;
  $("hud-name").textContent = c ? c.name : "The Sundered Oath";
  $("hud-sub").textContent = c
    ? "Level " + c.level + " " + c.species + " " + c.class_name
    : "An oath is broken. The eclipse is coming.";
  $("hud-stats").hidden = !c;
  if (!c) return;
  $("hud-location").textContent = state.location;
  $("hud-hp").textContent = c.hp + "/" + c.max_hp;
  $("hud-hp").parentElement.classList.toggle("is-low", c.hp <= c.max_hp / 3);
  $("hud-ac").textContent = c.ac;
  $("hud-gold").textContent = c.gold;
}

function renderChips() {
  const chips = $("chips");
  chips.replaceChildren();
  const choices = state && !state.character.dead ? state.choices : [];
  for (const choice of choices) {
    const chip = el("button", "chip", choice);
    chip.type = "button";
    chip.disabled = busy;
    chip.addEventListener("click", () => playTurn(choice, false));
    chips.append(chip);
  }
  chips.scrollLeft = 0;
}

function renderControls() {
  const playable = Boolean(state) && !state.character.dead;
  const input = $("action");
  input.readOnly = busy;
  input.disabled = !playable;
  input.placeholder = !state ? "Create or load a character" :
    state.character.dead ? "Your story has ended" : "What do you do?";
  $("send").disabled = busy || !playable;
  for (const chip of $("chips").children) chip.disabled = busy;
  for (const button of document.querySelectorAll("#roster button")) button.disabled = busy;
  $("composer").setAttribute("aria-busy", String(busy));
}

function setBusy(value) {
  busy = value;
  renderControls();
}

function section(title, ...children) {
  const box = el("div", "panel space-y-2");
  add(box, el("h3", "heading", title), ...children);
  return box;
}

function meter(label, value, lo, hi, text, className) {
  const row = el("div", "meter " + (className || ""));
  const top = el("div", "flex justify-between gap-2 text-sm");
  add(top, el("span", "min-w-0", label), el("span", "shrink-0 tabular-nums", text));
  const track = el("div", "track");
  track.setAttribute("role", "meter");
  track.setAttribute("aria-label", label);
  track.setAttribute("aria-valuemin", lo);
  track.setAttribute("aria-valuemax", hi);
  track.setAttribute("aria-valuenow", value);
  const fill = el("span", "fill");
  const at = (clamp(value, lo, hi) - lo) / (hi - lo) * 100;
  if (lo < 0) {
    // Signed meters grow left or right from the centre.
    fill.style.left = Math.min(50, at) + "%";
    fill.style.width = Math.abs(at - 50) + "%";
    fill.classList.add(value < 0 ? "negative" : "positive");
    track.classList.add("signed");
  } else {
    fill.style.width = at + "%";
  }
  track.append(fill);
  add(row, top, track);
  return row;
}

function tags(values, empty) {
  if (!values.length) return el("p", "muted text-sm", empty);
  const list = el("ul", "flex flex-wrap gap-1.5");
  for (const value of values) list.append(el("li", "tag", value));
  return list;
}

function rows(items, empty, build) {
  if (!items.length) return el("p", "muted text-sm", empty);
  const list = el("ul", "space-y-2");
  for (const item of items) list.append(build(item));
  return list;
}

function renderSheet() {
  const sheet = $("sheet");
  sheet.replaceChildren();
  $("drawer-title").textContent = state ? "Character Sheet" : "The Sundered Oath";
  if (!state) return;
  const c = state.character;
  const box = el("div", "space-y-4 pb-4");

  const abilities = el("div", "grid grid-cols-3 gap-2");
  for (const key of ["str", "dex", "con", "int", "wis", "cha"]) {
    const cell = el("div", "ability");
    add(cell, el("span", "ability-name", key.toUpperCase()),
      el("span", "ability-mod", signed(Math.floor((c.abilities[key] - 10) / 2))),
      el("span", "ability-score", c.abilities[key]));
    abilities.append(cell);
  }

  const vitals = section("Vitals",
    meter("Hit points", c.hp, 0, c.max_hp, c.hp + " / " + c.max_hp, "meter-hp"),
    el("p", "text-sm", "AC " + c.ac + "  |  Proficiency " + signed(c.proficiency_bonus) +
      "  |  XP " + c.xp + "  |  Gold " + c.gold),
    el("p", "label", "Conditions"),
    tags(c.conditions.map(titleCase), "None"),
    c.hp <= 0 && !c.dead ? el("p", "text-sm",
      "Death saves: " + c.death_save_successes + " passed, " + c.death_save_failures + " failed") : null);

  if (state.combat.active) {
    box.append(section("Combat, round " + state.combat.round,
      rows(state.combat.enemies, "No enemies remain.", (enemy) => {
        const li = el("li", "");
        li.append(meter(enemy.name + " (AC " + enemy.ac + ")", enemy.hp, 0, enemy.max_hp,
          enemy.hp <= 0 ? "Down" : enemy.hp + " / " + enemy.max_hp, "meter-enemy"));
        return li;
      })));
  }

  add(box, section("Abilities", abilities), vitals);

  if (c.spell_slots.length || c.spells.length) {
    box.append(section("Spellcasting",
      rows(c.spell_slots, "No spell slots.", (slot) => {
        const li = el("li", "flex items-center justify-between gap-2 text-sm");
        const left = slot.max - slot.used;
        const pips = el("span", "pips");
        pips.setAttribute("aria-label", left + " of " + slot.max + " remaining");
        for (let i = 0; i < slot.max; i++) pips.append(el("span", i < left ? "pip pip-full" : "pip"));
        add(li, el("span", "", "Level " + slot.level + " slots (" + left + "/" + slot.max + ")"), pips);
        return li;
      }),
      tags(c.spells, "No spells known.")));
  }

  add(box,
    section("Features", tags(c.features, "None")),
    section("Blood Eclipse", meter("Threat", state.threat, 0, 100, state.threat + " / 100", "meter-threat")),
    section("Active Quests",
      rows(state.quests.filter((q) => q.status === "active"), "No active quests.", (quest) => {
        const li = el("li", quest.main ? "quest quest-main" : "quest");
        add(li, el("p", "font-bold", quest.name), quest.note ? el("p", "muted text-sm", quest.note) : null);
        return li;
      })),
    section("Anchor Shards",
      rows(state.shards, "None known.", (shard) => {
        const li = el("li", "flex items-center justify-between gap-2 text-sm");
        add(li, el("span", "min-w-0", shard.name), el("span", "tag shrink-0 shard-" + shard.status, titleCase(shard.status)));
        return li;
      })),
    section("Inventory",
      rows(c.inventory, "Empty pack.", (item) => {
        const li = el("li", "flex justify-between gap-2 text-sm");
        add(li, el("span", "min-w-0", item.name), el("span", "muted shrink-0", "x" + item.quantity));
        return li;
      })),
    section("Approval",
      rows(Object.entries(state.approval), "No companions have judged you yet.", ([npc, score]) => {
        const li = el("li", "");
        li.append(meter(npc, score, -100, 100, signed(score), "meter-approval"));
        return li;
      })));
  sheet.append(box);
}

function render() {
  const start = !state;
  $("start").hidden = !start;
  // The roster (new character and saves) lives wherever it is useful.
  const home = start ? $("start-roster") : $("drawer-roster");
  if ($("roster").parentElement !== home) home.append($("roster"));
  renderHud();
  renderChips();
  renderSheet();
  renderControls();
}

function setState(next) {
  state = next;
  remember(next && next.id);
  render();
}

// ---------------------------------------------------------------- drawer

function openDrawer() {
  lastFocus = document.activeElement;
  refreshSaves();
  $("drawer").inert = false;
  $("drawer").classList.add("open");
  $("backdrop").hidden = false;
  $("sheet-open").setAttribute("aria-expanded", "true");
  for (const node of document.querySelectorAll(".hud, .scroller, .actionbar")) node.inert = true;
  $("drawer-body").scrollTop = 0;
  $("sheet-close").focus({ preventScroll: true });
}

function closeDrawer() {
  if (!$("drawer").classList.contains("open")) return;
  $("drawer").classList.remove("open");
  $("drawer").inert = true;
  $("backdrop").hidden = true;
  $("sheet-open").setAttribute("aria-expanded", "false");
  for (const node of document.querySelectorAll(".hud, .scroller, .actionbar")) node.inert = false;
  if (lastFocus && lastFocus.isConnected) lastFocus.focus({ preventScroll: true });
}

// ---------------------------------------------------------------- actions

function thinking(action) {
  const block = el("section", "space-y-3");
  const row = el("div", "thinking");
  row.setAttribute("role", "status");
  add(row, el("span", "rune"), el("span", "", "The DM is thinking..."));
  add(block, playerBubble(action), row);
  return block;
}

async function playTurn(text, fromInput) {
  const action = text.trim();
  if (!action || busy || !state) return;
  const before = state;
  clearError();
  setBusy(true);
  const pending = thinking(action);
  $("feed").append(pending);
  scrollToBottom();
  try {
    const result = await api("/api/game/" + encodeURIComponent(before.id) + "/action",
      { method: "POST", body: { action } });
    if (fromInput) resetInput();
    setState(result.state);
    renderFeed();
    showLatest();
    result.events.filter((e) => e.kind === "approval").slice(0, 3).forEach(toast);
  } catch (error) {
    pending.remove();
    showError(error.message);
    // The turn may have finished even though the reply was lost (screen lock).
    try {
      const fresh = (await api("/api/game/" + encodeURIComponent(before.id))).state;
      if (fresh.turn > before.turn) {
        const last = fresh.log[fresh.log.length - 1];
        if (fromInput && last && last.action === action) resetInput();
        setState(fresh);
        renderFeed();
        showLatest();
        clearError();
      }
    } catch (_) { /* keep the original error on screen */ }
  } finally {
    setBusy(false);
  }
}

function resetInput() {
  $("action").value = "";
  growInput();
}

function growInput() {
  const input = $("action");
  input.style.height = "auto";
  if (input.value) input.style.height = Math.min(input.scrollHeight + 2, 112) + "px";
}

async function loadGame(id) {
  if (busy) return;
  clearError();
  setBusy(true);
  try {
    const data = await api("/api/game/" + encodeURIComponent(id));
    closeDrawer();
    resetInput();
    setState(data.state);
    renderFeed();
    showLatest();
  } catch (error) {
    if (error.status === 404) remember(null);
    closeDrawer();
    showError(error.message);
  } finally {
    setBusy(false);
  }
}

async function deleteGame(save) {
  if (busy) return;
  if (!window.confirm("Delete " + save.name + "? This cannot be undone.")) return;
  setBusy(true);
  try {
    await api("/api/game/" + encodeURIComponent(save.id), { method: "DELETE" });
    if (state && state.id === save.id) {
      closeDrawer();
      setState(null);
      renderFeed();
    }
  } catch (error) {
    closeDrawer();
    showError(error.message);
  } finally {
    setBusy(false);
    refreshSaves();
  }
}

async function createGame(event) {
  event.preventDefault();
  if (busy) return;
  const problem = $("new-error");
  const body = {
    name: $("new-name").value.trim(),
    species: $("new-species").value,
    class_name: $("new-class").value,
  };
  if (!body.name || !body.species || !body.class_name) {
    problem.textContent = "Enter a name and choose a species and class.";
    problem.hidden = false;
    return;
  }
  problem.hidden = true;
  setBusy(true);
  try {
    const data = await api("/api/new", { method: "POST", body });
    document.activeElement.blur();
    closeDrawer();
    clearError();
    $("new-name").value = "";
    resetInput();
    setState(data.state);
    renderFeed();
    $("scroller").scrollTop = 0;
    refreshSaves();
  } catch (error) {
    problem.textContent = error.message;
    problem.hidden = false;
  } finally {
    setBusy(false);
  }
}

async function refreshSaves() {
  const list = $("saves");
  let saves;
  try {
    saves = await api("/api/saves");
  } catch (error) {
    list.replaceChildren(el("li", "muted text-sm", error.message));
    return;
  }
  list.replaceChildren();
  if (!saves.length) list.append(el("li", "muted text-sm", "No saved adventures yet."));
  for (const save of saves) {
    const li = el("li", "flex items-stretch gap-2");
    const open = el("button", "btn save min-w-0 flex-1");
    open.type = "button";
    add(open, el("span", "block truncate font-bold", save.name),
      el("span", "muted block truncate text-xs", "Level " + save.level + " " + save.species + " " +
        save.class_name + " - " + save.location + ", turn " + save.turn));
    open.addEventListener("click", () => loadGame(save.id));
    const remove = el("button", "btn btn-danger shrink-0 px-3", "Delete");
    remove.type = "button";
    remove.setAttribute("aria-label", "Delete " + save.name);
    remove.addEventListener("click", () => deleteGame(save));
    open.disabled = remove.disabled = busy;
    add(li, open, remove);
    list.append(li);
  }
}

async function loadOptions() {
  try {
    const options = await api("/api/options");
    for (const [selectId, descId, items] of [
      ["new-species", "species-desc", options.species],
      ["new-class", "class-desc", options.classes],
    ]) {
      const select = $(selectId);
      select.replaceChildren();
      for (const item of items) {
        const option = el("option", "", item.name);
        option.value = item.name;
        select.append(option);
      }
      const describe = () => {
        const chosen = items.find((i) => i.name === select.value);
        $(descId).textContent = chosen
          ? chosen.description + (chosen.hit_die ? " Hit die: d" + String(chosen.hit_die).replace(/^d/, "") + "." : "")
          : "";
      };
      select.addEventListener("change", describe);
      describe();
    }
  } catch (error) {
    showError(error.message);
  }
}

async function checkHealth() {
  try {
    const health = await api("/api/health");
    $("key-banner").hidden = health.api_key_configured;
  } catch (error) {
    showError(error.message);
  }
}

// ---------------------------------------------------------------- viewport

// iOS Safari does not shrink the layout viewport for the keyboard, so size the
// app to the visual viewport while it is open. Android resizes on its own.
function fitViewport() {
  const view = window.visualViewport;
  const app = $("app");
  if (!view || view.scale > 1.01) return; // leave pinch zoom alone
  const covered = window.innerHeight - view.height;
  const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName);
  const open = typing && covered > 120;
  app.style.height = open ? view.height + "px" : "";
  app.style.transform = open && view.offsetTop ? "translateY(" + view.offsetTop + "px)" : "";
  app.classList.toggle("keyboard", open);
}

// ---------------------------------------------------------------- start

function init() {
  $("start-roster").append($("roster-template").content.cloneNode(true));
  $("new-form").addEventListener("submit", createGame);
  $("composer").addEventListener("submit", (event) => {
    event.preventDefault();
    playTurn($("action").value, true);
  });
  // Keep the keyboard up when Send is tapped.
  $("send").addEventListener("pointerdown", (event) => event.preventDefault());
  $("action").addEventListener("input", growInput);
  $("action").addEventListener("keydown", (event) => {
    if (event.key === "Enter" && !event.shiftKey && !event.isComposing) {
      event.preventDefault();
      $("composer").requestSubmit();
    }
  });
  $("sheet-open").addEventListener("click", openDrawer);
  $("sheet-close").addEventListener("click", closeDrawer);
  $("backdrop").addEventListener("click", closeDrawer);
  $("error-close").addEventListener("click", clearError);
  document.addEventListener("keydown", (event) => { if (event.key === "Escape") closeDrawer(); });
  if (window.visualViewport) {
    window.visualViewport.addEventListener("resize", fitViewport);
    window.visualViewport.addEventListener("scroll", fitViewport);
    document.addEventListener("focusout", () => setTimeout(fitViewport, 100));
  }

  const saved = recall();
  if (saved) {
    // Skip the start screen flash while the saved game loads.
    renderControls();
    loadGame(saved).then(() => { if (!state) render(); });
  } else {
    render();
  }
  loadOptions();
  checkHealth();
  refreshSaves();
}

init();
