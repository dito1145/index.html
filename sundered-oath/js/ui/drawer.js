// The sheet: Self, Pack, People, Journal, Clock. And the market, which is the pack's other half.
import { app, engine, commit, draw, ico, sfx, buzz, toast, report, SHOP, itemOf, abilityOf, npcOf, speciesOf, classOf, shardOf, shardList, skillOf, NPCS } from "./core.js";
import { h, pic, sheet, signed, clamp } from "./dom.js";
import { moon } from "./glyphs.js";
import { STATS, abilityGlyph, explainAbility, condRow, itemGlyph, itemLine, explainItem, usesText, threatWords, heroUses, vital } from "./info.js";
import { xpNext, xpShare, face } from "./hud.js";
import { levelUps } from "./level.js";
import { ECHOES, FLAWS } from "../data/origins.js";

const SKILL_STAT = {
  athletics: "str", acrobatics: "dex", stealth: "dex", sleight: "dex", arcana: "int", history: "int", investigation: "int", nature: "int", religion: "int",
  insight: "wis", medicine: "wis", perception: "wis", survival: "wis", animal: "wis", deception: "cha", intimidation: "cha", performance: "cha", persuasion: "cha",
};
const TABS = [["self", "Self", "person"], ["pack", "Pack", "bag"], ["people", "People", "friend"], ["journal", "Journal", "book"], ["clock", "Clock", "moon"]];
const bar = (share, cls = "") => h("span", { class: "meter " + cls, "aria-hidden": "true" }, h("i", { style: { "--v": clamp(share, 0, 1) } }));
/** Any item with a slot can be worn, whatever its kind: the shards are keepsakes you can wear as charms. */
const canWear = (item) => !!engine.slotOf(item);
const sub = (text) => h("h3", { class: "sub", text });
const empty = (text) => h("p", { class: "empty", text });

/** Runs an engine call from a sheet. Returns true if it went through. */
function apply(call, sound) {
  if (app.busy) return false;
  try {
    const result = call(app.state);
    const bad = result.events.find((e) => e.t === "error");
    if (bad) { toast(bad.text, { glyph: "info" }); return false; }
    commit(result.state);
    if (sound) sfx(sound);
    buzz(8);
    for (const e of result.events) {
      if (e.t === "heal" && e.amount) toast("+" + e.amount + " health", { glyph: "heart", tone: "good" });
      else if (e.t === "info") toast(e.text);
      else if (e.t === "rest") toast(e.kind === "long" ? "A long rest." : "A short rest.", { glyph: "bed" });
    }
    return true;
  } catch (error) { report(error); return false; }
}

export function openDrawer(start = "self", onChange) {
  let tab = start;
  const panel = h("div", { class: "drawer-panel", role: "tabpanel", id: "drawer-panel", tabindex: "-1" });
  const tabs = h("div", { class: "drawer-tabs", role: "tablist", "aria-label": "Your sheet" }, TABS.map(([id, name, glyph]) =>
    h("button", { type: "button", role: "tab", id: "d-" + id, dataset: { tab: id }, "aria-controls": "drawer-panel", onclick: () => { sfx("tick"); show(id); } }, ico(glyph), h("span", { text: name }))));
  tabs.addEventListener("keydown", (event) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!step) return;
    const at = TABS.findIndex((t) => t[0] === tab);
    show(TABS[(at + step + TABS.length) % TABS.length][0]);
    tabs.querySelector('[aria-selected="true"]').focus();
  });
  const box = sheet({ title: app.state.hero.name, className: "drawer", body: [tabs, panel], onClose: () => { if (onChange) onChange(); } });
  const repaint = () => show(tab);
  function show(id) {
    const same = id === tab;
    const y = panel.scrollTop;
    tab = id;
    for (const b of tabs.children) { const on = b.dataset.tab === id; b.setAttribute("aria-selected", String(on)); b.tabIndex = on ? 0 : -1; }
    panel.setAttribute("aria-labelledby", "d-" + id);
    panel.replaceChildren(...[].concat(PANELS[id](repaint, box, onChange)).filter(Boolean));
    panel.scrollTop = same ? y : 0;
  }
  show(tab);
  return box;
}

