// The DM without a network: understands typed text well enough to roll the right dice and answer in
// the voice of the game.
//
//   offlineFreeText({ state, text, ruling, engine }) -> { state, events, narrative, choices, via, outcome }
//       ruling: the one that came with a tapped AI choice, if any
//       via "scripted": the text meant a written choice; its words are in the events and narrative is ""
//   matchIntent(text, digest)                -> what the player means and how sure we are
//
// The live DM uses the same matcher: a confident match needs no Rules Arbiter.

import { NPCS, COMPANIONS } from "../data/world.js";
import { digest, lookup, safe, personName, peopleHere, PEOPLE } from "./prompts.js";

// ---------------------------------------------------------------- words

const OPENERS = /^(?:(?:please|ok(?:ay)?|so|then|now|and|well|um+|uh+)\b[\s,]*|i(?:'d| would)? (?:want|like|love|need|wish|try|attempt|decide|choose|am going|start|begin) (?:to )?|i(?:'ll| will|'m going to| can| could| should)? |let me |let's |we |can i |could i |may i |try(?: and| to) |attempt to |claude |my character )+/;
const STOP = new Set(("a an the to of in on at for with and or but my your his her their its it this that these those i me you he she they we us "
  + "is are was be been do does did will would can could should may might some any there here what's up out just really very quietly carefully slowly "
  + "about into onto from over by as if so then please try go").split(" "));

// Words that mean the same thing to a player. The first is the one compared.
const SAME = [
  "attack hit strike stab slash shoot punch kick fight kill slay swing charge",
  "go walk head travel visit enter follow approach return step cross", "leave exit",
  "ask question enquire inquire", "talk speak chat greet converse", "tell say admit confess explain answer",
  "look examine inspect study observe watch view check", "search rummage investigate explore ransack",
  "take grab pick collect accept keep claim", "refuse decline reject deny", "break smash destroy shatter burn force ruin",
  "give hand offer pay donate", "help aid assist save", "listen hear eavesdrop", "rest sleep nap camp",
  "sneak hide creep slip", "lie bluff deceive trick", "threaten intimidate scare", "persuade convince reason",
  "pray kneel", "read skim", "open unlock", "steal pocket pickpocket swipe", "wait linger pause", "sing hum",
];
const CANON = new Map(SAME.flatMap((line) => line.split(" ").map((w) => [w, line.split(" ")[0]])));

const stem = (w) => {
  if (CANON.has(w)) return CANON.get(w);
  const cut = w.replace(/'s$/, "").replace(/(..[^aeious])s$/, "$1").replace(/(...)(?:ing|ed)$/, "$1");
  return CANON.get(cut) ?? CANON.get(`${cut}e`) ?? cut;
};

const tokens = (text) => text.toLowerCase().replace(/[\u2018\u2019]/g, "'").match(/[a-z0-9']+/g) ?? [];
const strip = (text) => {
  const words = text.toLowerCase().replace(/[\u2018\u2019]/g, "'").replace(/\s+/g, " ").trim();
  return words.replace(OPENERS, "").trim() || words;
};
const VERBS = new Set(CANON.values());
const content = (text) => tokens(text).filter((w) => !STOP.has(w) || VERBS.has(CANON.get(w))).map(stem);
const NEGATIVE = /\b(?:don't|do not|not|never|without|refuse|won't|avoid|stop)\b/;

// How close typed text is to a written choice, 0 to 1. A different opening verb means a different
// deed, however many other words agree: "destroy the shard" is not "claim the shard".
export function similarity(typed, label) {
  const mine = strip(typed);
  const theirs = strip(label);
  if (tokens(mine).join(" ") === tokens(theirs).join(" ")) return 1;
  const a = content(mine);
  const b = content(theirs);
  if (!a.length || !b.length) return 0;
  const setB = new Set(b);
  const shared = [...new Set(a)].filter((w) => setB.has(w));
  if (!shared.length) return 0;
  const precision = shared.length / new Set(a).size;
  const recall = shared.length / setB.size;
  let score = (2 * precision * recall) / (precision + recall);
  const [leadA, leadB] = [a[0], b[0]];
  const loose = new Set([leadA, leadB]).has("talk") && /^(talk|ask|tell)$/.test(leadA) && /^(talk|ask|tell)$/.test(leadB);
  if (leadA !== leadB && !loose) score *= VERBS.has(leadA) || VERBS.has(leadB) ? 0.5 : 0.8;
  if (shared.length === 1 && VERBS.has(shared[0]) && setB.size > 1) score *= 0.6;
  if (NEGATIVE.test(mine) !== NEGATIVE.test(theirs)) score *= 0.4;
  return score;
}

// ---------------------------------------------------------------- intents

const roll = (skill, dc, approach, extra = {}) => ({ skill, dc, approach, ...extra });

// In order of preference when two verbs are equally early in the sentence.
const INTENTS = [
  ["flee", /\b(?:flee|run away|escape|retreat|get out of here|run for it)\b/, null],
  ["attack", /\b(?:attack|hit|strike|stab|slash|shoot|punch|kick|fight|kill|slay|swing|charge|headbutt|throttle|lunge)\b/, null],
  ["defend", /\b(?:defend|block|parry|brace|guard|dodge|raise my shield|take cover)\b/, null],
  ["steal", /\b(?:steal|pickpocket|pocket|swipe|pilfer|rob|filch|palm|nick)\b/, roll("sleight", 14, "sneak")],
  ["sneak", /\b(?:sneak|hide|creep|slip past|slip by|tiptoe|stay out of sight|skulk|stealth)\b/, roll("stealth", 13, "sneak")],
  ["lie", /\b(?:lie|bluff|deceive|pretend|trick|mislead|make up|claim to be|pose as|con|flatter)\b/, roll("deception", 13, "pull")],
  ["threaten", /\b(?:threaten|intimidate|scare|menace|loom|glare|frighten|blackmail|demand)\b/, roll("intimidation", 13, "pull")],
  ["persuade", /\b(?:persuade|convince|reason with|negotiate|plead|beg|appeal|bargain|haggle|talk (?:\w+ ){1,3}into)\b/, roll("persuasion", 13, "honest")],
  ["search", /\b(?:search|rummage|investigate|explore|look for|hunt for|ransack|dig|look (?:under|behind|inside)|find)\b/, roll("investigation", 12, "skill")],
  ["listen", /\b(?:listen|eavesdrop|hear|overhear)\b/, roll("perception", 11, "skill")],
  ["climb", /\b(?:climb|scale|scramble|vault|jump|leap|swim|clamber|balance)\b/, roll("athletics", 12, "skill")],
  ["break", /\b(?:break|smash|destroy|shatter|force open|kick down|bash|pry|tear|topple|push over|burn)\b/, roll("athletics", 14, "force")],
  ["heal", /\b(?:heal|bandage|patch up|treat|tend|stitch|first aid|mend)\b/, roll("medicine", 11, "skill")],
  ["pray", /\b(?:pray|kneel|bless|ask the gods|say grace|light a candle)\b/, roll("religion", 11, "mind")],
  ["sing", /\b(?:sing|hum|whistle|play (?:a |my |the )?(?:song|tune|lute|music|harp|drum)|recite)\b/, roll("performance", 11, "skill")],
  ["perform", /\b(?:perform|dance|juggle|cartwheel|backflip|somersault|show off|do (?:a |some )?(?:trick|tricks|handstand))\b/, roll("performance", 12, "skill")],
  ["joke", /\b(?:joke|jest|quip|pun|make (?:\w+ )?laugh|tease|tell (?:\w+ ){0,3}(?:joke|pun))\b/, roll("performance", 12, "honest")],
  ["comfort", /\b(?:comfort|console|hug|reassure|apologi[sz]e|thank|hold (?:his|her|their) hand|sit with)\b/, roll("insight", 10, "honest")],
  ["cast", /\b(?:cast|conjure|channel|invoke|summon|use my magic|spell)\b/, roll("arcana", 12, "mind")],
  ["pet", /\b(?:pet|stroke|scratch|feed) (?:the |a |that |my )?(?:\w+ )?(?:cat|dog|horse|fox|goat|mule|animal|bird|crow|hound|creature|pip)\b/, roll("animal", 10, "honest")],
  ["read", /\b(?:read|skim|decipher|translate|study the (?:book|letter|page|inscription|writing))\b/, roll("history", 11, "mind")],
  ["flirt", /\b(?:flirt|kiss|seduce|make out|make love|sleep with|undress|strip|romance|fondle|grope|sex|sexy)\b/, null],
  ["help", /\b(?:help|aid|assist|lend a hand|carry (?:it|that|this) for|volunteer)\b/, null],
  ["eat", /\b(?:eat|drink|order|have (?:a|some) (?:drink|meal|soup|ale|tea|breakfast|bread)|taste|cook)\b/, null],
  ["brand", /\b(?:brand|the mark on my|my chest|my sternum)\b/, null],
  ["remember", /\b(?:remember|recall|think back|my past|my memory|who am i|who made me|where (?:do|did) i come from)\b/, null],
  ["rest", /\b(?:rest|sleep|nap|camp|lie down|catch my breath|sit down|take a break)\b/, null],
  ["give", /\b(?:give|hand (?:over|him|her|them|back)|offer|donate|tip|pay)\b/, null],
  ["talk", /\b(?:talk|speak|chat|greet|say|tell|ask|hello|hi|hey|introduce|question|converse|shout|call out|whisper)\b/, null],
  ["go", /\b(?:go|walk|head|travel|visit|enter|return|leave|move|journey|follow|wander|cross|step|exit)\b/, null],
  ["look", /\b(?:look|examine|inspect|observe|watch|see|glance|peer|study|check|stare|gaze)\b/, null],
  ["wait", /\b(?:wait|linger|pause|stand still|do nothing|stay|breathe|think|sit|loiter|daydream|nothing)\b/, null],
];

const QUESTIONS = [
  ["who", /^(?:who(?:'s| is| are)|tell me about|what do i know (?:about|of))\b/],
  ["where", /^(?:where am i|what(?:'s| is) this place|where(?:'s| is) this)\b/],
  ["options", /^(?:what (?:can|should|do) i do|what now|where (?:can|should|do) i go|what(?:'s| is) next|i'm (?:stuck|lost))\b|^(?:help|hint|options)(?: me)?[.!?]*$/],
  ["pack", /^(?:what (?:do i have|am i carrying|have i got)|inventory|check my (?:bag|pack|pockets|inventory|gear)|empty my pockets|look in my (?:bag|pack))\b/],
  ["health", /^(?:how (?:am i|hurt am i|do i feel)|check (?:my )?(?:wounds|health)|am i (?:hurt|dying|ok|okay))\b/],
];

const ALIASES = {
  mira: ["innkeeper", "landlady", "barkeep"], oren: ["chaplain", "priest", "brother"], sable: ["courier"], tamsin: ["girl", "kid", "child"],
  garrick: ["reeve", "lawman"], isolde: ["forewoman", "karn"], wren: ["abbess"], archivist: ["librarian", "mirror face"], pip: ["fox"],
  vaelor: ["lich"], hespa: ["trader", "merchant", "shopkeeper"], bram: ["smith", "blacksmith"], fen: ["bonesetter", "doctor", "healer"],
  odalys: ["clerk"], corrigan: ["old man"], vast: ["overseer"], halloran: ["ferryman"], hunter: ["ruse adder", "brand hunter"],
};

const has = (text, phrase) => new RegExp(`(?:^|[^a-z])${phrase.toLowerCase().replace(/[^a-z0-9 ']/g, ".")}(?:'s|s)?(?![a-z])`).test(text);

function personIn(text, here) {
  const hits = PEOPLE.filter((p) => has(text, p.call) || (ALIASES[p.id] ?? []).some((a) => has(text, a)));
  return (hits.find((p) => here.includes(p.id)) ?? hits[0])?.id ?? null;
}

// The longest name in the list that the text mentions.
function namedIn(text, list) {
  const words = new Set(tokens(text).map((w) => w.replace(/'s$|s$/, "")));
  let best = null;
  for (const entry of list) {
    const parts = tokens(entry.name).filter((w) => !STOP.has(w)).map((w) => w.replace(/s$/, ""));
    if (parts.length && parts.every((w) => words.has(w)) && parts.length > (best?.size ?? 0)) best = { entry, size: parts.length };
  }
  return best?.entry ?? null;
}

function foeIn(text, foes) {
  const words = new Set(tokens(text));
  const named = foes.find((f) => tokens(f.name).some((w) => w.length > 2 && words.has(w)));
  return named ?? [...foes].sort((a, b) => a.hp - b.hp)[0] ?? null;
}

const PLACE_WORDS = {
  "hub.square": "town square ashveil crossroads", "hub.market": "market shop stalls store", "hub.inn": "inn tavern lantern bar",
  "hub.infirmary": "infirmary healer hospital", "hub.board": "board jobs notices", "cinder.arrive": "emberfall foundry cinder",
  "drowned.arrive": "orrin's lake chapel drowned", "hollow.arrive": "library quiet hollow", "finale.arrive": "spire tower vaelor",
};

function placeIn(text, travel) {
  const words = new Set(tokens(text));
  let best = null;
  for (const place of travel) {
    const known = new Set([...tokens(place.title ?? ""), ...tokens(PLACE_WORDS[place.id] ?? "")].filter((w) => !STOP.has(w) && w.length > 2));
    const hits = [...known].filter((w) => words.has(w)).length;
    if (hits > (best?.hits ?? 0)) best = { id: place.id, hits };
  }
  return best?.id ?? null;
}

// "Leave", "go outside", "head back": the written choice that does that, if there is one.
const LEAVING = /^(?:leave|exit|go (?:back )?(?:out|outside|away|back)|(?:walk|step|head|get) (?:back )?(?:out|outside|away|back|off)|return)\b/;
const EXIT_LABEL = /^(?:leave|back|go back|head (?:back|out)|step (?:back|out)|walk (?:away|out)|return)\b/i;

function exitFrom(text, d) {
  if (!LEAVING.test(text) || tokens(text).length > 6) return null;
  return d.choices.find((c) => !c.blocked && EXIT_LABEL.test(c.label))?.id ?? null;
}

// The thing a player points at: "examine the ledger closely" is about the ledger. Only plain single
// objects count, so that no line written for furniture is ever said about a person.
const THINGS = new Set(("ledger book page letter note map notice board poster sign inscription symbol rune painting picture portrait statue altar bell "
  + "door gate window wall floor ceiling roof chimney fireplace hearth lamp lantern candle table desk counter shelf cupboard drawer cabinet chest box crate "
  + "barrel cart wagon well bucket lock key machine furnace lever wheel gear chain rope pipe valve engine boat anchor net mirror clock stone rock tree log "
  + "bag sack bed chair bench stool cup mug bottle jar pot kettle rug carpet curtain ladder grate hinge bridge grave tomb coffin skull bone file card "
  + "index catalogue scroll sword shield helmet coat boot ring coin").split(" "));

function thingIn(text) {
  const words = tokens(text);
  for (let i = 0; i < words.length; i++) {
    if (!["the", "this", "that"].includes(words[i])) continue;
    for (let j = i + 1; j <= i + 3 && j < words.length && !STOP.has(words[j]); j++) {
      if (THINGS.has(words[j]) && !THINGS.has(words[j + 1])) return `the ${words.slice(i + 1, j + 1).join(" ")}`;
    }
  }
  return null;
}

// Harder where the story is harder.
function tune(ruling, d) {
  if (!ruling) return { skill: null, stat: null, dc: 10, adv: 0, approach: null };
  const mood = d.mood === "tense" || d.mood === "eerie" || d.mood === "battle" ? 1 : 0;
  const place = d.region === "hub" ? 0 : d.region === "finale" ? 2 : 1;
  return { stat: null, adv: 0, ...ruling, dc: ruling.dc + mood + place };
}

// digest comes from prompts.js. The result always has { intent, confidence, ruling } and may have
//   choice   a written choice the player clearly means
//   travel   a place from travelTargets
//   action   { type, id, target } for engine.act in a fight, or { type: "item", id } outside one
//   npc, foe, ability, item, question
export function matchIntent(typed, d) {
  const text = strip(typed);
  const words = tokens(text);
  const here = peopleHere(d);
  const npc = personIn(text, here);
  const base = { npc, text, thing: npc ? null : thingIn(text) };
  const hurt = d.state.hero.hp < d.state.hero.maxHp;

  let best = null;
  for (const choice of d.choices) {
    if (choice.blocked) continue;
    const score = similarity(typed, choice.label);
    if (score > (best?.score ?? 0)) best = { id: choice.id, score };
  }
  if (best && best.score >= 0.62) {
    return { ...base, intent: "choice", choice: best.id, confidence: best.score, ruling: tune(null, d) };
  }
  const exit = exitFrom(text, d);
  if (exit) return { ...base, intent: "choice", choice: exit, confidence: 0.85, ruling: tune(null, d) };

  for (const [question, pattern] of QUESTIONS) {
    if (pattern.test(text) && (question !== "who" || npc)) {
      return { ...base, intent: question, question: true, confidence: 0.6, ruling: tune(null, d) };
    }
  }

  // Long, many-part or negative sentences deserve a reader, so confidence drops.
  let doubt = 0;
  if (words.length > (/^(?:talk|speak|tell|ask|say)\b/.test(text) ? 13 : 9)) doubt += 0.15;
  if (words.length > 16) doubt += 0.25;
  if (/[.;!?]\s+\S|\b(?:then|until (?!morning|dawn|dark|noon|night|evening)|unless|because|so that|and)\b|(?:^|\b(?!a )\w+,? )while\b/.test(text)) doubt += 0.15;
  if (NEGATIVE.test(text)) doubt += 0.35;
  if (/\b(?:burn|set fire|on fire|torch|explode|blow up)\b/.test(text)) doubt += 0.35;
  if (/\?\s*$/.test(typed)) doubt += 0.2;
  const sure = (n) => Math.max(0.1, Math.round((n - doubt) * 100) / 100);

  const verbs = INTENTS // a stable sort keeps the listed order for ties
    .map(([intent, pattern, ruling]) => ({ intent, ruling, at: text.search(pattern) }))
    .filter((v) => v.at >= 0)
    .sort((a, b) => a.at - b.at);
  const lead = verbs[0] ?? null;
  const intentIs = (...names) => names.includes(lead?.intent);

  const ability = namedIn(text, d.abilities.filter((a) => !a.passive && a.left > 0));
  const item = namedIn(text, d.items);
  const consumable = item && ["potion", "scroll"].includes(item.kind);

  if (d.foes.length) {
    const foe = foeIn(text, d.foes);
    const fight = (intent, action, n) => ({ ...base, intent, foe, action, ability, item, confidence: sure(n), ruling: tune(null, d) });
    if (ability && !intentIs("flee")) return fight("cast", { type: "ability", id: ability.id, target: foe.key }, 0.95);
    if (consumable) return fight("item", { type: "item", id: item.id, target: foe.key }, 0.95);
    if (npc && (d.state.companions ?? []).includes(npc) && !intentIs("attack")) return fight("companion", { type: "companion", target: foe.key }, 0.85);
    if (intentIs("attack")) return fight("attack", { type: "ability", id: "strike", target: foe.key }, 0.95);
    if (intentIs("flee")) return fight("flee", { type: "flee" }, 0.95);
    if (intentIs("defend", "wait")) return fight("defend", { type: "defend" }, 0.9);
  } else {
    if (consumable && (intentIs("eat", "cast", "heal") || /\b(?:use|drink|quaff|read|apply)\b/.test(text))) {
      return { ...base, intent: "item", item, action: { type: "item", id: item.id }, confidence: sure(0.95), ruling: tune(null, d) };
    }
    const travel = placeIn(text, d.travel);
    if (travel && (intentIs("go") || (!lead && words.length <= 4))) {
      return { ...base, intent: "travel", travel, confidence: sure(0.95), ruling: tune(null, d) };
    }
    // Healing and boons simply work. Anything else thrown about in company takes some control.
    const mending = intentIs("heal") && hurt && !npc ? ability ?? d.abilities.find((a) => a.kind === "heal" && a.left > 0) : null;
    const cast = mending ?? (ability && (intentIs("cast") || /\b(?:use|with|cast)\b/.test(text) || words.length <= 4) ? ability : null);
    if (cast) {
      const spend = { ability: cast.id };
      const gentle = cast.kind === "heal" ? hurt : ["buff", "guard"].includes(cast.kind);
      return {
        ...base, intent: "cast", ability: cast, confidence: sure(0.9),
        ruling: gentle ? { ...tune(null, d), spend } : tune(roll("arcana", 12, "mind", { spend }), d),
      };
    }
  }

  if (!lead) {
    // A bare name is an attempt to talk to someone.
    if (npc && words.length <= 3) return { ...base, intent: "talk", confidence: 0.7, ruling: tune(null, d) };
    // So is a question put to nobody in particular while someone is talking to you.
    if (d.speaker && /^(?:why|what|who|how|when|where|is|are|do|does|did|have|has|can|will) /.test(text)) {
      return { ...base, intent: "talk", confidence: 0.6, ruling: tune(null, d) };
    }
    return { ...base, intent: "other", confidence: 0.1, ruling: tune(null, d) };
  }

  const ruling = tune(lead.ruling, d);
  if (lead.intent === "rest") ruling.rest = /\b(?:sleep|camp|night|long rest|lie down|bed)\b/.test(text) ? "long" : "short";
  // Violence with nobody to fight, gifts and open requests all depend on context the matcher lacks.
  const plain = { look: 0.9, wait: 0.9, listen: 0.9, search: 0.9, sneak: 0.9, rest: 0.9, joke: 0.85, sing: 0.9, perform: 0.9, pray: 0.9, climb: 0.85, persuade: 0.85, lie: 0.85, threaten: 0.85, steal: 0.85, talk: 0.85, comfort: 0.85, read: 0.8, break: 0.8, pet: 0.9, eat: 0.85, brand: 0.6, remember: 0.6 };
  const others = verbs.slice(1).filter((v) => v.at > lead.at + 2 && !["look", "go", "talk", "wait", "help", "give", "brand", "remember"].includes(v.intent));
  let n = (plain[lead.intent] ?? 0.55) - 0.12 * others.length;
  if (lead.at > 14) n -= 0.15;
  return { ...base, intent: lead.intent, ability, item, confidence: sure(n), ruling };
}

// ---------------------------------------------------------------- doing it

// Runs a matched intent through the engine. Never touches the state itself.
export function perform(state, m, engine) {
  // A typed deed is a main action. If this turn's is spent, the turn ends first and the foes answer.
  if (state.combat && state.combat.main < 1) {
    const ended = engine.act(state, { type: "end" });
    if (ended.state.combat && ended.state.combat.main > 0 && !ended.state.ending) {
      const done = perform(ended.state, m, engine);
      return { ...done, events: [...ended.events, ...done.events] };
    }
    return { ...ended, outcome: "none" };
  }
  let result;
  if (m.choice) result = engine.choose(state, m.choice);
  else if (m.travel) result = typeof engine.travel === "function" ? engine.travel(state, m.travel) : engine.applyDelta(state, { goto: m.travel });
  else if (m.action && state.combat) result = engine.act(state, m.action);
  else if (m.action) result = engine.useItem(state, m.action.id);
  else result = engine.improvise(state, m.ruling);
  return { ...result, outcome: result.outcome ?? outcomeOf(result.events) };
}

function outcomeOf(events) {
  const real = events.filter((e) => e.t !== "info");
  if (events.some((e) => e.t === "error") && real.every((e) => e.t === "error")) return "blocked";
  const mine = events.filter((e) => e.who === "hero" || (e.t === "damage" && e.key));
  const check = events.find((e) => e.t === "roll" && e.who === "hero");
  if (check) return check.ok ? "success" : "fail";
  return mine.some((e) => e.t === "heal" || (e.t === "damage" && e.key)) ? "success" : "none";
}

// ---------------------------------------------------------------- words back

function hash(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}
const mark = (line) => hash(line).toString(36);
const RECENT = 14;

// Picks a line this game has not used lately, and that has everything it needs.
function pick(pool, slots, recent, seed) {
  let usable = pool.filter((line) => [...line.matchAll(/\{(\w+)\}/g)].every(([, slot]) => slots[slot]));
  if (!usable.length) return "";
  // Lines about the very thing the player named come first, while there are fresh ones.
  const pointed = usable.filter((line) => line.includes("{thing}") && !recent.includes(mark(line)));
  if (pointed.length) usable = pointed;
  const start = hash(seed) % usable.length;
  const order = usable.map((_, i) => usable[(start + i) % usable.length]);
  // Everything used lately: take the one used longest ago.
  const line = order.find((l) => !recent.includes(mark(l)))
    ?? order.reduce((a, b) => (recent.lastIndexOf(mark(a)) <= recent.lastIndexOf(mark(b)) ? a : b));
  recent.push(mark(line));
  return line.replace(/\{(\w+)\}/g, (_, slot) => slots[slot]).replace(/(^|[.!?]["\u201d]? |\n)the /g, "$1The ");
}

// Questions about the hero or the place that need neither dice nor a DM. Null when there is no answer.
export function plainAnswer(m, d, typed) {
  const narrative = answer(m, d, d.state);
  if (!narrative) return null;
  const state = remember(d.state, { text: typed, narrative, choices: d.state.aiChoices ?? [] });
  return { state, events: [], narrative, choices: state.aiChoices, via: "offline", outcome: "none" };
}

// "Mira", not "Mira Vance", and "the Archivist" in the middle of a sentence.
function shortName(id) {
  const person = PEOPLE.find((p) => p.id === id);
  if (!person) return personName(id);
  return /^The /.test(person.name) ? `the ${person.call}` : person.call;
}

const capital = (s) => s.charAt(0).toUpperCase() + s.slice(1);

function answer(m, d, state) {
  const h = state.hero;
  if (m.intent === "who") {
    const known = peopleHere(d).includes(m.npc) || Object.hasOwn(state.approval ?? {}, m.npc);
    const text = lookup(NPCS, m.npc)?.text ?? lookup(COMPANIONS, m.npc)?.text;
    return known && text ? `${personName(m.npc)}. ${text}` : null;
  }
  if (m.intent === "where") return `This is ${d.title}. ${d.paragraphs[0] ?? ""}`.trim();
  if (m.intent === "pack") {
    const things = d.items.map((i) => (i.qty > 1 ? `${i.name} (${i.qty})` : i.name));
    return things.length
      ? `You go through your pockets. ${capital(things.join(", "))}. And ${h.gold} gold, which you count twice.`
      : `You go through your pockets and find mostly pocket. There is ${h.gold} gold, which you count twice.`;
  }
  if (m.intent === "health") {
    const share = h.hp / h.maxHp;
    const state_ = share >= 1 ? "Nothing hurts that did not hurt already." : share > 0.6 ? "Bruised, upright, and mildly annoyed about it."
      : share > 0.3 ? "You are holding one side without having decided to." : "Badly. You are being brave about it, mostly from lack of alternatives.";
    return `${state_} ${h.hp} of ${h.maxHp}, if you were a person who counted.`;
  }
  if (m.intent === "options") {
    const labels = d.choices.slice(0, 3).map((c) => c.label.replace(/[.]$/, ""));
    if (labels.length) return `You weigh it up. As far as you can see, the plain ways forward are these: ${labels.join("; ")}. Nobody is stopping you from inventing another.`;
  }
  return null;
}

// Small rewards for typed play, once per kind of deed in each scene, so nobody farms the furniture.
const REWARDS = {
  search: { xp: 5, gold: 4 }, listen: { xp: 5 }, read: { xp: 5 }, pray: { xp: 5 }, climb: { xp: 5 }, break: { xp: 3 },
  sneak: { xp: 5 }, sing: { xp: 5, approval: 1 }, perform: { xp: 5, approval: 1 }, joke: { approval: 2 }, comfort: { approval: 3 }, persuade: { xp: 5, approval: 2 },
  lie: { xp: 5 }, threaten: { approval: -3 }, steal: { gold: 6, approval: -4 }, help: { approval: 2, free: true }, pet: { approval: 1 },
};

function reward(m, d, outcome, memory) {
  const prize = REWARDS[m.intent];
  if (!prize || !(outcome === "success" || (prize.free && outcome === "none"))) return null;
  const spent = memory.typed?.scene === d.state.scene ? memory.typed.deeds ?? [] : [];
  if (spent.includes(m.intent)) return null;
  memory.typed = { scene: d.state.scene, deeds: [...spent, m.intent] };
  const who = m.npc && peopleHere(d).includes(m.npc) ? m.npc : d.speaker;
  const delta = { xp: prize.xp ?? 0, gold: prize.gold ?? 0 };
  if (prize.approval && who) delta.approval = [{ npc: who, delta: prize.approval }];
  return delta;
}

// Adds what was typed and what was answered to a copy of the state.
export function remember(state, { text, narrative, choices = [], flags = {} }) {
  const log = [...(state.log ?? [])];
  if (text) log.push({ turn: state.turn, kind: "player", text: safe(text, 400) });
  if (narrative) log.push({ turn: state.turn, kind: "dm", text: narrative });
  return { ...state, flags: { ...state.flags, ...flags }, log: log.slice(-80), aiChoices: choices };
}

const sameWords = (a, b) => tokens(a).join(" ") === tokens(b).join(" ");

// The ruling that came with an AI-made choice, when that is what the player tapped or typed.
export const tappedRuling = (state, typed) =>
  (state.aiChoices ?? []).find((c) => c?.ruling && sameWords(c.label, typed))?.ruling ?? null;

export function offlineFreeText({ state, text, ruling, engine }) {
  const typed = safe(text, 400) || "look around";
  const d = digest(state, engine);
  const m = matchIntent(typed, d);
  const tapped = ruling ?? tappedRuling(state, typed);
  if (tapped) Object.assign(m, { ruling: tapped, action: null, travel: null, choice: null, question: false });
  if (m.intent === "choice" && !m.choice) m.intent = "other";

  // This module's own memory, kept in the save: { recent: line marks, typed: { scene, deeds } }.
  const memory = { ...state.flags?.dm };
  const recent = [...(Array.isArray(memory.recent) ? memory.recent : [])];
  const seed = `${state.turn}|${state.rng}|${typed}`;

  if (m.question) {
    const direct = plainAnswer(m, d, typed);
    if (direct) return direct;
    m.intent = m.intent === "options" ? "wait" : "look";
  }

  const done = perform(state, m, engine);
  if (m.choice) return { state: done.state, events: done.events, narrative: "", choices: [], via: "scripted", outcome: done.outcome };

  let { state: next, events } = done;
  const prize = reward(m, d, done.outcome, memory);
  if (prize) {
    const paid = engine.applyDelta(next, prize);
    next = paid.state;
    events = [...events, ...paid.events];
  }

  const present = m.npc ? peopleHere(d).includes(m.npc) : Boolean(d.speaker);
  const who = present ? m.npc ?? d.speaker : null;
  const slots = {
    who: who ? shortName(who) : "",
    absent: m.npc && !present ? shortName(m.npc) : "",
    thing: m.thing ?? "",
    ability: m.ability?.name ?? "",
    item: m.item?.name?.toLowerCase() ?? "",
    foe: m.foe?.name ?? "",
    place: d.travel.find((t) => t.id === m.travel)?.title ?? "",
  };
  const narrative = compose(m, d, done, slots, who, recent, seed, events);
  memory.recent = recent.slice(-RECENT);
  return {
    state: remember(next, { text: typed, narrative, flags: { dm: memory } }),
    events, narrative, choices: [], via: "offline", outcome: done.outcome,
  };
}

function compose(m, d, done, slots, who, recent, seed, events) {
  const say = (pool, salt = "") => pick(pool, slots, recent, seed + salt);
  const fighting = d.foes.length > 0;
  if (done.outcome === "blocked") return say(LINES.blocked.none, "b");
  if (slots.absent && ["talk", "persuade", "lie", "threaten", "joke", "comfort", "attack", "steal", "help", "give"].includes(m.intent)) {
    return say(LINES.absent.none);
  }
  if (fighting && m.action) {
    const beaten = events.some((e) => e.t === "defeat");
    const kind = m.intent === "cast" || m.intent === "companion" || m.intent === "item" ? m.intent : m.intent === "defend" || m.intent === "flee" ? m.intent : "fight";
    const pool = kind === "fight" && beaten ? LINES.fight.win : LINES[kind][done.outcome] ?? LINES[kind].none ?? LINES.fight.none;
    return say(pool);
  }
  if (m.intent === "talk" && who && PEOPLE_LINES[who]) return say([...PEOPLE_LINES[who], ...LINES.talk.none.filter((l) => l.includes("{who}"))]);
  const set = LINES[m.intent] ?? LINES.other;
  const line = say(set[done.outcome] ?? set.none ?? set.success ?? LINES.other.none);
  // Now and then the place answers too.
  const moods = MOOD_LINES[d.mood] ?? MOOD_LINES.calm;
  const extra = !m.travel && hash(`${seed}m`) % 5 < 2 ? say(moods, "m") : "";
  return extra ? `${line}\n\n${extra}` : line;
}

// ---------------------------------------------------------------- the lines
// {who} someone present, {absent} someone who is not, {ability} {item} {foe} {place} as named.
// A line is only used when everything it names is known.

const LINES = {
  look: { none: [
    "You look properly, the way you would read a page twice. The details were there the first time, waiting to be asked.",
    "Nothing leaps out at you. On balance, that is good news.",
    "You notice which floorboards are worn and which are not. People walk around something here without knowing they do it.",
    "You count the exits. You do not remember learning the habit, which makes it one of the oldest things you own.",
    "The closer you look, the more ordinary it gets. Then somebody coughs and you find you have been staring.",
    "You take it in from left to right and then from right to left, in case the place was hiding something from people who only read one way.",
    "Dust, mostly. Good dust, though. It shows where hands have been, and one of the hands was in a hurry.",
    "You give {thing} your full attention. It has not had anybody's full attention in some time, and it shows.",
    "You look at {thing} from the front, then from the side, where most things keep their secrets. A scratch, a thumbprint, a repair somebody was proud of.",
    "Up close, {thing} is older than it pretends to be. Someone has touched the same spot over and over, for luck or out of worry.",
    "You lean in. There is nothing wrong with {thing}. You file that under suspicious and move on.",
    "You study {who} for a moment. {who} lets you, which tells you more than the studying did.",
  ] },
  wait: { none: [
    "You wait. The world, given a moment of silence, fills it with a dripping gutter.",
    "You do nothing, carefully. It turns out to be harder than most things you have tried since waking.",
    "Time passes at its usual rate. The brand beats a little behind your heart, like someone following at a polite distance.",
    "You stand still long enough for a sparrow to make a decision about you. It is a fair one.",
    "A minute goes by. You know nine hundred words for patience and spend it choosing a favourite.",
    "You let the moment be. It does not thank you, but it does get quieter.",
    "{who} waits too. It becomes a small contest, and nobody is sure who wins.",
  ] },
  search: {
    success: [
      "You find it because you look where a tired person would have put it. There is a little coin with it, long since given up on.",
      "Behind the obvious place is a less obvious place, and in the less obvious place is something worth pocketing.",
      "Your fingers find the loose edge before your eyes do. Whoever hid this trusted the dark more than it deserved.",
      "There. Folded small and pushed deep, the way people hide things they mean to come back for.",
      "You go over {thing} an inch at a time, and at the fourth inch it gives something up: a gap, a catch, a few coins pushed in behind.",
      "Whoever last had {thing} was careful, and careful people leave things exactly where you would expect a careful person to leave them. You collect.",
      "You turn up a few coins and the clear impression that somebody searched here before you, less politely.",
    ],
    fail: [
      "You find a button. You look for the coat, on principle, and do not find that either.",
      "If there is anything here, it is better at this than you are.",
      "You search thoroughly and come away with clean corners and dirty knees.",
      "You learn a good deal about {thing}, all of it true and none of it useful.",
      "You search {thing} twice, the second time out of pride. It has been emptied by an expert, or it was never full.",
      "You find where something used to be. The shape of it is still there in the dust, and that is all it is willing to tell you.",
      "Nothing. You put everything back a little neater than it was, which will worry somebody.",
    ],
  },
  listen: {
    success: [
      "You hold your breath and the place exhales. Under the obvious sounds there is a quieter one, and now you know where it is coming from.",
      "Two voices, a wall away. You catch the end of a sentence that was not meant to have an audience.",
      "You hear the pause before the footstep, which is the part people forget to hide.",
      "Someone says a name, low. It is close to yours. It may even be yours.",
    ],
    fail: [
      "You listen hard and hear your own heart, and a half beat later the brand, keeping bad time.",
      "Wind. You give it every chance to be something else.",
      "Somebody is talking, but the wall has taken all the consonants.",
      "You hear exactly what you were afraid of hearing, then realise it is your own boot.",
    ],
  },
  sneak: {
    success: [
      "You put your weight where the floor is least likely to mention it. Nobody turns.",
      "You move when the noise moves and stop when it stops. To anyone watching, you are a slightly thicker piece of shadow.",
      "You pass close enough to read the stitching on a collar. Its owner scratches his neck and thinks about supper.",
      "It works. You are almost disappointed that nobody was there to admire it.",
    ],
    fail: [
      "The floorboard has been waiting all year for this. It gives you up in one long syllable.",
      "You are very quiet right up to the bucket.",
      "A head turns. You study the wall like a person with a professional interest in walls.",
      "Someone clears their throat behind you, with the patience of a person who has been standing there a while.",
    ],
  },
  persuade: {
    success: [
      "You say the plain thing plainly. {who} looks for the trick in it, takes some time over that, and does not find one.",
      "{who} breathes out through the nose, which in this part of the world is a yes.",
      "It lands. You can see the exact word that did it, and it was the smallest one.",
      "You leave the argument unfinished and let the silence make the last point. It makes it well.",
      "{who} says, \"You could have led with that.\" You could have. You note it for next time.",
    ],
    fail: [
      "{who} hears you out, all the way to the end, and says no with real courtesy.",
      "You make a good case. It is a good case for something slightly different from what you wanted.",
      "The words are right and the moment is wrong. You can feel it closing while you are still talking.",
      "{who} nods slowly, in the manner of someone waiting for you to be finished.",
    ],
  },
  lie: {
    success: [
      "You say it lightly and look away first, as people do when a thing is true. It goes down without a ripple. Something in you keeps the receipt.",
      "{who} believes you. It is a worse feeling than you had budgeted for.",
      "The lie holds. You built it with one true beam in the middle, and nobody leans on the rest.",
      "It works, smoothly. You were told you were bad at this, and for a moment you miss being bad at it.",
    ],
    fail: [
      "You have a tell. You learn this from {who}, who is looking directly at it.",
      "Halfway through, the lie asks you a follow-up question and you do not have an answer.",
      "\"Try it again,\" says {who}, \"but this time, blink.\"",
      "You are an honest person having a go, and it shows in the first three words.",
    ],
  },
  threaten: {
    success: [
      "You lower your voice in place of raising it. The room rearranges itself around you by about a foot.",
      "{who} takes the point, and takes a step back with it. You did not enjoy that as little as you would have liked.",
      "You describe what happens next, calmly, as if reading it off a card. Nobody asks to see the card.",
      "It works. Fear is quick like that. It also remembers faces.",
    ],
    fail: [
      "You loom. It is a respectable loom, but {who} has been loomed at by experts.",
      "The threat comes out grammatically perfect and entirely unconvincing.",
      "{who} waits for the rest of it. There is no rest of it.",
      "Your voice goes up at the end, which turns the whole thing into a question.",
    ],
  },
  steal: {
    success: [
      "It moves from there to your pocket with no opinion about the change. Nobody notices. You notice.",
      "You are looking at the ceiling when your hand does it. The ceiling will make a good witness.",
      "A light touch and a small cough, and you are a few coins better off and slightly less sure of yourself.",
    ],
    fail: [
      "A hand closes over yours, not roughly. \"No,\" says its owner, as if to a cat on a table.",
      "You knock it to the floor. You pick it up, hand it back, and everyone agrees to call it helpfulness.",
      "Your fingers are clever, and your sleeve is not.",
      "{who} watches you put it back. Neither of you mentions it, at some length.",
    ],
  },
  climb: {
    success: [
      "You find the first hold, and after that it is mostly a matter of not discussing it with your knees.",
      "Up. The view is better and the landing is smaller than it looked from below.",
      "You get there with one good heave and a noise you will not be repeating in company.",
      "Your body turns out to know how to do this. You thank whoever it learned from.",
    ],
    fail: [
      "You get most of the way. Gravity, which was only resting, does the remainder.",
      "The handhold comes away and you both consider it for a moment on the way down.",
      "You land on your dignity, which has seen better weeks.",
      "It is a fine plan, except for the wall.",
    ],
  },
  break: {
    success: [
      "It goes with a crack like a dropped plate. Somewhere nearby, somebody decides it is none of their business.",
      "You put your shoulder into it and the problem becomes two smaller problems.",
      "The hinge gives before the wood does. Bram would have something to say about that hinge.",
      "It breaks. You stand among the pieces and feel, briefly, like a very simple person.",
    ],
    fail: [
      "It does not break. You nearly do. The two of you part on respectful terms.",
      "You hit it. It rings a clear and rather beautiful note, and stays exactly where it was.",
      "Whoever built this had met people like you.",
      "Your shoulder files a complaint, and the door is unmoved in every sense.",
    ],
  },
  heal: {
    success: [
      "Clean water, a steady hand, a strip of somebody's old shirt. It will hold, and it hurts less for being looked at.",
      "You tie it off neatly. You know the names of all these muscles, and it is a comfort to be formally introduced.",
      "You do the dull, careful work of it. The bleeding loses interest first.",
    ],
    fail: [
      "You know eleven ways to dress a wound and combine three of them. The result is mostly bandage.",
      "It is a little better, or you are a little more used to it.",
      "You are gentle and thorough, and it goes on hurting anyway. A bed would do more than you can.",
    ],
  },
  pray: {
    success: [
      "You do not know who you are addressing, so you keep it polite. Something in the quiet seems to turn its head.",
      "You say the words. You know all of them and mean about half, and it appears that half is enough.",
      "For the length of a breath the brand stops its counting. You had not noticed how loud it was.",
    ],
    fail: [
      "You kneel. The floor is cold, and it is the only thing that answers.",
      "You get as far as \"dear\" and find that you are not sure how it goes on.",
      "Silence. Oren says that silence is also an answer. Oren says it like a man who has checked.",
    ],
  },
  sing: {
    success: [
      "You sing the one about the ferryman. By the second verse somebody is humming underneath it, and does not know they are.",
      "Your voice is better than you remembered, not that you remembered. A window opens somewhere to let it in.",
      "It is a lullaby. You have no idea who taught it to you. {who} looks at the floor until it is over.",
    ],
    fail: [
      "You reach for the high note and it moves to another town.",
      "You know the words to every song in the Vale. The tunes appear to have been kept separately.",
      "A dog joins in. The general feeling is that the dog has the better ear.",
    ],
  },
  perform: {
    success: [
      "It works, which surprises everyone, you included. There is one clap, then several.",
      "Your body knows how to do this and has been waiting for you to ask. You land it. Somebody whistles.",
      "You finish with a flourish you did not plan. For a breath the whole place is on your side.",
      "It goes so well that a stranger asks where you trained. You would like to know that too.",
    ],
    fail: [
      "The first half is magnificent. The second half is mostly furniture.",
      "You commit, the floor does not, and you end up looking at the ceiling. It is a decent ceiling.",
      "It nearly works. People are kind about it, which is worse.",
      "Something in your knee has an objection and raises it at the top of the arc.",
    ],
  },
  joke: {
    success: [
      "{who} does not laugh. {who} does turn away rather quickly, with shoulders that are not quite steady.",
      "It is a terrible joke. It gets a real laugh, the short surprised kind that people do not have time to hide.",
      "The room loosens by one notch. You would do it again for that notch.",
    ],
    fail: [
      "You explain it. You can hear yourself explaining it, and you keep going.",
      "The joke arrives, looks around, and leaves by the same door.",
      "{who} considers this for some time and says, \"I see.\"",
      "It was funnier in one of the other nine hundred languages.",
    ],
  },
  comfort: {
    success: [
      "You stay where you are and say very little. After a while {who} leans on the silence, and it holds.",
      "\"Thank you,\" says {who}, to a spot on the wall just past your ear. It counts.",
      "You get it right, mostly by not trying to fix it.",
    ],
    fail: [
      "You offer the kind of comfort that looks good written down. {who} pats your arm, comforting you.",
      "You say it was not their fault. The look you get says that nobody had suggested it was.",
      "It is well meant. That is the nicest thing either of you could say about it.",
    ],
  },
  read: {
    success: [
      "The hand is cramped and the spelling is local, but you have it by the third line. Someone was afraid of being read, and wrote it down anyway.",
      "You read it once for the words and again for what they step around.",
      "There is a gap in the middle, scraped clean with a knife. You can still feel the letters with your thumb.",
    ],
    fail: [
      "You know every word of it and cannot make them add up to a sentence.",
      "The damp got here first. It has left you an \"and\", two \"therefores\" and a drawing of a hen.",
      "You read it twice. It is about fence posts. It may be a very good code for something, and it may be about fence posts.",
    ],
  },
  cast: {
    success: [
      "You reach for {ability} and it comes to your hand like a tool you have used all your life. The air smells of struck flint for a while afterwards.",
      "{ability} does what it says it does. People nearby find reasons to be a little further away.",
      "The power goes out of you in one clean line. The brand warms, interested.",
    ],
    fail: [
      "{ability} starts well. Then it looks at you, metaphorically, and goes back inside.",
      "You get the words right and the breath wrong. There is a pop, some smoke, and a silence with an eyebrow in it.",
      "The magic goes somewhere. You will probably find out where at an inconvenient time.",
    ],
    none: [
      "You raise a hand and feel for the edge of the power. It is there, folded and patient, and has no particular use for this moment.",
      "Sparks run along your knuckles and go out. A small show, for a small audience.",
    ],
  },
  pet: {
    success: [
      "It leans its whole weight on your hand and closes its eyes. This is the best conversation you have had since you woke up.",
      "You are inspected, sniffed, and provisionally approved.",
    ],
    fail: [
      "It lets you come within an inch and then remembers an appointment.",
      "You get a look of ancient and specific contempt. You suspect it is a compliment, by local standards.",
    ],
  },
  help: { none: [
    "You put your hands to it. It is heavy, dull work, and for a quarter of an hour you know exactly what you are for.",
    "\"Other end,\" says {who}, and you take the other end. That is the whole conversation, and it goes well.",
    "You make yourself useful. Nobody writes it down, although you would not swear to that in Ashveil.",
    "It takes longer with your help than it would have without. {who} does not mention it, and you notice {who} not mentioning it.",
  ] },
  give: { none: [
    "You hold it out. There is a pause in which everybody works out what it is going to cost, and the answer is nothing, and that takes a while to sink in.",
    "{who} looks at your open hand and then at you. \"Hang on to it,\" says {who}. \"Ask me again when I need it.\"",
    "It is a good thought. For now it stays a thought, but it has been seen.",
  ] },
  eat: { none: [
    "It is hot and brown and it was made by someone who meant well. You finish it.",
    "You eat. Your body is delighted, and rather hurt that you waited so long.",
    "The bread could be used in the defence of the town. You eat it out of respect.",
    "You drink something that tastes of apples and bad decisions. The apples are in the minority.",
  ] },
  talk: { none: [
    "{who} gives you about half an answer and watches to see what you do with it.",
    "You talk for a while about the weather, which here is a way of talking about everything else.",
    "{who} says what people say, and then, on the way out of the sentence, something true.",
    "You ask. {who} thinks about it longer than the question deserved, and says, \"Later.\" It sounds like a promise, so you treat it as one.",
    "You say it aloud to nobody in particular. Nobody in particular takes it well.",
    "Your voice sounds different in here. Older, or possibly just hungrier.",
  ] },
  absent: { none: [
    "{absent} is not here. You say it to the empty air anyway, and the empty air is a good listener.",
    "You turn to {absent} and find a coat hook. It bears a slight resemblance.",
    "You will have to find {absent} first. For now you rehearse it under your breath, and win.",
  ] },
  flirt: { none: [
    "You think better of it, and nobody ever knows there was anything to think better of.",
    "Not here, not now, and on reflection not you. You find something interesting to look at on the wall.",
    "You have nine hundred words for patience and use one of them. The moment goes by with its hat on.",
    "You let that thought walk past without asking its name.",
  ] },
  attack: { none: [
    "Your fist closes. You look for somebody who has earned it, and find only people having an ordinary day.",
    "You swing at the air. The air has it coming, but it does not go down.",
    "You reach for your weapon and a hush spreads out from you like spilled milk. You let go of it, and slowly the talk starts up again.",
    "{who} looks at your hand, and then at you, and says quite gently, \"No, I don't think so.\" You find that you agree.",
  ] },
  defend: { none: [
    "You set your feet and raise your guard. Nothing happens to you, very convincingly.",
    "You brace for it. It must have been told, because it does not come.",
  ] },
  flee: {
    success: [
      "You run, and nothing about it is dignified, and it works. Behind you the noise gets smaller.",
      "You pick the gap before it closes and go through it sideways. By the time you look back there is distance, which is all you wanted.",
      "You leave. It is the best idea anybody has had in the last minute.",
    ],
    fail: [
      "You turn to go and find that they thought of it first.",
      "Three steps. Then there is somebody in the fourth one.",
      "The way out closes while you are still admiring it.",
    ],
    none: [
      "You run. After forty paces you notice you are the only one doing it, and slow to a brisk walk.",
      "You look for the quickest way out and find it, and knowing where it is turns out to be nearly as good as using it.",
    ],
  },
  travel: { none: [
    "You go. The road does what roads do, and {place} comes up to meet you.",
    "You set off for {place} at the pace of someone who has decided.",
    "Your boots know the way before you do. {place}.",
  ] },
  go: { none: [
    "You walk a little way in that direction. It turns into the sort of path that sheep make, and sheep have no plans.",
    "You take a few steps, and the ground offers no objection. Whatever you are looking for is not down this way today.",
    "You wander, and arrive with some ceremony at the place you started. It looks different from this side.",
    "You get as far as the edge of things and stop. There is still something here you have not finished, and your feet know it before you do.",
  ] },
  rest: { none: [
    "You sit down with your back to something solid and let your eyes close. When they open, the light has moved and most of you is glad of it.",
    "You sleep, and dream of a room full of people making promises. You wake before anyone can break one.",
    "You rest. The brand does not, but it keeps its voice down.",
  ] },
  brand: { none: [
    "You lay a hand over the brand. It is warm, and it beats just after your heart does, like a word being repeated by someone learning the language.",
    "You look down at it. The obsidian shows you a small dark copy of your own face, looking down.",
    "It aches when you think about it, so you try thinking about bread. The brand waits. It is good at that.",
  ] },
  remember: { none: [
    "You reach back and find the crossroads, the mud, a voice saying \"this one's breathing\". Before that there is a door, and it is shut.",
    "You know the boiling point of silver. You know the third verse. You do not know who was singing it.",
    "Almost. Something with lamplight in it, and a question. Then it is gone, like a word on the tip of somebody else's tongue.",
  ] },
  item: {
    success: [
      "You use the {item}. It does its work without any fuss, which is more than you can say for the taste.",
      "Down goes the {item}. A moment later the world has slightly better edges.",
    ],
    none: [
      "You use the {item}, and keep the empty bottle out of a vague sense of thrift.",
      "The {item} is gone, and you are glad you had it.",
    ],
  },
  fight: {
    success: [
      "You see the opening and you are through it before you have finished seeing it.",
      "It connects. You feel it all the way up to the shoulder.",
      "{foe} gives ground, and looks surprised to be giving it.",
      "Good, plain work. Nobody will write a song about it, but {foe} will remember the tune.",
    ],
    fail: [
      "You cut a very handsome piece out of the air.",
      "{foe} is where you aimed, right up until you get there.",
      "Close. {foe} loses a little composure and nothing else.",
      "Your footing goes, and the blow goes with it.",
    ],
    win: [
      "It goes down and stays there. The quiet afterwards has a ringing in it.",
      "That was the last of it. You stand over what is left and wait for your hands to be yours again.",
    ],
    none: [
      "You circle. {foe} circles. For a second it could almost be a dance.",
    ],
  },
  companion: { none: [
    "You do not have to say much. {who} was already moving.",
    "You call it, and {who} answers with action, which saves time.",
  ] },
  blocked: { none: [
    "You start to, and think better of it. The moment is asking for something else.",
    "You weigh it up, and the scales come down on the side of later.",
    "Your hands stop before you tell them to. They are right, on reflection. First things first.",
  ] },
  other: { none: [
    "You try it. The world looks for a rule against it, finds none, and carries on with one eyebrow slightly raised.",
    "It goes about as well as anybody could have guessed, had anybody been asked to guess it.",
    "You do exactly that. A passing crow revises its opinion of you and declines to say in which direction.",
    "For a moment it seems like the best idea anyone has had all day. The moment passes, and leaves you standing there with it.",
    "{who} watches you do it. \"Huh,\" says {who}, and files it away somewhere.",
    "You commit to it fully, which is the only way to do a thing like that.",
    "Nothing in the Vale changes because of it, as far as you can tell. You feel a little better all the same.",
    "It is a strange thing to do and you do it well.",
  ] },
};

// What the place adds, now and then.
const MOOD_LINES = {
  calm: [
    "Somewhere a kettle starts to complain.",
    "The afternoon goes on being an afternoon.",
    "A cat crosses the open ground as if it had paid for it.",
    "Two people nearby resume an argument about turnips, exactly where they left it.",
    "Someone laughs at something that has nothing to do with you, and the air is lighter for it.",
    "A door opens, thinks better of it, and closes.",
  ],
  tense: [
    "Nobody here has sat down for some time.",
    "The talk around you has gone careful at the edges.",
    "Someone shuts a door that had been open all day.",
    "Three people are very busy not looking at the same thing.",
    "You notice where your hands are. So does everybody else.",
  ],
  eerie: [
    "Your shadow arrives a moment after you do.",
    "The quiet has a shape to it, and you are standing in the middle.",
    "Behind you, something puts itself back where it was.",
    "You count your own footsteps and come out one short.",
    "The air tastes of old paper and pennies, and then of nothing at all.",
  ],
  battle: [
    "Your ears are full of your own blood.",
    "There is no time to be frightened, so you put it aside for later.",
  ],
  sorrow: [
    "Somebody has left a second cup out.",
    "Nobody says the name. You can hear them not saying it.",
    "The rain keeps to itself.",
  ],
  wonder: [
    "The light here is older than the walls.",
    "You catch yourself smiling at nothing, and let it stand.",
    "For once the brand is quiet, as if it were looking too.",
  ],
  triumph: [
    "Someone has started ringing a bell, badly and with great enthusiasm.",
    "You let yourself have this one.",
  ],
};

// The people of the Vale, when you simply talk to them.
const PEOPLE_LINES = {
  mira: [
    "\"You can stand there or you can dry a glass,\" says Mira. You dry a glass. She talks more to a person holding a cloth.",
    "Mira writes something in the ledger, looks at you, and writes a little more.",
    "\"I don't do advice,\" Mira says, and then does about four minutes of it.",
  ],
  oren: [
    "Oren lowers himself onto the bench, bad knee last. \"Go on,\" he says. \"I'm better at listening than the other fellow has been lately.\"",
    "\"I used to have an answer for that,\" says Oren. \"I've kept the question, though. It's in good condition.\"",
    "Oren laughs, which seems to surprise him, and he looks around as if somebody else might have done it.",
  ],
  sable: [
    "\"You lead with the true thing,\" says Sable. \"People will use that. I'm only mentioning it because I would.\"",
    "Sable answers the question you should have asked, and lets you catch up.",
    "\"Ask me in a room with two doors,\" says Sable, and nods at the one behind you.",
  ],
  tamsin: [
    "Tamsin has a list. You are on it, under a drawing of a duck. \"It's not in order,\" she says kindly.",
    "\"Do you know how to whistle with grass?\" asks Tamsin. You know the physics of it. She shows you the rest.",
    "\"You're doing the face again,\" says Tamsin. You had not known there was a face.",
  ],
  garrick: [
    "Garrick rubs his eyes with finger and thumb. \"Is this a conversation,\" he says, \"or an incident?\"",
    "\"I've nothing against you,\" says Garrick. \"That's what makes it tiresome.\"",
    "Garrick tells you the time, the state of the north road, and nothing else. For him it is practically a confession.",
  ],
  isolde: [
    "Isolde keeps working while you talk. She has heard every word, and answers the third one.",
    "\"Say it so the back of the floor can hear,\" says Isolde, \"or don't say it.\"",
    "\"You're polite,\" says Isolde. \"I'd be careful with that. It's how they get you to hold the ladder.\"",
  ],
  wren: [
    "Abbess Wren tilts her head, and a little lake water runs out of her sleeve. \"I beg your pardon,\" she says. \"It does that. Go on.\"",
    "\"We have time,\" says Wren. She means it as a kindness, and it takes you a moment to feel the cold in it.",
    "Wren asks whether it is still raining up there. You tell her. She writes nothing down, but you can see her keeping it.",
  ],
  archivist: [
    "The Archivist's face shows you your own, waiting. \"And what would you do with the answer?\" it asks.",
    "\"That is the ninth time you have asked me that,\" says the Archivist. \"It is the first time you have asked it standing up.\"",
    "The Archivist writes down your question. Then, after a pause, it writes down the pause.",
  ],
  pip: [
    "\"You used to be better at this,\" says Pip fondly, chewing something of yours.",
    "Pip answers in some detail, all of it about cheese. One word near the middle was not about cheese.",
    "\"I'd tell you,\" says Pip, \"but you made me promise.\" The ears go flat. \"You were very funny about it.\"",
  ],
  vaelor: [
    "\"Is this a good time?\" asks the voice in the brand. It waits for your answer. It always waits.",
    "\"You ask as if I might lie to you,\" says Vaelor. \"I have never once needed to.\"",
    "\"I remember the first thing you ever said to me,\" says Vaelor. \"I have had some time to think of a reply.\"",
  ],
};

// How many different lines there are, for the curious and for the tests.
export const LINE_COUNT = [LINES, { MOOD_LINES }, { PEOPLE_LINES }]
  .flatMap((group) => Object.values(group)).flatMap((set) => Object.values(set)).flat().length;
export const ALL_LINES = { LINES, MOOD_LINES, PEOPLE_LINES };
