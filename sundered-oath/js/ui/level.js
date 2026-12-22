// Level up: a small celebration with real choices in it.
import { app, engine, commit, ico, sfx, buzz, toast, announce, classOf, draw, report } from "./core.js";
import { h, pic, sheet, clamp } from "./dom.js";
import { STATS, abilityGlyph, explainAbility, usesText, diceAt } from "./info.js";

/** Shows every pending level in turn. Resolves when the player has made their choices, or put them off. */
export async function levelUps() {
  while (app.state && app.state.pendingLevels > 0) {
    const done = await one();
    if (!done) return;
  }
}

function one() {
  let options;
  try { options = engine.levelOptions(app.state); } catch (error) { report(error); return Promise.resolve(false); }
  if (!options) return Promise.resolve(false);
  const hero = app.state.hero;
  const level = options.level || hero.level + 1;
  const cls = classOf(hero.cls);
  const abilities = options.abilities || [];
  const pick = { ability: abilities.length === 1 ? abilities[0].id : null, stat: null };
  sfx("levelup");
  buzz([20, 40, 20, 40, 60]);
  announce("Level " + level);

  return new Promise((resolve) => {
    const confirm = h("button", { type: "button", class: "btn btn-main btn-wide", id: "level-confirm" }, "Choose");
    const later = h("button", { type: "button", class: "btn btn-quiet btn-wide", text: "Decide later" });
    const ready = () => {
      const missing = (abilities.length && !pick.ability) || (options.stat && !pick.stat);
      confirm.disabled = !!missing;
      confirm.textContent = missing ? (abilities.length && !pick.ability ? "Pick an ability" : "Pick a strength") : "Take level " + level;
    };
    const cards = abilities.map((a) => {
      const card = h("div", { class: "learn" });
      const choose = h("button", { type: "button", class: "learn-main", role: "radio", "aria-checked": String(pick.ability === a.id) },
        ico(abilityGlyph(a), "learn-ico"),
        h("span", { class: "learn-text" }, h("b", { text: a.name }), h("span", { text: a.text }),
          h("small", { text: [a.action === "main" ? "Main action" : a.action === "quick" ? "Quick action" : "", usesText(a), diceAt(a, level)].filter(Boolean).join(", ") })));
      choose.addEventListener("click", () => {
        pick.ability = a.id;
        sfx("tap");
        for (const other of cards) other.firstChild.setAttribute("aria-checked", String(other === card));
        ready();
      });
      card.append(choose, h("button", { type: "button", class: "icon-btn learn-info", "aria-label": "About " + a.name, onclick: () => explainAbility(a.id, a) }, ico("info")));
      return card;
    });
    const stats = options.stat ? h("div", { class: "stat-pick", role: "radiogroup", "aria-label": "Raise one stat by 2" }, Object.keys(STATS).map((k) => {
      const now = hero.stats[k] || 10;
      const b = h("button", { type: "button", role: "radio", "aria-checked": "false", class: "stat-opt", disabled: now >= 20 },
        h("span", { text: STATS[k] }), h("b", { text: now + " to " + clamp(now + 2, 0, 20) }));
      b.addEventListener("click", () => {
        pick.stat = k;
        sfx("tap");
        for (const other of stats.children) other.setAttribute("aria-checked", String(other === b));
        ready();
      });
      return b;
    })) : null;
    const box = sheet({
      title: "", label: "Level " + level, className: "sheet-level", dismissable: false,
      body: [
        h("div", { class: "level-burst", style: { "--tint": cls.color || "#ff7a3c" } }, h("i", { class: "rays" }), pic(draw("emblem", cls.emblem || cls.id), "level-emblem"), h("span", { class: "level-num", text: level })),
        h("h2", { class: "level-title", text: "Level " + level }),
        h("p", { class: "lede", text: abilities.length ? "Something you half remember comes back to your hands. Which is it?" : "You are steadier than you were." }),
        abilities.length ? h("div", { class: "learns", role: "radiogroup", "aria-label": "New ability" }, cards) : null,
        stats ? h("h3", { class: "sub", text: "And one thing grows by 2" }) : null, stats,
      ],
      actions: [later, confirm],
      onClose: (value) => resolve(value === true),
    });
    later.addEventListener("click", () => { toast("Your new level is waiting in your sheet."); box.close(false); });
    confirm.addEventListener("click", () => {
      try {
        const before = app.state.hero.maxHp;
        const result = engine.levelUp(app.state, { ability: pick.ability || undefined, stat: pick.stat || undefined });
        const bad = (result.events || []).find((e) => e.t === "error");
        if (bad) { toast(bad.text, { glyph: "info", tone: "bad" }); return; }
        commit(result.state);
        const gain = result.state.hero.maxHp - before;
        toast("Level " + result.state.hero.level + (gain > 0 ? ", +" + gain + " health" : ""), { glyph: "star", tone: "good" });
        box.close(true);
      } catch (error) { report(error); }
    });
    ready();
  });
}