// ------------------------------------------------------------ Self
function selfPanel(repaint, box, onChange) {
  const s = app.state;
  const hero = s.hero;
  const d = engine.derived(hero);
  const next = xpNext(hero);
  const echo = ECHOES.find((x) => x.id === hero.echo);
  const flaw = FLAWS.find((x) => x.id === hero.flaw);
  const uses = new Map(heroUses(s).map((u) => [u.id || (u.ability && u.ability.id), u]));
  const active = hero.abilities.filter((id) => abilityOf(id).action !== "none");
  const passive = hero.abilities.filter((id) => abilityOf(id).action === "none");
  return [
    h("div", { class: "self-top" }, h("span", { class: "self-face" }, face(hero, s.id)),
      h("div", null, h("p", { class: "self-line", text: "Level " + hero.level + " " + speciesOf(hero.species).name + " " + classOf(hero.cls).name + (s.hardcore ? ", iron oath" : "") }),
        h("div", { class: "self-row" }, h("span", { text: "Health" }), bar(hero.hp / hero.maxHp, "hp"), h("b", { text: hero.hp + "/" + hero.maxHp })),
        h("div", { class: "self-row" }, h("span", { text: "Experience" }), bar(xpShare(hero), "xp"), h("b", { text: next ? hero.xp + "/" + next : "Full" })))),
    s.pendingLevels > 0 && !s.combat ? h("button", { type: "button", class: "btn btn-main btn-wide", id: "level-now", onclick: async () => { box.close(); await levelUps(); if (onChange) onChange(); } }, ico("star"), "Take level " + (hero.level + 1)) : null,
    h("div", { class: "vitals" }, vital("Armour", d.ac), vital("To hit", signed(d.attack)), vital("Save DC", d.saveDc), vital("Hit dice", (hero.hitDice ?? 0) + "/" + hero.level)),
    h("div", { class: "stats" }, Object.keys(STATS).map((k) => h("div", { class: "stat" }, h("span", { text: STATS[k] }), h("b", { text: signed(d.mods[k]) }), h("small", { text: hero.stats[k] + ((hero.saves || []).includes(k) ? ", save " + signed((d.saves && d.saves[k]) ?? d.mods[k] + d.prof) : "") })))),
    hero.vow ? h("blockquote", { class: "self-vow", text: hero.vow }) : null,
    echo || flaw ? h("p", { class: "note self-made", text: [echo ? "By heart: " + echo.name + "." : "", flaw ? "The crack: " + flaw.name + "." : ""].filter(Boolean).join(" ") }) : null,
    hero.conditions.length ? sub("On you now") : null,
    hero.conditions.length ? h("ul", { class: "cond-list" }, hero.conditions.map((c) => condRow(c.id, c))) : null,
    sub("Abilities"),
    h("ul", { class: "ability-rows" }, active.map((id) => abilityLine(id, uses.get(id)))),
    passive.length ? sub("Always on") : null,
    passive.length ? h("ul", { class: "ability-rows" }, passive.map((id) => abilityLine(id))) : null,
    sub("Skills"),
    h("ul", { class: "skills" }, Object.keys(SKILL_STAT).map((id) => {
      const trained = hero.skills.includes(id);
      const mod = d.skills ? d.skills[id] : d.mods[SKILL_STAT[id]] + (trained ? d.prof : 0);
      return h("li", { class: trained ? "trained" : "" }, h("span", { text: skillOf(id).name }), h("b", { text: signed(mod) }), trained ? h("span", { class: "sr", text: "trained" }) : null);
    })),
  ];
}
function abilityLine(id, use) {
  const a = abilityOf(id);
  return h("li", null, h("button", { type: "button", class: "ability-row", onclick: () => explainAbility(id) }, ico(abilityGlyph(a)),
    h("span", null, h("b", { text: a.name }), h("small", { text: a.text })),
    h("span", { class: "tag" + (use && use.left === 0 ? " out" : ""), text: use ? use.left + " of " + use.max : a.action === "none" ? "Passive" : usesText(a) })));
}

