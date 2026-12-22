// The dice moment. The engine has already rolled: this stages the reveal.
// By hand (tap, flick or shake), on its own, or fast. A second tap always skips to the result.
import { app, sfx, buzz, announce, platform, isCalm } from "./core.js";
import { h, pic, signed, wait } from "./dom.js";
import { crack } from "./glyphs.js";
import { createDie } from "./die3d.js";

const advText = (adv) => (adv > 0 ? "Advantage: two dice, the higher counts" : adv < 0 ? "Disadvantage: two dice, the lower counts" : "");

/** Where the counting die sits among the dice the engine rolled. */
function pair(roll) {
  const dice = (roll.dice || []).filter((n) => n >= 1 && n <= 20);
  const kept = roll.kept ?? dice[0] ?? 10;
  if (dice.length < 2 || !roll.adv) return { values: [kept], at: 0 };
  const at = dice.lastIndexOf(kept) > -1 ? dice.lastIndexOf(kept) : 0;
  const other = dice.find((_, i) => i !== at) ?? kept;
  return at === 0 ? { values: [kept, other], at: 0 } : { values: [other, kept], at: 1 };
}

export function verdict(roll) {
  if (roll.crit) return { word: roll.kept === 20 ? "Natural 20" : "Critical", tone: "crit" };
  if (roll.fumble) return { word: "Natural 1", tone: "fumble" };
  if (roll.ok === undefined || roll.ok === null) return { word: "", tone: "plain" };
  return roll.ok ? { word: roll.vs === "AC" ? "Hit" : "Success", tone: "ok" } : { word: roll.vs === "AC" ? "Miss" : "Failure", tone: "bad" };
}

export function rollSentence(roll) {
  const v = verdict(roll);
  return (roll.label || "Roll") + ": " + roll.kept + " " + signed(roll.mod || 0) + " is " + roll.total
    + (roll.target ? " against " + (roll.vs || "DC") + " " + roll.target : "") + ". " + v.word + ".";
}

/**
 * Shows one roll event full screen. Resolves when the player has seen the result.
 * options.hand: wait for the player to throw it.
 */