// ------------------------------------------------------------ Pack
function packPanel(repaint) {
  const s = app.state;
  const hero = s.hero;
  const worn = (id) => Object.values(hero.gear || {}).includes(id);
  const rows = hero.items.map((row) => ({ ...row, item: itemOf(row.id) }));
  const kinds = [["Worn and wielded", (r) => canWear(r.item)], ["Potions and scrolls", (r) => !canWear(r.item) && ["potion", "scroll"].includes(r.item.kind)], ["Everything else", (r) => !canWear(r.item) && !["potion", "scroll"].includes(r.item.kind)]];
  return [
    h("p", { class: "purse" }, ico("coin"), h("b", { text: hero.gold }), " gold"),
    s.scene === "hub.market" ? h("button", { type: "button", class: "btn btn-wide", onclick: () => openMarket(repaint) }, ico("scale"), "Trade at the market") : null,
    rows.length ? null : empty("Your pockets are empty. It is a kind of freedom."),
    ...kinds.flatMap(([name, test]) => {
      const mine = rows.filter(test);
      return mine.length ? [sub(name), h("ul", { class: "items" }, mine.map((r) => itemRow(r, worn(r.id), repaint)))] : [];
    }),
  ];
}
function itemRow({ id, qty, item }, worn, repaint) {
  const gear = canWear(item);
  const use = item.use && (item.use.heal || item.use.cure || item.use.ability);
  const fight = !!app.state.combat;
  return h("li", { class: "item" + (worn ? " worn" : "") },
    h("button", { type: "button", class: "item-main", onclick: () => explainItem(id) }, ico(itemGlyph(item)),
      h("span", null, h("b", { text: item.name + (qty > 1 ? " x" + qty : "") }), h("small", { text: itemLine(item) || item.text }))),
    fight ? null : gear ? h("button", { type: "button", class: "btn btn-small", "aria-pressed": String(worn), onclick: () => { if (apply((s) => engine.equip(s, id), "item")) repaint(); } }, worn ? "Remove" : "Equip")
      : use ? h("button", { type: "button", class: "btn btn-small", onclick: () => { if (apply((s) => engine.useItem(s, id), "heal")) repaint(); } }, "Use") : null);
}

// ------------------------------------------------------------ People
function feel(n) {
  return n >= 50 ? "Would walk into fire for you" : n >= 25 ? "Trusts you" : n >= 8 ? "Warming to you" : n > -8 ? "Undecided" : n > -25 ? "Wary of you" : "Wishes you elsewhere";
}
function peoplePanel(repaint) {
  const s = app.state;
  const known = Object.keys(s.approval || {}).filter((id) => NPCS[id] || npcOf(id).role);
  const others = known.filter((id) => !s.companions.includes(id)).sort((a, b) => Math.abs(s.approval[b]) - Math.abs(s.approval[a]));
  const person = (id, companion) => {
    const n = npcOf(id);
    const score = (s.approval || {})[id] || 0;
    const here = s.active === id;
    return h("li", { class: "person" + (here ? " here" : "") }, pic(draw("npcPortrait", id), "person-face"),
      h("div", { class: "person-text" }, h("b", { text: n.name }), h("small", { text: (n.role ? n.role + ". " : "") + feel(score) }),
        h("span", { class: "approval", role: "img", "aria-label": "Approval " + signed(score) }, h("i", { class: score < 0 ? "neg" : "", style: { "--v": Math.min(1, Math.abs(score) / 60) } })),
        companion && n.assist ? h("p", { class: "note", text: n.assist.name + ": " + n.assist.text }) : null),
      companion && !s.combat ? h("button", { type: "button", class: "btn btn-small" + (here ? "" : " btn-main"), onclick: () => { if (apply((st) => engine.setActive(st, here ? null : id), "companion")) repaint(); } }, here ? "Walk alone" : "Walk with me") : null);
  };
  return [
    sub("At your side"),
    s.companions.length ? h("ul", { class: "people" }, s.companions.map((id) => person(id, true))) : empty("Nobody yet. Some people have to be asked, and some have to be forgiven."),
    sub("People you have met"),
    others.length ? h("ul", { class: "people" }, others.map((id) => person(id, false))) : empty("Nobody has an opinion of you. Enjoy it."),
  ];
}

// ------------------------------------------------------------ Journal
const HOW = { located: "Found, not yet answered", destroyed: "Destroyed", claimed: "Claimed", bargained: "Bargained with" };
function journalPanel() {
  const s = app.state;
  const quests = Object.entries(s.quests || {});
  const open = quests.filter(([, q]) => q.status === "active");
  const done = quests.filter(([, q]) => q.status !== "active");
  const quest = ([, q]) => h("li", { class: "quest is-" + q.status }, ico(q.status === "completed" ? "check" : q.status === "failed" ? "close" : "path"), h("div", null, h("b", { text: q.title }), q.note ? h("p", { text: q.note }) : null, q.status !== "active" ? h("small", { text: q.status === "completed" ? "Finished" : "Lost" }) : null));
  return [
    sub("What you are doing"),
    open.length ? h("ul", { class: "quests" }, open.map(quest)) : empty("Nothing written down. That will not last."),
    sub("Three shards, three questions"),
    h("ul", { class: "shards" }, shardList().map((x) => {
      const status = (s.shards || {})[x.id];
      return h("li", { class: "shard s-" + x.id + (status ? " is-" + status : "") }, ico("gem"), h("div", null, h("b", { text: status ? shardOf(x.id).name : "A shard you have not found" }),
        h("p", { text: status ? shardOf(x.id).question : "Its question is waiting for you." }), h("small", { text: HOW[status] || "Unknown" })));
    })),
    sub("How you talk to people"),
    h("div", { class: "ledger" },
      h("div", null, ico("honest"), h("b", { text: s.candor || 0 }), h("span", { text: "Candor" }), h("small", { text: "Times you said the true thing and let it land." })),
      h("div", null, ico("pull"), h("b", { text: s.strings || 0 }), h("span", { text: "Strings" }), h("small", { text: "Debts tied by pulling at what people need." }))),
    s.notes && s.notes.length ? sub("Notes") : null,
    s.notes && s.notes.length ? h("ul", { class: "notes" }, [...s.notes].reverse().map((n) => h("li", { text: n }))) : null,
    done.length ? sub("Behind you") : null,
    done.length ? h("ul", { class: "quests" }, done.map(quest)) : null,
    s.log && s.log.length ? h("details", { class: "about" }, h("summary", { text: "The story so far" }), h("ol", { class: "log" }, s.log.slice(-60).filter((l) => l.text).map((l) => h("li", { class: "k-" + l.kind, text: l.text })))) : null,
  ];
}