export function rollDice(roll, { hand = app.settings.handRoll, fast = app.settings.fastDice, caption = "" } = {}) {
  return new Promise((resolve) => {
    const calm = isCalm();
    const { values, at } = pair(roll);
    const v = verdict(roll);
    const byHand = hand && !fast && !calm;
    const canvas = h("canvas", { class: "roll-canvas", "aria-hidden": "true" });
    const total = h("span", { class: "roll-total", text: "?" });
    const math = h("p", { class: "roll-math" },
      h("span", { class: "roll-die", text: "d20" }),
      h("span", { class: "roll-mod", text: signed(roll.mod || 0) }),
      h("span", { class: "roll-eq", text: "=" }), total);
    const word = h("p", { class: "roll-word", role: "status", "aria-live": "assertive" });
    const hint = h("p", { class: "roll-hint", text: byHand ? "Tap to roll, or give it a flick" : "" });
    const rift = pic(crack(), "roll-crack");
    const stage = h("button", { type: "button", class: "roll-stage", "aria-label": byHand ? "Roll the die" : "Skip to the result" }, canvas);
    const overlay = h("dialog", { class: "roll" + (values.length > 1 ? " two" : ""), "aria-label": "Dice roll: " + (roll.label || "check") },
      h("div", { class: "roll-top" },
        h("h2", { class: "roll-title", text: roll.label || "Roll" }),
        roll.target ? h("p", { class: "roll-target" }, h("span", { text: roll.vs === "AC" ? "Armour to beat" : "Difficulty" }), h("b", { text: roll.target })) : null,
        caption ? h("p", { class: "roll-caption", text: caption }) : null,
        roll.adv ? h("p", { class: "roll-adv " + (roll.adv > 0 ? "up" : "down"), text: advText(roll.adv) }) : null),
      stage,
      h("div", { class: "roll-bottom" }, math, rift, word, hint));
    document.body.append(overlay);
    try { overlay.showModal(); } catch (_) { overlay.setAttribute("open", ""); }

    const two = values.length > 1;
    const die = createDie(canvas, { count: values.length, calm, size: Math.round(Math.min(stage.clientHeight * 0.37, stage.clientWidth * (two ? 0.215 : 0.34))) });
    let phase = "idle";
    let closed = false;
    let stopShake = null;
    let pressed = null;

    const close = () => {
      if (closed) return;
      closed = true;
      if (stopShake) stopShake();
      overlay.classList.add("closing");
      setTimeout(() => { die.destroy(); if (overlay.open) overlay.close(); overlay.remove(); resolve(); }, calm ? 0 : 160);
    };

    async function roll20(fling) {
      if (phase !== "idle") return;
      phase = "rolling";
      if (stopShake) { stopShake(); stopShake = null; }
      hint.textContent = "";
      stage.setAttribute("aria-label", "Skip to the result");
      sfx("roll");
      buzz(12);
      await die.throwTo(values, {
        kept: at,
        tone: v.tone === "crit" ? "crit" : v.tone === "fumble" ? "fumble" : v.tone === "ok" ? "teal" : "plain",
        ms: calm ? 0 : fast ? 420 : 1180,
        fling,
        onBounce: (force) => { sfx("bounce"); buzz(Math.round(6 + 12 * force)); },
      });
      phase = "landed";
      overlay.classList.add("landed", "is-" + v.tone);
      math.firstChild.textContent = String(roll.kept);
      total.textContent = String(roll.total ?? roll.kept);
      word.textContent = v.word;
      announce(rollSentence(roll));
      if (v.tone === "crit") { sfx("crit"); buzz([20, 40, 20, 40, 90]); }
      else if (v.tone === "fumble") { sfx("fumble"); buzz([120, 60, 40]); }
      else { sfx(roll.ok ? "success" : "fail"); buzz(roll.ok ? [14, 40, 24] : 45); }
      const linger = fast ? 520 : v.tone === "crit" || v.tone === "fumble" ? 1900 : 1250;
      await wait(linger);
      if (!fast && !closed && v.tone !== "crit") hint.textContent = "";
      close();
    }

    const advance = (fling) => {
      if (phase === "idle") roll20(fling);
      else if (phase === "rolling") die.skip();
      else close();
    };
    stage.addEventListener("pointerdown", (event) => {
      pressed = { x: event.clientX, y: event.clientY };
      if (phase === "idle") { die.hold(event); try { stage.setPointerCapture(event.pointerId); } catch (_) { /* old browser */ } }
    });
    stage.addEventListener("pointermove", (event) => { if (pressed && phase === "idle") die.drag(event); });
    const lift = (event) => {
      if (!pressed) return;
      const moved = Math.hypot(event.clientX - pressed.x, event.clientY - pressed.y);
      const fling = die.release();
      pressed = null;
      if (phase !== "idle") return advance();
      if (moved < 12) advance();
      else if (fling.speed > 0.35) advance(fling);
      // A slow drag only turns the die over in your hand.
    };
    stage.addEventListener("pointerup", lift);
    stage.addEventListener("pointercancel", () => { pressed = null; die.release(); });
    stage.addEventListener("click", (event) => { if (event.detail === 0) advance(); });
    overlay.addEventListener("pointerup", (event) => { if (!stage.contains(event.target)) advance(); });
    overlay.addEventListener("cancel", (event) => { event.preventDefault(); if (phase === "rolling") die.skip(); else advance(); });
    stage.focus({ preventScroll: true });

    if (byHand && app.settings.shake) {
      Promise.resolve().then(() => platform.enableShake(() => roll20({ vx: 1, vy: 1, speed: 2 })))
        .then((stop) => { if (typeof stop === "function") { if (phase === "idle") stopShake = stop; else stop(); } })
        .catch(() => {});
    }
    if (!byHand) setTimeout(() => roll20(), calm ? 0 : fast ? 60 : 420);
  });
}