// ------------------------------------------------------------ Clock
function clockPanel(repaint) {
  const s = app.state;
  const t = s.threat;
  const hurt = s.hero.hp < s.hero.maxHp;
  const spent = heroUses(s).some((u) => u.left < u.max && u.per === "short");
  return [
    h("div", { class: "clock-moon" }, pic(moon(t, "bigmoon"), "", "The moon, " + t + " percent covered")),
    h("p", { class: "clock-num" }, h("b", { text: t }), " of 100"),
    bar(t / 100, "threat"),
    h("p", { class: "lede center", text: threatWords(t) }),
    h("p", { class: "note", text: "A long rest adds 4. Reaching a shard's region adds 3. When the shadow covers the moon, the eclipse comes to you." }),
    s.combat ? empty("No rest in the middle of a fight.") : h("div", { class: "rests" },
      h("button", { type: "button", class: "btn btn-wide btn-two", id: "short-rest", "aria-disabled": hurt || spent ? null : "true", onclick: () => {
        if (!hurt && !spent) return toast("You are not tired enough to sit still.");
        if (apply((st) => engine.rest(st, "short"), "rest")) repaint();
      } }, h("span", { text: "Take a short rest" }), h("small", { text: (s.hero.hitDice === 1 ? "1 hit die left" : (s.hero.hitDice || 0) + " hit dice left") + ". Restores short rest abilities." })),
      h("p", { class: "note", text: "Long rests need a bed. The Lantern and Last has one." })),
  ];
}
const PANELS = { self: selfPanel, pack: packPanel, people: peoplePanel, journal: journalPanel, clock: clockPanel };

// ------------------------------------------------------------ the market
export function openMarket(onChange) {
  let side = "buy";
  const purse = h("p", { class: "purse" });
  const list = h("ul", { class: "items" });
  const tabs = h("div", { class: "seg", role: "tablist" }, ["buy", "sell"].map((id) => h("button", { type: "button", role: "tab", class: "seg-btn", dataset: { side: id }, onclick: () => { side = id; sfx("tick"); paint(); } }, id === "buy" ? "Buy" : "Sell")));
  const box = sheet({ title: "The market", className: "sheet-tall market", body: [h("div", { class: "market-head" }, tabs, purse), list], onClose: () => { if (onChange) onChange(); } });
  const price = (item) => (engine.sellPrice ? engine.sellPrice(item) : Math.floor((item.price || 0) / 2));
  function paint() {
    const hero = app.state.hero;
    purse.replaceChildren(ico("coin"), h("b", { text: hero.gold }), " gold");
    for (const b of tabs.children) b.setAttribute("aria-selected", String(b.dataset.side === side));
    if (side === "buy") {
      list.replaceChildren(...SHOP.map((id) => itemOf(id)).filter((i) => i.price > 0).map((item) => {
        const have = (hero.items.find((x) => x.id === item.id) || {}).qty || 0;
        const poor = hero.gold < item.price;
        return row(item, (itemLine(item) || item.text) + (have ? ". You have " + have : ""), item.price, "Buy", poor, () => {
          if (poor) return toast("You are " + (item.price - hero.gold) + " gold short.");
          if (apply((s) => engine.buy(s, item.id), "coin")) { toast("Bought: " + item.name, { glyph: itemGlyph(item) }); paint(); }
        });
      }));
      return;
    }
    const mine = hero.items.map((x) => ({ item: itemOf(x.id), qty: x.qty })).filter(({ item }) => item.price > 0 && item.kind !== "key" && price(item) > 0);
    if (!mine.length) { list.replaceChildren(h("li", { class: "empty", text: "Nothing here anyone would pay for." })); return; }
    list.replaceChildren(...mine.map(({ item, qty }) => {
      const worn = Object.values(hero.gear || {}).includes(item.id);
      return row(item, (worn ? "You are using this. " : "") + (itemLine(item) || item.text), price(item), "Sell", false, () => {
        if (apply((s) => engine.sell(s, item.id), "coin")) { toast("Sold: " + item.name, { glyph: "coin" }); paint(); }
      }, qty);
    }));
  }
  const row = (item, text, cost, verb, off, run, qty) => h("li", { class: "item" },
    h("button", { type: "button", class: "item-main", onclick: () => explainItem(item.id) }, ico(itemGlyph(item)), h("span", null, h("b", { text: item.name + (qty > 1 ? " x" + qty : "") }), h("small", { text }))),
    h("button", { type: "button", class: "btn btn-small price", "aria-disabled": off ? "true" : null, "aria-label": verb + " " + item.name + " for " + cost + " gold", onclick: run }, h("span", { text: verb }), h("b", null, ico("coin"), String(cost))));
  paint();
  return box;
}
