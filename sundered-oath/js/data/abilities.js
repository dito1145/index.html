// Every ability in the game, by id. Pure data: the helpers below only expand a short notation into the
// full shape from CONTRACT.md, so each exported entry carries every contract field.
//
// Notation
//   a    "main" (default) | "quick"                 n   "2/short" | "1/long"        t   "enemy" | "all" | "self"
//   hit  stat for an attack roll                    save "dex:int" = foe saves with dex, DC from hero's int
//   dmg  "1d8+ fire" (+ adds the roll stat)         up  "5:2d8 9:3d8" replaces the dice from that level
//   heal "2d8" | "2d8+wis"                          foe / me  "cond turns [value], ..." applied to target / self
//   combo "marked 1d8 spend 5:2d8 9:3d8": extra dice if the target already has the condition; "spend" removes it
//
// How the numbers in `passive` are meant
//   ac attack damage saves initiative hpPerLevel healBonus: flat additions. extraAttack: extra hits with Strike.
//   critRange: lowest natural d20 that crits. sneak: extra dice when the attack has advantage.
//   regen, thorns: flat HP per hero turn, flat damage back per hit taken. lifesteal: fraction of damage dealt.
//   Several passives of the same sort add up, except critRange, where the lowest wins. relentless: once per fight.
//
// Two things worth knowing before editing
//   Boons tick as the bearer's turn starts, banes as it ends. So a bane the hero puts on himself needs one turn more
//   than the text promises, or it is gone before anyone can use it.
//   At-will abilities can always boost a tagged check, so each carries exactly one tag: the class's signature.

const words = (s) => (s ? s.split(" ") : []);

function conds(list, to) {
  if (!list) return [];
  return list.split(", ").map((entry) => {
    const [cond, turns, value] = entry.split(" ");
    const out = { to, cond, turns: Number(turns) };
    if (value !== undefined) out.value = Number(value);
    return out;
  });
}

function rollOf(o) {
  if (o.hit) return { type: "attack", stat: o.hit };
  if (!o.save) return null;
  const [save, stat] = o.save.split(":");
  return { type: "save", save, stat };
}

function damageOf(text) {
  if (!text) return null;
  const [dice, type] = text.split(" ");
  const stat = dice.endsWith("+");
  return { dice: stat ? dice.slice(0, -1) : dice, stat, type };
}

function healOf(text) {
  if (!text) return null;
  const stat = text.endsWith("+wis");
  return { dice: stat ? text.slice(0, -4) : text, stat: stat ? "wis" : null };
}

function comboOf(text) {
  if (!text) return null;
  const [cond, dice, ...rest] = text.split(" ");
  return { cond, dice, consume: rest.includes("spend"), scale: scaleOf(rest.filter((x) => x.includes(":")).join(" ")) };
}

function usesOf(text) {
  if (!text) return null;
  const [n, per] = text.split("/");
  return { n: Number(n), per };
}

const scaleOf = (text) => words(text).map((step) => {
  const [level, dice] = step.split(":");
  return { level: Number(level), dice };
});

export const ABILITIES = {};

function add(kind, id, name, text, o) {
  const onSelf = kind === "heal" || kind === "guard" || kind === "buff" || kind === "passive";
  ABILITIES[id] = {
    id, name, text, kind,
    action: kind === "passive" ? "none" : o.a || "main",
    uses: usesOf(o.n),
    target: o.t || (onSelf ? "self" : "enemy"),
    roll: rollOf(o),
    damage: damageOf(o.dmg),
    combo: comboOf(o.combo),
    hits: o.x || 1,
    half: Boolean(o.half),
    scale: scaleOf(o.up),
    heal: healOf(o.heal),
    apply: [...conds(o.foe, "target"), ...conds(o.me, "self")],
    tags: words(o.tags),
    passive: o.p || null,
  };
}

const attack = (id, name, text, o) => add("attack", id, name, text, o);
const spell = (id, name, text, o) => add("spell", id, name, text, o);
const heal = (id, name, text, o) => add("heal", id, name, text, o);
const guard = (id, name, text, o) => add("guard", id, name, text, o);
const buff = (id, name, text, o) => add("buff", id, name, text, o);
const debuff = (id, name, text, o) => add("debuff", id, name, text, o);
const passive = (id, name, text, p, tags) => add("passive", id, name, text, { p, tags });

const D8 = "5:2d8 9:3d8"; // at-will progression

// ---------------------------------------------------------------- shared: passives several classes can learn

passive("extra_attack", "And Another Thing", "Strike hits twice per main action. The second one is for emphasis.", { extraAttack: 1 }, "strength speed");
passive("keen_edge", "Keen Edge", "Attacks crit on 19 or 20, and +1 damage. You have opinions about whetstones.", { critRange: 19, damage: 1 }, "craft");
passive("weapon_drill", "Ten Thousand Repetitions", "+1 to hit and +1 damage. Your hands remember what you forgot.", { attack: 1, damage: 1 }, "strength");
passive("spell_focus", "Say It Like You Mean It", "+1 to hit and +2 damage. Mumbled magic is mediocre magic.", { attack: 1, damage: 2 }, "lore");
passive("thick_hide", "Tough as Boot Leather", "+2 max HP per level, counting the ones behind you.", { hpPerLevel: 2 }, "strength");
passive("quick_to_arms", "First Through the Door", "+4 initiative, and advantage on your first turn of every fight.", { initiative: 4, firstTurn: "advantage" }, "speed");
passive("nimble_feet", "Elsewhere, Mostly", "+1 AC and +2 initiative. The best armor is a different spot.", { ac: 1, initiative: 2 }, "speed");
passive("second_skin", "Second Skin", "+1 AC, and 2 damage back to whoever hits you. The buckles bite.", { ac: 1, thorns: 2 }, "craft");
passive("iron_will", "Stubborn as Weather", "+2 to all saves. Nobody moves your mind without asking first.", { saves: 2 }, "mind");
passive("not_today", "Not Today", "Once per fight, a blow that should drop you leaves you at 1 HP.", { relentless: true }, "heal");
passive("lucky_break", "Lucky Break", "Natural 1s get rerolled. You trip upward.", { lucky: true }, "charm");
passive("second_lung", "Second Lung", "Regain 3 HP at the start of each of your turns in a fight.", { regen: 3 }, "heal nature");
passive("healing_hands", "Warm Hands", "Every heal you cast restores 4 more. People say it feels like soup.", { healBonus: 4 }, "heal");
passive("borrowed_blood", "Borrowed Blood", "Heal for a quarter of the damage you deal. You do not intend to give it back.", { lifesteal: 0.25 }, "shadow");
passive("weatherproof", "Weatherproof", "Resist fire, cold and bolt damage. Umbrellas bore you.", { resist: ["fire", "cold", "bolt"] }, "nature");
passive("shadowproof", "Lamp in the Skull", "Resist shadow and mind damage. Somebody left a light on in there.", { resist: ["shadow", "mind"] }, "light mind");
passive("well_read", "Well Read", "Advantage on arcana, history and investigation. You have read the footnotes.", { skillAdv: ["arcana", "history", "investigation"] }, "lore");
passive("read_the_trail", "Read the Trail", "Advantage on survival and perception, and +1 to hit. Mud is gossip.", { skillAdv: ["survival", "perception"], attack: 1 }, "nature");

// ---------------------------------------------------------------- shared: active

heal("mending_word", "Mending Word", "Quick heal. One kind syllable, correctly pronounced.", { a: "quick", n: "2/short", heal: "1d8+wis", up: "5:2d8 9:4d8", tags: "heal holy" });
guard("arcane_shell", "Glass Bell", "Quick. A humming dome absorbs 10 damage. Tap it, it sings.", { a: "quick", n: "2/short", me: "shielded 2 10", tags: "force" });
guard("blink", "Be Over There", "Quick. Vanish and reappear hidden: your next attack has advantage.", { a: "quick", n: "3/short", me: "hidden 2", tags: "illusion stealth speed" });
guard("three_of_me", "Three of Me", "Quick. Two false yous step out: hidden, and the crowd absorbs 12 damage.", { a: "quick", n: "1/short", me: "hidden 2, shielded 2 12", tags: "illusion" });
guard("barkskin", "Barkskin", "Quick. Resist all damage for 2 turns. You will be picking off moss for days.", { a: "quick", n: "1/short", me: "warded 2", tags: "nature" });
spell("entangling_roots", "Entangling Roots", "All foes: pierce damage, and slowed for 2 turns if they fail to save.", { n: "1/short", t: "all", save: "str:wis", dmg: "2d6 pierce", half: true, up: "5:4d6 9:6d6", foe: "slowed 2", tags: "nature" });
debuff("dread_whisper", "Dread Whisper", "Quick. Tell a foe their own secret. Failed save: frightened for 3 turns, marked for 2.", { a: "quick", n: "2/short", save: "wis:cha", foe: "frightened 3, marked 2", tags: "fear mind" });
debuff("slumber", "Slumber", "Quick. A foe that fails its save sleeps: it loses a turn and is marked for 2.", { a: "quick", n: "2/short", save: "wis:cha", foe: "stunned 1, marked 2", tags: "mind charm" });
buff("borrowed_minute", "Borrowed Minute", "Quick. Hasted for 3 turns: an extra main action each. Time will want it back.", { a: "quick", n: "1/long", me: "hasted 3", tags: "speed lore" });
guard("holy_ward", "Hand Over the Candle", "Quick. Something kind stands close. Resist all damage for 2 turns.", { a: "quick", n: "1/short", me: "warded 2", tags: "holy light" });

// ---------------------------------------------------------------- fighter: trip them, then carve while they are low

attack("measured_cut", "Measured Cut", "A clean, honest slash. Nothing fancy, nothing wasted.", { hit: "str", dmg: "1d8+ slash", up: D8, tags: "strength" });
debuff("hook_the_knee", "Hook the Knee", "Quick. A foe that fails its save is slowed for 2 turns: 2 less AC.", { a: "quick", save: "dex:str", foe: "slowed 2", tags: "strength" });
heal("second_breath", "Second Breath", "Quick heal. Spit, swear, stand up straight.", { a: "quick", n: "2/short", heal: "2d8", up: "5:4d8 9:6d8", tags: "heal" });
buff("once_more", "Once More, Harder", "Quick. Gain another main action right now.", { a: "quick", n: "1/short", me: "hasted 1", tags: "strength speed" });
attack("twin_cut", "There and Back", "Two slashes at one foe. Each hits harder if it is slowed.", { n: "2/short", hit: "str", x: 2, dmg: "1d6+ slash", combo: "slowed 1d4 5:1d8 9:1d10", up: "5:1d10 9:2d8", tags: "strength speed" });
guard("brace", "Brace", "Quick. Set your feet and absorb 8 damage.", { a: "quick", n: "2/short", me: "shielded 2 8", tags: "strength" });
debuff("parade_voice", "Parade Ground Voice", "Quick. Loudly list everyone's mistakes. All foes marked for 2 turns.", { a: "quick", n: "1/short", t: "all", foe: "marked 2", tags: "fear truth" });
attack("reaping_arc", "Reaping Arc", "At will, one wide swing at every foe. Mind the furniture.", { t: "all", hit: "str", dmg: "1d8+ slash", up: "9:2d6", tags: "strength" });
attack("armor_breaker", "Armor Breaker", "Pommel, elbow, pommel. Heavy blunt damage, and weakened for 2 turns.", { n: "1/short", hit: "str", dmg: "4d8+ blunt", up: "9:6d8", foe: "weakened 2", tags: "strength craft" });
guard("hold_the_line", "Hold the Line", "Quick. Resist all damage for 2 turns. The line is you.", { a: "quick", n: "1/short", me: "warded 2", tags: "strength" });
passive("blade_answer", "The Blade Answers", "Anyone who hits you takes 5 damage. It is only polite.", { thorns: 5 }, "speed");
attack("no_quarter", "No Quarter", "Three hard slashes, one foe, no pause for conversation.", { n: "2/short", hit: "str", x: 3, dmg: "1d10+ slash", tags: "strength speed" });
passive("master_of_arms", "Master of Arms", "Crit on 18 to 20, and +2 damage. People stop sparring with you.", { critRange: 18, damage: 2 }, "strength craft");
attack("hundredth_form", "The Hundredth Form", "Six cuts in one breath. The first ninety nine forms were stretching.", { n: "1/long", hit: "str", x: 6, dmg: "2d8+ slash", tags: "strength speed" });
passive("unbroken_line", "Last One Standing", "+2 AC, 5 HP back each turn, and Strike hits one more time. Go on, try.", { ac: 2, regen: 5, extraAttack: 1 }, "strength");

// ---------------------------------------------------------------- barbarian: enormous risk, enormous numbers

attack("wild_swing", "Wild Swing", "Huge slash that leaves you wide open: marked until your next turn ends.", { hit: "str", dmg: "2d6+ slash", up: "5:3d6+2 9:4d6+2", me: "marked 2", tags: "strength" });
buff("red_weather", "Red Weather", "Quick. The storm comes in: resist all damage and blessed for 3 turns.", { a: "quick", n: "1/short", me: "warded 3, blessed 3", tags: "strength fear" });
attack("headbutt", "Diplomatic Headbutt", "Quick. Blunt damage, and the foe is weakened for a turn.", { a: "quick", n: "2/short", hit: "str", dmg: "1d6+ blunt", up: "5:2d6 9:3d6", foe: "weakened 1", tags: "strength" });
debuff("war_howl", "Wolf in the Throat", "Quick. Howl. Every foe that fails its save is frightened for 2 turns.", { a: "quick", n: "1/short", t: "all", save: "wis:str", foe: "frightened 2", tags: "fear beast" });
heal("blood_for_breath", "Walk It Off", "Quick, big heal, but you wince: marked until your next turn ends.", { a: "quick", n: "1/short", heal: "3d8", up: "5:5d8 9:7d8", me: "marked 2", tags: "heal strength" });
attack("ground_slam", "Argue With the Floor", "Blunt damage to all foes, half on a save. Failures are slowed.", { n: "2/short", t: "all", save: "dex:str", dmg: "2d6 blunt", half: true, up: "5:3d6 9:5d6", foe: "slowed 1", tags: "strength" });
attack("throw_somebody", "Throw Somebody", "Pick up a foe and stop holding them. Stuns on a failed save. More damage if weakened.", { n: "1/short", save: "str:str", dmg: "2d8+ blunt", combo: "weakened 1d8 5:2d8 9:3d8", half: true, up: "5:3d8 9:5d8", foe: "stunned 1", tags: "strength" });
passive("loud_and_large", "Loud and Large", "Advantage on intimidation and athletics, and +2 damage.", { skillAdv: ["intimidation", "athletics"], damage: 2 }, "strength fear");
passive("red_appetite", "Red Appetite", "Heal for a fifth of the damage you deal, and crit on 19 or 20.", { lifesteal: 0.2, critRange: 19 }, "strength");
attack("breach", "Breach", "Hit them like a door you dislike. Slowed for 2 turns.", { n: "1/short", hit: "str", dmg: "4d10+ blunt", up: "9:6d10", foe: "slowed 2", tags: "strength" });
buff("feed_the_fire", "Feed the Fire", "Quick. An extra main action now. You are marked until your next turn ends.", { a: "quick", n: "2/short", me: "hasted 1, marked 2", tags: "strength speed" });
passive("bad_company", "Unpleasant to Punch", "6 damage back to anyone who hits you. Mostly elbows.", { thorns: 6 }, "strength");
attack("avalanche", "Avalanche", "Three falling blows on one foe, each worse than the last.", { n: "1/short", hit: "str", x: 3, dmg: "2d8+ blunt", tags: "strength" });
attack("skull_ringer", "Ring the Bell", "Blunt damage. They fail the save, they lose a turn and hear church.", { n: "2/short", save: "con:str", dmg: "6d6+ blunt", half: true, foe: "stunned 1", tags: "strength music" });
attack("world_splitter", "Worldsplitter", "One swing with your whole life behind it. Enormous. You are marked for 2 turns.", { n: "1/long", hit: "str", dmg: "15d12+ slash", me: "marked 3", tags: "strength" });
passive("endless_fury", "The Storm Moves In", "+3 damage, 4 HP back each turn, and Strike hits one more time.", { damage: 3, regen: 4, extraAttack: 1 }, "strength fear");

// ---------------------------------------------------------------- rogue: hide, strike from advantage, hide again

attack("gutter_strike", "Gutter Strike", "A mean little stab. Much meaner from hiding.", { hit: "dex", dmg: "1d6+ pierce", up: "5:2d6 9:3d6", tags: "stealth" });
passive("knife_in_the_dark", "Knife in the Dark", "Attacks made with advantage deal 1d6 more damage.", { sneak: "1d6" }, "stealth shadow");
buff("slip_away", "Slip Away", "Quick, at will. Hidden: harder to hit, and your next attack has advantage. A fine way to end a turn.", { a: "quick", me: "hidden 2", tags: "stealth" });
attack("cheap_shot", "Cheap Shot", "Pierce damage somewhere rude. Stunned for a turn if they fail their save.", { n: "1/short", save: "con:dex", dmg: "2d8+ pierce", half: true, up: "5:4d8 9:6d8", foe: "stunned 1", tags: "stealth" });
attack("venom_edge", "Venom Edge", "Quick. A scratch that keeps talking: pierce damage and poisoned for 3 turns.", { a: "quick", n: "2/short", hit: "dex", dmg: "1d4 pierce", up: "5:2d4 9:3d4", foe: "poisoned 3", tags: "craft nature" });
guard("pocket_smoke", "Pocket Smoke", "Quick. Hidden, and the confusion absorbs 8 damage. Cough on your way out.", { a: "quick", n: "2/short", me: "hidden 2, shielded 2 8", tags: "stealth illusion" });
attack("twin_fangs", "Twin Fangs", "Two stabs, one apology you do not mean. Each bites deeper if the foe is poisoned.", { n: "2/short", hit: "dex", x: 2, dmg: "1d6+ pierce", combo: "poisoned 1d6 5:1d8 9:2d6", up: "5:2d6 9:3d6", tags: "speed" });
attack("pressure_point", "Pressure Point", "Pierce damage. The foe is weakened and slowed for 2 turns.", { n: "2/short", hit: "dex", dmg: "1d8+ pierce", up: "5:2d8 9:4d8", foe: "weakened 2, slowed 2", tags: "lore" });
passive("deep_knife", "Deeper Knife", "Attacks made with advantage deal another 1d8 damage.", { sneak: "1d8" }, "stealth shadow");
passive("hard_to_pin", "Hard to Pin Down", "+2 AC. Several tailors and one duke have tried.", { ac: 2 }, "speed stealth");
buff("ghost_step", "Between Heartbeats", "Quick. Hidden, and an extra main action this turn.", { a: "quick", n: "1/short", me: "hidden 2, hasted 1", tags: "stealth speed shadow" });
attack("heart_of_the_matter", "Heart of the Matter", "One precise pierce for terrible damage. You did your homework.", { n: "1/short", hit: "dex", dmg: "5d8+ pierce", up: "9:7d8", tags: "stealth lore" });
attack("fan_of_knives", "Fan of Knives", "A knife for everyone. Pierce damage to all foes.", { n: "2/short", t: "all", hit: "dex", dmg: "2d6+ pierce", up: "9:4d6", tags: "speed" });
attack("moon_on_steel", "Moon on Steel", "At will, radiant damage. The moon owes you for a thing with a window.", { hit: "dex", dmg: "2d6+ radiant", up: "9:4d6", tags: "light" });
passive("borrowed_face", "Borrowed Face", "Advantage on deception and stealth, and +1 to saves. Who, me?", { skillAdv: ["deception", "stealth"], saves: 1 }, "illusion charm stealth");
passive("deepest_knife", "The Knife You Never See", "Attacks made with advantage deal another 2d8 damage.", { sneak: "2d8" }, "stealth shadow");
attack("curtain_call", "Curtain Call", "Step out of the dark and end the scene. Massive pierce damage.", { n: "1/long", hit: "dex", dmg: "10d8+ pierce", tags: "stealth shadow music" });
attack("thousand_cuts", "A Thousand Cuts", "Eight blades before the first drop lands. The other 992 are implied.", { n: "1/long", hit: "dex", x: 8, dmg: "2d6+ pierce", tags: "speed stealth" });
passive("nobody_was_here", "Nobody Was Here", "Crit on 18 to 20, +2 AC, and advantage on your first turn of a fight.", { critRange: 18, ac: 2, firstTurn: "advantage" }, "stealth illusion");

// ---------------------------------------------------------------- ranger: name the prey, then arrows from advantage

attack("long_shot", "Long Shot", "One arrow, one foe, a great deal of patience.", { hit: "dex", dmg: "1d8+ pierce", up: D8, tags: "nature" });
debuff("name_the_prey", "Name the Prey", "Quick. Mark a foe for 3 turns: your attacks on it have advantage.", { a: "quick", n: "3/short", foe: "marked 3", tags: "nature truth" });
heal("field_dressing", "Field Dressing", "Quick heal. Yarrow, linen and firm language.", { a: "quick", n: "1/short", heal: "2d6+wis", up: "5:4d6 9:6d6", tags: "heal nature" });
attack("pinning_arrow", "Pinning Arrow", "Nail their coat to something. Pierce damage, slowed for 2 turns.", { n: "2/short", hit: "dex", dmg: "2d6+ pierce", up: "5:4d6 9:6d6", foe: "slowed 2", tags: "nature" });
attack("split_arrow", "Two on the String", "Two arrows loosed at one foe. Each hits harder if it is slowed.", { n: "2/short", hit: "dex", x: 2, dmg: "1d6+ pierce", combo: "slowed 1d4 5:1d8 9:1d10", up: "5:1d10 9:2d8", tags: "speed" });
attack("whistler", "The Whistler", "An arrow that screams. Thunder damage, frightened for 2 turns.", { n: "2/short", hit: "dex", dmg: "1d10+ thunder", up: "5:3d8 9:5d8", foe: "frightened 2", tags: "fear music" });
attack("hail_of_arrows", "Hail of Arrows", "Pierce damage to all foes, half on a save. Local forecast: arrows.", { n: "2/short", t: "all", save: "dex:dex", dmg: "4d6 pierce", half: true, up: "9:6d6", tags: "nature speed" });
attack("frostfletch", "Frostfletch", "Cold damage. The foe is slowed for 2 turns and weakened for one.", { n: "2/short", hit: "dex", dmg: "4d6+ cold", up: "9:6d6", foe: "slowed 2, weakened 1", tags: "cold nature" });
buff("hunters_patience", "Hunter's Patience", "Quick. Go still: hidden, and blessed for 3 turns.", { a: "quick", n: "3/short", me: "hidden 2, blessed 3", tags: "stealth nature" });
attack("starfletch", "Starfletch", "At will, an arrow that remembers being light. Radiant damage.", { hit: "dex", dmg: "2d8+ radiant", up: "9:4d6", tags: "light" });
attack("heartseeker", "Heartseeker", "One perfect arrow for massive pierce damage. Uses up a mark for far more.", { n: "1/long", hit: "dex", dmg: "8d8+ pierce", combo: "marked 4d8 spend", tags: "nature truth" });
attack("storm_of_shafts", "Empty the Quiver", "Two arrows for every foe. Somebody has to pick these up later.", { n: "1/short", t: "all", hit: "dex", x: 2, dmg: "1d8+ pierce", tags: "speed" });
attack("already_loosed", "The Arrow Already Loosed", "You fired it yesterday. It arrives now, for ruinous force, and stuns.", { n: "1/long", hit: "dex", dmg: "18d8+ force", foe: "stunned 1", tags: "lore nature" });
passive("apex", "Top of the Food Chain", "Crit on 18 to 20, +5 damage, and Strike hits one more time.", { critRange: 18, damage: 5, extraAttack: 1 }, "beast nature");

// ---------------------------------------------------------------- monk: quick fists every turn, then the stunning palm

attack("open_palm", "Open Palm", "At will, blunt damage. The other hand is already on its way.", { hit: "dex", dmg: "1d6+ blunt", up: "5:2d6 9:3d6", tags: "speed" });
attack("second_fist", "The Other Hand", "Quick, at will. A short jab after everything you do. Much harder on a stunned foe.", { a: "quick", hit: "dex", dmg: "1d4 blunt", combo: "stunned 1d8 5:2d6 9:3d6", up: "5:1d8 9:2d6", tags: "speed" });
attack("stunning_palm", "Stop There", "Blunt damage and one still moment. Stunned a turn if they fail their save.", { n: "2/short", save: "con:dex", dmg: "1d8+ blunt", half: true, up: "5:2d8 9:4d8", foe: "stunned 1", tags: "force" });
heal("still_the_breath", "Still the Breath", "Quick heal. In for four, out for four, ignore the axe.", { a: "quick", n: "1/short", heal: "2d6+wis", up: "5:4d6 9:6d6", tags: "heal mind" });
guard("water_stance", "Water Stance", "Quick. Blows slide off: absorb 8 damage and stay blessed for 2 turns.", { a: "quick", n: "2/short", me: "shielded 2 8, blessed 2", tags: "nature speed" });
buff("tiger_rush", "Tiger Rush", "Quick. Trade the jab for a whole extra main action.", { a: "quick", n: "2/short", me: "hasted 1", tags: "speed beast" });
attack("sweeping_leg", "Sweep the Room", "Blunt damage to all foes. Failed saves are slowed for 2 turns.", { n: "2/short", t: "all", save: "dex:dex", dmg: "2d6 blunt", half: true, up: "5:3d6 9:5d6", foe: "slowed 2", tags: "speed strength" });
passive("empty_mind", "Empty Bowl", "Resist mind damage, +1 saves, advantage on insight and acrobatics.", { resist: ["mind"], saves: 1, skillAdv: ["insight", "acrobatics"] }, "mind");
attack("hundred_drops", "Rain on Stone", "At will, two light taps in the same place. Ask any canyon.", { hit: "dex", x: 2, dmg: "1d6+ blunt", up: "9:1d10", tags: "speed" });
attack("pressure_lock", "Close the Gate", "Blunt damage. Two fingers, and they are weakened and slowed for 2 turns.", { n: "2/short", hit: "dex", dmg: "3d8+ blunt", up: "9:5d8", foe: "weakened 2, slowed 2", tags: "lore force" });
buff("wind_walk", "Walk on Wind", "Quick. Up the wall and gone: hidden, plus an extra main action.", { a: "quick", n: "1/short", me: "hidden 2, hasted 1", tags: "speed stealth" });
attack("quiet_hand", "The Quiet Hand", "A gentle touch. Massive force damage a moment later. Stunned if they fail their save.", { n: "1/long", save: "con:dex", dmg: "9d8+ force", half: true, foe: "stunned 1", tags: "force lore" });
attack("river_of_fists", "River of Fists", "Five blows in one breath. The river does not count them. You may.", { n: "1/short", hit: "dex", x: 5, dmg: "1d6+ blunt", tags: "speed nature" });
attack("one_perfect_strike", "One Perfect Strike", "A lifetime of practice, spent at once. Colossal force damage.", { n: "1/long", hit: "dex", dmg: "20d8+ force", tags: "force truth" });
passive("the_open_door", "The Open Door", "+2 AC, 4 HP back each turn, and Strike hits one more time.", { ac: 2, regen: 4, extraAttack: 1 }, "mind speed");

// ---------------------------------------------------------------- paladin: every swing is a shield, and keeps a bigger one alive

attack("lantern_blade", "Lantern Blade", "Radiant damage, and the glow absorbs 3 damage until your next turn.", { hit: "str", dmg: "1d6+ radiant", up: "5:2d6 9:3d6", me: "shielded 2 3", tags: "light" });
heal("lay_hands", "Lay Hands", "Quick heal. Warm palms, no lecture.", { a: "quick", n: "1/short", heal: "2d8", up: "5:4d8 9:6d8", tags: "heal holy" });
attack("smite", "Smite", "Heavy radiant damage, and more against a foe you have weakened.", { n: "2/short", hit: "str", dmg: "2d8+ radiant", combo: "weakened 1d8 5:2d8 9:3d8", up: "5:3d8 9:5d8", tags: "holy light" });
debuff("face_me", "Face Me", "Quick. A plain, fair challenge. Weakened for 2 turns on a failed save.", { a: "quick", n: "2/short", save: "wis:cha", foe: "weakened 2", tags: "truth charm" });
spell("blinding_dawn", "Open the Shutters", "Radiant damage to all foes, half on a save. Failures are marked.", { n: "1/short", t: "all", save: "con:cha", dmg: "2d6 radiant", half: true, up: "5:4d6 9:6d6", foe: "marked 2", tags: "light holy" });
passive("steady_heart", "Steady Heart", "+2 saves, and advantage on insight and persuasion. You mean what you say.", { saves: 2, skillAdv: ["insight", "persuasion"] }, "truth charm");
attack("greater_smite", "Verdict", "Radiant damage like a slammed book. Slowed for 2 turns.", { n: "1/short", hit: "str", dmg: "5d8+ radiant", up: "9:7d8", foe: "slowed 2", tags: "holy truth" });
heal("kneeling_prayer", "Kneel a While", "A large heal, and you stay blessed for 3 turns. The enemy can wait.", { n: "1/short", heal: "5d8", up: "9:8d8", me: "blessed 3", tags: "heal holy" });
debuff("truth_burns", "The Truth Burns", "Quick. Say the true thing. A foe burns for 3 turns if it fails its save.", { a: "quick", n: "3/short", save: "wis:cha", foe: "burning 3", tags: "truth fire" });
passive("guardian_light", "Light With Edges", "+1 AC, and 4 damage back to anyone who hits you. Kindness has corners.", { ac: 1, thorns: 4 }, "light holy");
attack("sunfall", "Sunfall", "Bring the hammer of noon down. Radiant to all foes; failures lose a turn.", { n: "1/long", t: "all", save: "con:cha", dmg: "7d6 radiant", half: true, foe: "stunned 1", tags: "light holy strength" });
guard("unshakable", "Unshakable", "Quick. Resist all damage for 3 turns and absorb 20 more.", { a: "quick", n: "1/long", me: "warded 3, shielded 3 20", tags: "holy strength" });
attack("dawn_you_promised", "The Dawn You Promised", "You said you would bring it. Colossal radiant damage and 30 HP of shield.", { n: "1/long", hit: "str", dmg: "15d8+ radiant", me: "shielded 3 30", tags: "holy light truth" });
passive("saint_of_small_things", "Saint of Small Things", "+2 AC, +2 saves, 5 HP back each turn. You also remember birthdays.", { ac: 2, saves: 2, regen: 5 }, "holy heal charm");

// ---------------------------------------------------------------- cleric: bless, judge, mend, repeat

spell("candle_to_the_dark", "Candle to the Dark", "At will, radiant damage, half on a save. It never quite misses.", { save: "dex:wis", dmg: "1d8+ radiant", half: true, up: D8, tags: "light" });
buff("small_blessing", "Small Blessing", "Quick. Add 1d4 to attacks and saves for 4 turns.", { a: "quick", n: "1/short", me: "blessed 4", tags: "holy" });
spell("rebuke_the_dark", "Not in This House", "Radiant damage to all foes, half on a save. Failures are frightened.", { n: "1/short", t: "all", save: "wis:wis", dmg: "2d6 radiant", half: true, up: "5:4d6 9:6d6", foe: "frightened 2", tags: "holy light fear" });
guard("sanctuary", "Sanctuary", "Quick. A quiet circle absorbs 12 damage. Shoes off, please.", { a: "quick", n: "1/short", me: "shielded 2 12", tags: "holy" });
spell("bell_hammer", "Bell Hammer", "Quick. A hammer of light swings on its own. Rings louder on a frightened foe.", { a: "quick", n: "3/short", hit: "wis", dmg: "1d8+ radiant", combo: "frightened 1d8 5:1d10 9:2d8", up: "5:2d6 9:3d6", tags: "holy music" });
heal("deep_mending", "Deep Mending", "A large, unhurried heal. Bones have manners if you give them time.", { n: "2/long", heal: "4d8+wis", up: "5:7d8 9:10d8", tags: "heal holy" });
spell("guiding_star", "Guiding Star", "Radiant damage. The foe glows: marked for 2 turns.", { n: "2/short", hit: "wis", dmg: "2d8+ radiant", up: "5:4d8 9:6d8", foe: "marked 2", tags: "light holy" });
spell("pillar_of_dawn", "Pillar of Dawn", "Radiant damage, half on a save. Failures burn for 2 turns.", { n: "2/short", save: "dex:wis", dmg: "4d8+ radiant", half: true, up: "9:6d8", foe: "burning 2", tags: "light holy fire" });
spell("kneel", "Kneel", "One word. Radiant damage, half on a save. Failures lose a turn, marked for 2.", { n: "2/short", save: "wis:wis", dmg: "3d8+ radiant", half: true, up: "9:5d8", foe: "stunned 1, marked 2", tags: "holy mind" });
heal("circle_of_candles", "Circle of Candles", "Quick. A heal now, and 6 HP each turn for 3 turns.", { a: "quick", n: "1/short", heal: "2d8+wis", up: "9:4d8", me: "regen 3 6", tags: "heal holy light" });
spell("choir_of_wrath", "Choir of Wrath", "Thunder damage to all foes, half on a save. Four part harmony.", { n: "2/short", t: "all", save: "con:wis", dmg: "4d6 thunder", half: true, up: "9:6d6", tags: "holy music" });
spell("raise_the_sun", "Raise the Sun", "Radiant damage to all foes, half on a save. Failures are marked.", { n: "1/long", t: "all", save: "con:wis", dmg: "9d6 radiant", half: true, foe: "marked 2", tags: "light holy fire" });
spell("final_word", "The Last Word", "Force damage, half on a save. Failures lose a turn thinking of a reply.", { n: "1/short", save: "wis:wis", dmg: "6d8+ force", half: true, foe: "stunned 1", tags: "holy truth" });
heal("small_miracle", "Miracle, Unscheduled", "Quick. An immense heal, then resist all damage and stay blessed for 3 turns.", { a: "quick", n: "1/long", heal: "12d8+wis", me: "warded 3, blessed 3", tags: "heal holy light" });
spell("the_host_answers", "The Host Answers", "Every candle you ever lit comes back. Vast radiant damage to all foes, weakened for 2.", { n: "1/long", t: "all", save: "dex:wis", dmg: "13d8 radiant", half: true, foe: "weakened 2", tags: "holy light music" });

// ---------------------------------------------------------------- druid: poison ticking, HP growing, shapes for every problem

spell("thorn_lash", "Thorn Lash", "At will, pierce damage from a bramble with a grudge.", { hit: "wis", dmg: "1d8+ pierce", up: D8, tags: "nature" });
debuff("nettle_kiss", "Nettle Kiss", "Quick. Poisoned for 3 turns on a failed save: damage, and worse aim.", { a: "quick", n: "3/short", save: "con:wis", foe: "poisoned 3", tags: "nature" });
guard("bear_shape", "Bear, Briefly", "Quick. Wear the bear: absorb 12 damage and stay blessed for 2 turns.", { a: "quick", n: "1/short", me: "shielded 3 12, blessed 2", tags: "beast strength nature" });
heal("green_mend", "Green Mend", "Quick. Moss does the stitching: heal 3 HP a turn for 3 turns.", { a: "quick", n: "1/short", heal: "1d6", up: "5:3d6 9:5d6", me: "regen 3 3", tags: "heal nature" });
spell("first_frost", "First Frost", "Cold damage to all foes, half on a save. Failures are slowed.", { n: "2/short", t: "all", save: "con:wis", dmg: "2d6 cold", half: true, up: "5:3d6 9:5d6", foe: "slowed 1", tags: "cold nature" });
buff("wolf_shape", "Wolf, Hungry", "Quick. Drop to four feet: hidden, plus an extra main action.", { a: "quick", n: "2/short", me: "hidden 2, hasted 1", tags: "beast speed stealth" });
spell("moonburn", "Moonburn", "Radiant damage, then burning for 3 turns. Burns off any poison for much more damage.", { n: "2/short", hit: "wis", dmg: "1d8+ radiant", combo: "poisoned 2d6 spend 5:3d6 9:5d6", up: "5:2d8 9:4d8", foe: "burning 3", tags: "light nature fire" });
spell("struck_oak", "Call the Struck Oak", "The tree remembers the lightning. Bolt damage, half on a save.", { n: "2/short", save: "dex:wis", dmg: "5d8+ bolt", half: true, up: "9:7d8", tags: "lightning nature" });
spell("sting_swarm", "Every Wasp You Know", "Poison damage to all foes. Failed saves are poisoned for 2 turns.", { n: "1/short", t: "all", save: "con:wis", dmg: "4d6 poison", half: true, up: "9:6d6", foe: "poisoned 2", tags: "beast nature fear" });
buff("owl_shape", "Owl, Judging", "Quick. Hidden, blessed for 3 turns, and the feathers absorb 10. Turn your head too far.", { a: "quick", n: "2/short", me: "hidden 2, blessed 3, shielded 2 10", tags: "beast stealth lore" });
spell("swallowing_earth", "Swallowing Earth", "Blunt damage to all foes. Failed saves: weakened and slowed for 2 turns.", { n: "1/short", t: "all", save: "str:wis", dmg: "4d6 blunt", half: true, up: "9:6d6", foe: "weakened 2, slowed 2", tags: "nature strength" });
spell("noon_lash", "Noon Lash", "At will, two smaller lashes of sun through leaves. Radiant damage.", { hit: "wis", x: 2, dmg: "1d6+ radiant", up: "9:1d10", tags: "nature" });
spell("forest_remembers", "The Forest Remembers", "Pierce damage to all foes, half on a save. Failures are slowed for 2 turns.", { n: "1/long", t: "all", save: "str:wis", dmg: "9d6 pierce", half: true, foe: "slowed 2", tags: "nature lore" });
guard("great_shape", "Something With Antlers", "Quick. Absorb 25 damage and gain an extra main action for 2 turns.", { a: "quick", n: "1/long", me: "shielded 4 25, hasted 2", tags: "beast nature strength" });
spell("spring_all_at_once", "Spring, All at Once", "Every seed goes off. All foes: vast force damage, slowed. You regrow 12 HP a turn for 3.", { n: "1/long", t: "all", save: "con:wis", dmg: "12d8 force", half: true, heal: "4d8", me: "regen 3 12", foe: "slowed 2", tags: "force nature heal" });
passive("the_green_king", "Older Than Fences", "6 HP back each turn, 6 damage to whoever hits you, resist poison and cold.", { regen: 6, thorns: 6, resist: ["poison", "cold"] }, "nature heal");

// ---------------------------------------------------------------- bard: set the beat, wound their pride, bring in the chorus

spell("cutting_remark", "Cutting Remark", "At will, mind damage. Failed save: weakened for a turn. Worse for being accurate.", { save: "wis:cha", dmg: "1d8+ mind", half: true, up: D8, foe: "weakened 1", tags: "mind" });
buff("marching_tune", "Marching Tune", "Quick. Blessed for 3 turns. You will be humming it for weeks.", { a: "quick", n: "3/short", me: "blessed 3", tags: "music" });
debuff("lullaby", "Lullaby", "All foes that fail their save nod off: stunned a turn, marked for 2. You know every verse.", { n: "1/short", t: "all", save: "wis:cha", foe: "stunned 1, marked 2", tags: "music charm mind" });
heal("chin_up", "Chin Up", "Quick heal. Two bars of something your mother might have sung.", { a: "quick", n: "2/short", heal: "1d10", up: "5:4d8 9:6d8", tags: "heal music" });
debuff("crowd_pleaser", "Crowd Pleaser", "Quick. They cannot help liking you. All foes weakened for 3 turns, no save.", { a: "quick", n: "1/short", t: "all", foe: "weakened 3", tags: "charm music" });
spell("power_chord", "Unreasonable Chord", "Thunder damage, and marked for 2 turns. Louder if the foe was marked already.", { n: "3/short", hit: "cha", dmg: "2d8+ thunder", combo: "marked 1d8 5:2d8 9:3d8", up: "5:4d8 9:6d8", foe: "marked 2", tags: "music force" });
passive("silver_tongue", "Silver Tongue", "Advantage on persuasion, performance and deception. Use it kindly.", { skillAdv: ["persuasion", "performance", "deception"] }, "charm music");
buff("ballad_of_idiots", "Ballad of Brave Idiots", "Quick. An extra main action for 2 turns, and blessed for 3.", { a: "quick", n: "1/short", me: "hasted 2, blessed 3", tags: "music speed" });
spell("earworm", "Earworm", "Thunder damage. The tune will not leave: frightened and weakened for 2 turns.", { n: "2/short", save: "wis:cha", dmg: "4d8+ thunder", half: true, up: "9:6d8", foe: "frightened 2, weakened 2", tags: "music mind charm" });
spell("call_and_response", "Call and Response", "At will, two beats of thunder. They supply the response.", { hit: "cha", x: 2, dmg: "1d8+ thunder", up: "9:1d12", tags: "music" });
heal("song_of_rest", "Song for After", "Quick. Heal, then 5 HP a turn for 3 turns while the last note hangs.", { a: "quick", n: "1/short", heal: "2d8", up: "9:4d8", me: "regen 3 5", tags: "music heal" });
spell("crescendo", "Crescendo", "Three rising notes of thunder. Each one is louder on a marked listener.", { n: "2/short", hit: "cha", x: 3, dmg: "1d10+ thunder", combo: "marked 1d6 9:1d8", up: "9:2d8", tags: "music" });
buff("encore", "Encore", "Quick. An extra main action each turn for 4 turns. They demanded it.", { a: "quick", n: "1/long", me: "hasted 4", tags: "music speed charm" });
spell("everybody_sing", "Everybody Sing", "Thunder damage to all foes. Failed saves join in and lose a turn.", { n: "1/long", t: "all", save: "cha:cha", dmg: "7d6 thunder", half: true, foe: "stunned 1", tags: "music charm" });
spell("song_to_end_wars", "The Song That Ends the War", "All foes: vast thunder damage. Failures lose a turn and are weakened for 3.", { n: "1/long", t: "all", save: "wis:cha", dmg: "12d8 thunder", half: true, foe: "stunned 1, weakened 3", tags: "music charm truth" });
buff("standing_ovation", "Standing Ovation", "Quick. Extra main action, blessed, and 10 HP a turn, all for 4 turns. Bow.", { a: "quick", n: "1/long", me: "hasted 4, blessed 4, regen 4 10", tags: "music heal charm" });

// ---------------------------------------------------------------- wizard: chill them, line them up, use the right page

spell("fire_dart", "Fire Dart", "At will, fire damage. Chapter one. A classic for a reason.", { hit: "int", dmg: "1d8+ fire", up: D8, tags: "fire" });
spell("glittering_frost", "Glittering Frost", "Cold damage to all foes, half on a save. Failures are slowed for 2 turns.", { n: "2/short", t: "all", save: "con:int", dmg: "2d6 cold", half: true, up: "5:4d6 9:6d6", foe: "slowed 2", tags: "cold" });
spell("three_certainties", "Three Certainties", "Three darts of force that cannot miss. You checked the arithmetic.", { n: "2/short", x: 3, dmg: "1d6 force", up: "5:2d6 9:3d6", tags: "force lore" });
spell("borrowed_lightning", "Borrowed Lightning", "Bolt damage, marked for 2 turns. Hits harder if the foe is slowed: ice conducts.", { n: "2/short", hit: "int", dmg: "2d8+ bolt", combo: "slowed 1d8 5:2d8 9:3d8", up: "5:4d8 9:6d8", foe: "marked 2", tags: "lightning light" });
spell("cinder_bloom", "Cinder Bloom", "Fire damage to all foes, half on a save. Failures burn. So do curtains.", { n: "2/long", t: "all", save: "dex:int", dmg: "3d6 fire", half: true, up: "5:6d6 9:9d6", foe: "burning 2", tags: "fire" });
spell("hold_that_thought", "Hold That Thought", "Mind damage, half on a save. Failures stop mid sentence: lose a turn, marked for 2.", { n: "2/short", save: "wis:int", dmg: "1d10+ mind", half: true, up: "5:3d8 9:5d8", foe: "stunned 1, marked 2", tags: "mind" });
spell("ice_lance", "Ice Lance", "Heavy cold damage, slowed for 2 turns. Much worse for a foe already slowed.", { n: "2/short", hit: "int", dmg: "4d8+ cold", combo: "slowed 2d8 9:3d8", up: "9:6d8", foe: "slowed 2", tags: "cold" });
spell("arc_ladder", "Arc Ladder", "Bolt damage to all foes, half on a save. It climbs from one to the next.", { n: "2/short", t: "all", save: "dex:int", dmg: "4d6 bolt", half: true, up: "9:6d6", tags: "lightning" });
spell("meteoric_opinion", "Meteoric Opinion", "Huge fire damage to all foes, half on a save. Failures burn. You do feel strongly.", { n: "1/long", t: "all", save: "dex:int", dmg: "10d6 fire", half: true, foe: "burning 2", tags: "fire force" });
spell("unmake", "Unmake", "Take one thing apart, politely, along the seams. Massive force damage.", { n: "1/long", save: "con:int", dmg: "11d8+ force", half: true, tags: "force lore" });
spell("stop_the_clock", "Stop the Clock", "Quick. Every foe loses a turn, no save. You get an extra main action for 2 turns.", { a: "quick", n: "1/long", t: "all", foe: "stunned 1", me: "hasted 2", tags: "speed lore force" });
spell("everything_at_once", "Everything at Once", "Eight bolts of force, none of which miss. You read the whole book aloud.", { n: "1/long", x: 8, dmg: "3d6 force", tags: "force lore light" });

// ---------------------------------------------------------------- sorcerer: set yourself on fire on purpose

spell("ember_burst", "Ember Burst", "At will, fire damage straight from the ribs. No book required.", { hit: "cha", dmg: "1d8+ fire", up: D8, tags: "fire" });
debuff("kindle", "Kindle", "Quick. A foe burns for 3 turns if it fails its save. You just looked at it.", { a: "quick", n: "3/short", save: "dex:cha", foe: "burning 3", tags: "fire" });
spell("overflow", "Overflow", "Heavy fire damage. Uses up a foe's burning for a blast of it. You burn for a turn.", { n: "2/short", hit: "cha", dmg: "3d8+ fire", combo: "burning 1d8 spend 5:2d8 9:3d8", up: "5:5d8 9:7d8", me: "burning 2", tags: "fire force" });
guard("spark_skin", "Spark Skin", "Quick. The air around you objects: absorb 14 damage.", { a: "quick", n: "1/short", me: "shielded 2 14", tags: "lightning force" });
spell("quickspark", "Quickspark", "Quick. A bolt you did not quite mean to throw.", { a: "quick", n: "2/short", hit: "cha", dmg: "1d8+ bolt", up: "5:2d8 9:4d8", tags: "lightning speed" });
spell("cold_snap", "Cold Snap", "Cold damage, slowed for 2 turns. Yes, you do that too. Do not ask how.", { n: "2/short", hit: "cha", dmg: "2d8+ cold", up: "5:4d8 9:6d8", foe: "slowed 2", tags: "cold" });
spell("twin_flame", "Twin Flame", "Two gouts of fire at one foe. Neither will admit to being the copy.", { n: "2/short", hit: "cha", x: 2, dmg: "1d8+ fire", up: "5:2d8 9:3d8", tags: "fire" });
spell("whatever_happens", "Whatever Happens Next", "At will. Anywhere from a sneeze to a disaster in force damage.", { hit: "cha", dmg: "1d12+ force", up: "5:1d20 9:1d20+5", tags: "force" });
spell("wildfire", "Wildfire", "Fire damage to all foes, half on a save. Failures burn for 2 turns.", { n: "2/short", t: "all", save: "dex:cha", dmg: "4d6 fire", half: true, up: "9:6d6", foe: "burning 2", tags: "fire fear" });
passive("ember_heart", "Ember Heart", "Resist fire, 3 damage back to whoever hits you, +2 damage.", { resist: ["fire"], thorns: 3, damage: 2 }, "fire light");
buff("step_through_fire", "Step Through Fire", "Quick. In one flame, out another: hidden, plus an extra main action.", { a: "quick", n: "1/short", me: "hidden 2, hasted 1", tags: "fire speed" });
guard("dragon_in_the_blood", "Dragon in the Blood", "Quick. Scales come up like gooseflesh: resist all damage, blessed, 3 turns.", { a: "quick", n: "1/long", me: "warded 3, blessed 3", tags: "fire beast fear" });
passive("phoenix_habit", "Phoenix Habit", "+2 max HP per level, 2 HP back each turn. Ash is a phase.", { hpPerLevel: 2, regen: 2 }, "fire heal light");
spell("star_core", "Star Core", "The sun, for one foe. Massive fire damage, more if it is burning. You burn too.", { n: "1/long", hit: "cha", dmg: "9d8+ fire", combo: "burning 4d8", me: "burning 3", tags: "fire light" });
spell("sunbirth", "Sunbirth", "For one second you are a star. Vast fire damage to all foes. Everyone burns, you included.", { n: "1/long", t: "all", save: "dex:cha", dmg: "13d8 fire", half: true, foe: "burning 3", me: "burning 2", tags: "fire light" });
passive("the_spark_answers", "The Spark Answers", "+5 damage, crit on 18 to 20, resist fire, cold and bolt.", { damage: 5, critRange: 18, resist: ["fire", "cold", "bolt"] }, "fire lightning cold");

// ---------------------------------------------------------------- warlock: curse, then collect with interest

spell("void_lash", "Void Lash", "At will, shadow damage from something that owes you one.", { hit: "cha", dmg: "1d8+ shadow", up: D8, tags: "shadow" });
debuff("fine_print", "The Fine Print", "Quick. A foe that fails its save is marked and weakened for 2 turns.", { a: "quick", n: "3/short", save: "wis:cha", foe: "marked 2, weakened 2", tags: "shadow charm lore" });
spell("collect_the_debt", "Collect the Debt", "Shadow damage, and you heal a little. Uses up a mark to collect with interest.", { n: "2/short", hit: "cha", dmg: "1d10+ shadow", combo: "marked 1d10 spend 5:2d8 9:4d8", heal: "2d8", up: "5:3d8 9:5d8", tags: "shadow heal" });
guard("patrons_coat", "Patron's Coat", "Quick. It absorbs 14 damage. The pockets are deeper than they should be.", { a: "quick", n: "1/short", me: "shielded 2 14", tags: "shadow" });
spell("hungry_shadow", "Hungry Shadow", "Quick. Your shadow bites first. Shadow damage.", { a: "quick", n: "3/short", hit: "cha", dmg: "1d6+ shadow", up: "5:2d6 9:3d6", tags: "shadow beast" });
passive("eyes_in_the_dark", "Eyes in the Dark", "+1 to hit, advantage on perception, arcana and intimidation. Some eyes are yours.", { skillAdv: ["perception", "arcana", "intimidation"], attack: 1 }, "shadow lore fear");
spell("rider_clause", "Rider Clause", "Fire damage, but the fire is black. It signs their name: burning for 3 turns.", { n: "2/short", hit: "cha", dmg: "1d8+ fire", up: "5:2d8 9:4d8", foe: "burning 3", tags: "shadow fire" });
spell("twin_lash", "Two Hungry Mouths", "At will, two bites of force from nothing visible. Each bites deeper on a marked foe.", { hit: "cha", x: 2, dmg: "1d6+ force", combo: "marked 1d4", up: "9:1d10", tags: "shadow" });
spell("grave_grip", "Grave Grip", "Shadow damage. Cold hands hold a foe that fails: stunned, slowed for 2.", { n: "2/short", save: "str:cha", dmg: "5d8+ shadow", half: true, up: "9:7d8", foe: "stunned 1, slowed 2", tags: "shadow fear cold" });
spell("send_the_collector", "Send the Collector", "Shadow damage to all foes. Failed saves are frightened for 2 turns.", { n: "1/short", t: "all", save: "wis:cha", dmg: "5d6 shadow", half: true, up: "9:7d6", foe: "frightened 2", tags: "shadow fear" });
buff("shadow_walk", "Side Door", "Quick. Leave through one shadow, act from another: hidden, extra main action.", { a: "quick", n: "1/short", me: "hidden 2, hasted 1", tags: "shadow stealth" });
spell("the_deep_drinks", "The Deep Drinks", "Shadow damage to all foes, half on a save, and a solid heal for you.", { n: "1/long", t: "all", save: "con:cha", dmg: "8d6 shadow", half: true, heal: "8d6", tags: "shadow heal" });
spell("foreclosure", "Foreclosure", "The whole amount, due now. Massive force damage, and more if it uses up a mark.", { n: "1/long", hit: "cha", dmg: "9d8+ force", combo: "marked 4d8 spend", tags: "force truth" });
spell("every_debt", "Call In Every Debt", "Colossal force damage to one foe, and a great heal. Paid in full.", { n: "1/long", hit: "cha", dmg: "13d10+ force", heal: "13d10", tags: "shadow heal" });
passive("renegotiated", "Terms, Renegotiated", "Heal a third of damage you deal, +3 damage, +2 saves. You hold the pen now.", { lifesteal: 0.33, damage: 3, saves: 2 }, "shadow truth lore");

// ---------------------------------------------------------------- tinker: a turret, a bad idea, a worse one

attack("bolt_thrower", "Bolt Thrower", "At will, pierce damage. Patent pending. Do not stand there.", { hit: "int", dmg: "1d8+ pierce", up: D8, tags: "craft" });
attack("pocket_turret", "Pocket Turret", "Quick, at will. It never misses and never stops chattering. Light damage.", { a: "quick", dmg: "1d4 pierce", up: "5:1d6 9:2d4", tags: "craft" });
heal("patch_kit", "Patch Kit", "Quick heal. Glue, gauze, and a spring you will not mention.", { a: "quick", n: "2/short", heal: "2d8", up: "5:4d8 9:6d8", tags: "heal craft" });
attack("homemade_thunder", "Homemade Thunder", "Fire damage to all foes, half on a save. The slowed ones go up like grease.", { n: "2/short", t: "all", save: "dex:int", dmg: "2d6 fire", combo: "slowed 1d8 5:2d8 9:3d8", half: true, up: "5:4d6 9:6d6", tags: "fire craft" });
debuff("grease_jar", "Grease Jar", "Quick. All foes that fail their save are slowed and marked for 2 turns.", { a: "quick", n: "1/short", t: "all", save: "dex:int", foe: "slowed 2, marked 2", tags: "craft" });
guard("tin_shell", "Tin Shell", "Quick. A folding shield unfolds, mostly. Absorb 8 damage.", { a: "quick", n: "2/short", me: "shielded 2 8", tags: "craft" });
attack("acid_flask", "Acid Flask", "Acid damage that eats the armor too: slowed for 3 turns.", { n: "2/short", hit: "int", dmg: "2d8+ acid", up: "5:4d8 9:6d8", foe: "slowed 3", tags: "craft" });
passive("many_lenses", "Goggles, Many Lenses", "Advantage on investigation and perception, and +1 to hit.", { skillAdv: ["investigation", "perception"], attack: 1 }, "craft light");
attack("shock_net", "Shock Net", "Bolt damage. A foe that fails its save is stunned a turn, slowed for 2.", { n: "2/short", save: "dex:int", dmg: "3d8 bolt", half: true, up: "9:5d8", foe: "stunned 1, slowed 2", tags: "lightning craft" });
attack("repeater_rig", "Repeater Rig", "At will, two sparking bolts per crank. The crank is load bearing.", { hit: "int", x: 2, dmg: "1d6+ bolt", up: "9:1d10", tags: "craft" });
buff("overclock", "Overclock", "Quick. An extra main action now. Something is on fire for a turn. It is you.", { a: "quick", n: "2/short", me: "hasted 1, burning 2", tags: "craft speed fire" });
attack("clockwork_hound", "Clockwork Hound", "Quick. It bites for pierce damage, then sits on them: marked for 2 turns.", { a: "quick", n: "3/short", hit: "int", dmg: "2d6 pierce", up: "9:3d6", foe: "marked 2", tags: "craft beast" });
guard("smoke_engine", "Smoke Engine", "Quick. Hidden, and the smoke soaks up 16 damage. Smells of toast.", { a: "quick", n: "1/short", me: "hidden 2, shielded 2 16", tags: "craft stealth" });
attack("siege_lunchbox", "Siege Lunchbox", "Huge fire damage to all foes, half on a save. Do not open. Do not shake.", { n: "1/long", t: "all", save: "dex:int", dmg: "10d6 fire", half: true, tags: "fire craft" });
attack("rail_spike", "Rail Spike", "Lightning, a rail and a long nail. Heavy bolt damage to one foe.", { n: "1/short", hit: "int", dmg: "8d8+ bolt", tags: "lightning craft" });
attack("the_big_one", "The Big One", "Everyone back. Further. Vast force damage to all foes; failures are stunned.", { n: "1/long", t: "all", save: "dex:int", dmg: "13d8 force", half: true, foe: "stunned 1", tags: "craft fire force" });
buff("walking_workshop", "Walking Workshop", "Quick. Climb in: absorb 35 damage, and an extra main action for 3 turns.", { a: "quick", n: "1/long", me: "shielded 4 35, hasted 3", tags: "craft strength" });

// ---------------------------------------------------------------- oathbinder: say the vow, stack the vows, let them come due

attack("binding_blow", "Binding Blow", "At will, force damage. Every hit is a signature.", { hit: "cha", dmg: "1d8+ force", up: D8, tags: "truth" });
guard("vow_of_standing", "Vow: I Will Stand", "Quick. Resist all damage for 3 turns. Rooted: slowed, with no quick action, next turn.", { a: "quick", n: "1/short", me: "warded 3, slowed 2", tags: "truth strength" });
buff("vow_of_candor", "Vow: I Will Not Lie", "Quick. The words come out bright. Blessed for 4 turns.", { a: "quick", n: "1/short", me: "blessed 4", tags: "truth holy" });
spell("hold_you_to_it", "Hold You to It", "Chains of spoken words: force damage. Failures lose a turn.", { n: "1/short", save: "cha:cha", dmg: "2d8+ force", half: true, up: "5:3d8 9:5d8", foe: "stunned 1", tags: "force truth" });
buff("vow_of_mercy", "Vow: I Will Mend", "Quick. Regain 4 HP a turn for 5 turns, as long as you keep trying.", { a: "quick", n: "1/short", me: "regen 5 4", tags: "truth heal" });
debuff("vow_of_pursuit", "Vow: I Will Find You", "Quick. A foe is marked for 5 turns. No save. You said it out loud.", { a: "quick", n: "2/short", foe: "marked 5", tags: "truth fear" });
spell("oathbreakers_brand", "Oathbreaker's Brand", "Radiant damage. LIAR burns for 3 turns. Hits harder if the foe is marked.", { n: "2/short", hit: "cha", dmg: "1d8+ radiant", combo: "marked 1d8 5:1d10 9:2d8", up: "5:2d8 9:3d8", foe: "burning 3", tags: "truth fire light" });
passive("word_is_good", "My Word Is Good", "Advantage on persuasion and insight, and +1 saves.", { skillAdv: ["persuasion", "insight"], saves: 1 }, "truth charm");
attack("repeat_the_oath", "Say It Again", "At will, two smaller blows of force. Repetition is how promises work.", { hit: "cha", x: 2, dmg: "1d6+ force", up: "9:1d10", tags: "truth" });
spell("chain_of_promises", "Chain of Promises", "Force damage to all foes. Failed saves are weakened for 2 turns.", { n: "2/short", t: "all", save: "str:cha", dmg: "3d6 force", half: true, up: "9:5d6", foe: "weakened 2", tags: "force" });
buff("vow_of_blood", "Vow: Whatever It Costs", "Quick. An extra main action for 2 turns. You are marked for both.", { a: "quick", n: "1/short", me: "hasted 2, marked 3", tags: "truth speed" });
passive("vow_of_witness", "Vow: I Saw That", "Anyone who hits you takes 5 damage, and you gain +1 AC.", { thorns: 5, ac: 1 }, "truth");
attack("call_the_vow_due", "The Vow Comes Due", "Heavy force damage, slowed for 2 turns. Uses up burning to collect far more.", { n: "1/short", hit: "cha", dmg: "4d8+ force", combo: "burning 2d8 spend 9:4d8", up: "9:6d8", foe: "slowed 2", tags: "force truth" });
guard("unbreakable_clause", "Unbreakable Clause", "Quick. Absorb 30 damage and stay blessed for 3 turns. Read it and weep.", { a: "quick", n: "1/long", me: "shielded 3 30, blessed 3", tags: "truth lore" });
attack("sundering", "Sundering", "The sound of a promise ending. Massive force damage to one foe.", { n: "1/long", hit: "cha", dmg: "10d8+ force", tags: "force truth" });
buff("by_my_own_word", "By My Own Word", "Quick. Nobody made you say it. Warded, blessed, hasted, 8 HP a turn, for 3.", { a: "quick", n: "1/long", me: "warded 3, blessed 3, hasted 3, regen 3 8", tags: "truth holy force" });
spell("every_promise_kept", "Every Promise Kept", "They all stand up behind you. Vast force damage to all foes, weakened for 3.", { n: "1/long", t: "all", save: "cha:cha", dmg: "13d8 force", half: true, foe: "weakened 3", tags: "truth force light" });

// ---------------------------------------------------------------- stormcaller: gather the charge, then let it all go

spell("spark_and_crack", "Spark and Crack", "At will, bolt damage. Your hair has given up.", { hit: "wis", dmg: "1d8+ bolt", up: D8, tags: "lightning" });
buff("gather_the_charge", "Gather the Charge", "Quick, at will. Blessed for 2 turns: +1d4 to attacks. The air tastes of tin.", { a: "quick", me: "blessed 2", tags: "lightning" });
spell("discharge", "Discharge", "Heavy bolt damage. Gather first. It jumps harder into a slowed foe.", { n: "2/short", hit: "wis", dmg: "2d10+ bolt", combo: "slowed 1d8 5:2d8 9:3d8", up: "5:3d10 9:5d10", tags: "lightning force" });
guard("static_skin", "Static Skin", "Quick. A crackling coat absorbs 12 damage. No hugs.", { a: "quick", n: "1/short", me: "shielded 2 12", tags: "lightning" });
spell("thunderclap", "Thunderclap", "Thunder damage to all foes, half on a save. Failures are slowed for 2 turns.", { n: "2/short", t: "all", save: "con:wis", dmg: "2d6 thunder", half: true, up: "5:3d6 9:5d6", foe: "slowed 2", tags: "lightning music force" });
buff("tailwind", "Tailwind", "Quick. The gale gives you a shove: an extra main action now.", { a: "quick", n: "1/short", me: "hasted 1", tags: "speed nature" });
spell("chill_front", "Chill Front", "Cold damage. Sleet up the sleeves: slowed and weakened for 2 turns.", { n: "2/short", save: "con:wis", dmg: "2d6+ cold", half: true, up: "5:3d8 9:5d8", foe: "slowed 2, weakened 2", tags: "cold nature" });
heal("eye_of_the_storm", "Eye of the Storm", "Quick heal, and 3 HP a turn for 3 turns. It is very quiet in here.", { a: "quick", n: "1/short", heal: "2d6", up: "5:4d6 9:6d6", me: "regen 3 3", tags: "heal nature" });
spell("forked_bolt", "Forked Bolt", "Two forks, one foe. Bolt damage twice.", { n: "2/short", hit: "wis", x: 2, dmg: "2d8+ bolt", up: "9:3d8", tags: "lightning" });
passive("lightning_rod", "Lightning Rod", "Resist bolt and thunder, and 5 damage back to anyone who hits you.", { resist: ["bolt", "thunder"], thorns: 5 }, "lightning");
spell("squall_line", "Squall Line", "Bolt damage to all foes, half on a save. Failures are marked for 2 turns.", { n: "1/short", t: "all", save: "dex:wis", dmg: "5d6 bolt", half: true, up: "9:7d6", foe: "marked 2", tags: "lightning nature" });
passive("blue_fire", "Blue Fire", "Crit on 19 or 20, and +2 damage. Sailors would worry.", { critRange: 19, damage: 2 }, "lightning light");
guard("fog_bank", "Fog Bank", "Quick. Hidden, and the murk absorbs 15 damage. Mind the cliff.", { a: "quick", n: "1/short", me: "hidden 2, shielded 2 15", tags: "stealth nature cold" });
spell("thunderhead", "Thunderhead", "The whole anvil cloud on one address. Massive bolt damage, more on a marked foe.", { n: "1/long", hit: "wis", dmg: "7d10+ bolt", combo: "marked 3d10", tags: "lightning" });
spell("hundred_year_hail", "Hundred Year Hail", "Blunt damage to all foes, half on a save. Failures are slowed for 3 turns.", { n: "1/long", t: "all", save: "str:wis", dmg: "9d6 blunt", half: true, foe: "slowed 3", tags: "cold nature" });
spell("the_sky_owes_you", "The Sky Owes You", "Seven strokes of lightning on one foe. You have been counting.", { n: "1/long", hit: "wis", x: 7, dmg: "2d8+ bolt", tags: "lightning light fear" });
buff("become_weather", "Become Weather", "Quick. Resist all damage, blessed, and an extra main action, for 3 turns.", { a: "quick", n: "1/long", me: "warded 3, blessed 3, hasted 3", tags: "lightning nature speed" });

// ---------------------------------------------------------------- witchblade: write the mark, then set it off

attack("hexed_edge", "Hexed Edge", "At will, shadow damage. The blade mutters.", { hit: "int", dmg: "1d8+ shadow", up: D8, tags: "shadow" });
debuff("hex_mark", "Hex Mark", "Quick, at will. Chalk a sigil on a foe. Marked for 2 turns.", { a: "quick", foe: "marked 2", tags: "shadow" });
attack("detonate", "Detonate", "Snap your fingers. Heavy force damage, and a marked foe's sigil goes off for more.", { n: "2/short", hit: "int", dmg: "2d10+ force", combo: "marked 1d10 spend 5:2d10 9:3d10", up: "5:3d10 9:5d10", tags: "force" });
guard("spite_ward", "Spite Ward", "Quick. Absorb 12 damage out of sheer contrariness.", { a: "quick", n: "1/short", me: "shielded 2 12", tags: "force shadow" });
debuff("chalk_storm", "Chalk Storm", "Quick. Sigils on everyone. All foes marked for 3 turns, no save.", { a: "quick", n: "1/short", t: "all", foe: "marked 3", tags: "lore shadow" });
attack("cold_iron_cut", "Cold Iron", "Cold damage. The foe is slowed for 2 turns and regrets the bargain.", { n: "2/short", hit: "int", dmg: "2d8+ cold", up: "5:4d8 9:6d8", foe: "slowed 2", tags: "cold craft" });
attack("black_spark", "Black Spark", "Quick. A small detonation, as a treat. Force damage.", { a: "quick", n: "3/short", hit: "int", dmg: "1d8+ force", up: "5:2d8 9:3d8", tags: "force shadow" });
attack("chain_detonation", "Chain Detonation", "Force damage to all foes by attack roll. Every mark goes off for more.", { n: "2/short", t: "all", hit: "int", dmg: "3d6+ force", combo: "marked 2d6 spend 9:3d6", up: "9:5d6", tags: "force" });
passive("hungry_sigils", "Hungry Sigils", "Heal for a fifth of the damage you deal. The chalk goes red.", { lifesteal: 0.2 }, "shadow heal");
spell("wither", "Wither", "Shadow damage, half on a save. Failures are weakened and frightened for 3.", { n: "2/short", save: "con:int", dmg: "5d8 shadow", half: true, up: "9:7d8", foe: "weakened 3, frightened 3", tags: "shadow fear" });
attack("grand_detonation", "Grand Detonation", "Massive force damage. Uses up a mark: everything you wrote goes off at once.", { n: "1/long", hit: "int", dmg: "7d10+ force", combo: "marked 4d10 spend", tags: "force" });
passive("deep_hex", "Deep Ink", "Crit on 18 to 20, and attacks with advantage deal 2d6 more damage.", { critRange: 18, sneak: "2d6" }, "shadow lore");
attack("midnight_arithmetic", "Midnight Arithmetic", "Seven sigils, seven detonations, one foe. Carry the one.", { n: "1/long", hit: "int", x: 7, dmg: "2d8+ force", tags: "force lore shadow" });
attack("the_whole_page", "Burn the Whole Page", "Vast force damage to all foes by attack roll. Survivors burn for 3 turns.", { n: "1/long", t: "all", hit: "int", dmg: "11d8+ force", foe: "burning 3", tags: "force fire lore" });

// ---------------------------------------------------------------- runesmith: a new ward every turn, and rude ones for them

attack("ringing_blow", "Ringing Blow", "At will, thunder damage. The hammer hits the note and the note hits them.", { hit: "int", dmg: "1d6+ thunder", up: "5:2d6 9:3d6", tags: "craft" });
guard("scratch_ward", "Scratch a Ward", "Quick, at will. Absorb 3 damage, and keep a bigger ward from fading.", { a: "quick", me: "shielded 2 3", tags: "craft" });
guard("rune_of_refusal", "Rune of Refusal", "Quick. It says no in an old alphabet. Resist all damage for 2 turns.", { a: "quick", n: "1/short", me: "warded 2", tags: "lore force" });
spell("stepped_on_it", "You Stepped On It", "A rune underfoot. Fire damage, half on a save. Failures burn for 2 turns.", { n: "2/short", save: "dex:int", dmg: "2d8+ fire", half: true, up: "5:3d8 9:5d8", foe: "burning 2", tags: "fire craft" });
buff("rune_of_mending", "Rune of Mending", "Quick. Glows like a banked stove. Regain 4 HP a turn for 4 turns.", { a: "quick", n: "1/short", me: "regen 4 4", tags: "heal craft" });
spell("rune_of_frost", "Rune of Frost", "Cold damage to all foes, half on a save. Failures are slowed for 2 turns.", { n: "2/short", t: "all", save: "con:int", dmg: "2d6 cold", half: true, up: "5:3d6 9:5d6", foe: "slowed 2", tags: "cold lore" });
passive("rune_of_echoes", "Rune of Echoes", "Anyone who hits you takes 4 damage. It repeats what it hears.", { thorns: 4 }, "craft music");
attack("chisel_point", "Find the Fault Line", "Pierce damage, slowed for 3 turns. Hot stone splits: uses up burning for more.", { n: "2/short", hit: "int", dmg: "2d8+ pierce", combo: "burning 1d8 spend 5:2d8 9:3d8", up: "5:3d8 9:5d8", foe: "slowed 3", tags: "craft strength" });
guard("linked_walls", "Linked Walls", "Quick. Four runes holding hands: absorb 20 damage over 3 turns.", { a: "quick", n: "1/short", me: "shielded 3 20", tags: "craft force" });
spell("written_in_fire", "Written in Fire", "Fire damage to all foes, half on a save. It is a strongly worded rune.", { n: "2/short", t: "all", save: "dex:int", dmg: "4d6 fire", half: true, up: "9:6d6", tags: "fire lore" });
debuff("rune_of_names", "Rune of True Names", "Quick. Carve what it really is. Marked and weakened for 3 turns, no save.", { a: "quick", n: "1/short", foe: "marked 3, weakened 3", tags: "truth lore" });
attack("two_hammers", "Two Hammers", "At will, two smaller blows of thunder. A duet.", { hit: "int", x: 2, dmg: "1d6+ thunder", up: "9:1d10", tags: "craft" });
guard("wall_that_walks", "The Wall That Walks", "Quick. Absorb 30 damage and resist the rest for 3 turns.", { a: "quick", n: "1/long", me: "shielded 3 30, warded 3", tags: "craft strength" });
attack("anvil_fall", "Anvil, Falling", "You wrote UP on it, then scratched that out. Massive blunt damage, stunned.", { n: "1/long", hit: "int", dmg: "9d8+ blunt", foe: "stunned 1", tags: "craft force strength" });
spell("the_first_rune", "The First Rune", "It means BEGIN. Vast force damage to all foes, and you absorb 30.", { n: "1/long", t: "all", save: "str:int", dmg: "12d8 force", half: true, me: "shielded 3 30", tags: "lore force light" });
passive("signed_the_mountain", "Signed by the Maker", "+3 AC, 8 damage back to anyone who hits you, 4 HP back each turn.", { ac: 3, thorns: 8, regen: 4 }, "craft strength");

// ---------------------------------------------------------------- dreamwalker: put them under, then show them why they lock the door

spell("moth_touch", "Moth Touch", "At will, mind damage as soft as a lampshade.", { hit: "cha", dmg: "1d8+ mind", up: D8, tags: "mind" });
spell("what_you_fear", "What You Fear", "Heavy mind damage, frightened for 2 turns. Far worse for a stunned sleeper.", { n: "2/short", hit: "cha", dmg: "3d8+ mind", combo: "stunned 1d8 5:2d8 9:3d8", up: "5:5d8 9:7d8", foe: "frightened 2", tags: "fear mind" });
guard("half_awake", "Half Awake", "Quick. You are only partly here. Hidden, and it absorbs 5 damage.", { a: "quick", n: "3/short", me: "hidden 2, shielded 2 5", tags: "illusion stealth" });
guard("blanket_fort", "Blanket Fort", "Quick. Structurally perfect. Absorb 14 damage, no grown ups.", { a: "quick", n: "1/short", me: "shielded 2 14", tags: "illusion craft" });
spell("counting_sheep", "Counting Sheep", "The sheep are real. There are hundreds. Blunt damage to all foes; failures are slowed.", { n: "2/short", t: "all", save: "dex:cha", dmg: "2d6 blunt", half: true, up: "5:3d6 9:5d6", foe: "slowed 1", tags: "beast illusion" });
spell("intrusive_thought", "Intrusive Thought", "Quick. What if the floor is teeth? Mind damage, more if the foe is frightened.", { a: "quick", n: "3/short", save: "wis:cha", dmg: "1d8 mind", combo: "frightened 1d6 5:2d6 9:3d6", half: true, up: "5:3d6 9:5d6", tags: "mind fear" });
buff("lucid", "Lucid", "Quick. You notice you are dreaming: extra main action, blessed for 3 turns.", { a: "quick", n: "1/short", me: "hasted 1, blessed 3", tags: "mind speed" });
spell("falling_dream", "The Falling Dream", "Force damage, half on a save. This time they land. Failures lose a turn.", { n: "2/short", save: "wis:cha", dmg: "3d8+ force", half: true, up: "9:5d8", foe: "stunned 1", tags: "mind illusion fear" });
heal("forty_winks", "Forty Winks", "Quick, large heal. You take the nap between one blink and the next.", { a: "quick", n: "1/short", heal: "4d8", up: "9:6d8", tags: "heal mind" });
spell("under_the_bed", "The Thing Under the Bed", "Shadow damage to all foes. Failed saves are frightened for 3 turns.", { n: "1/short", t: "all", save: "wis:cha", dmg: "5d6 shadow", half: true, up: "9:7d6", foe: "frightened 3", tags: "fear shadow" });
debuff("sleep_of_ages", "Sleep of Ages", "Quick. Every foe sleeps through a turn, no save, and is marked for 3. Tuck them in.", { a: "quick", n: "1/long", t: "all", foe: "stunned 1, marked 3", tags: "mind charm" });
spell("teeth_falling_out", "The One With the Teeth", "Everybody has had it. Massive blunt damage to one foe, weakened for 2.", { n: "1/long", hit: "cha", dmg: "10d8+ blunt", foe: "weakened 2", tags: "mind fear" });
spell("never_woke_up", "They Never Woke Up", "Colossal force damage to one foe. If it fails its save, stunned and marked too.", { n: "1/long", save: "wis:cha", dmg: "20d8+ force", half: true, foe: "stunned 1, marked 3", tags: "mind illusion" });
buff("dreamers_crown", "It Was Your Dream All Along", "Quick. Hidden now, then warded with an extra main action each turn for 3 turns.", { a: "quick", n: "1/long", me: "hidden 3, warded 3, hasted 3", tags: "illusion mind lore" });

// ---------------------------------------------------------------- beastbound: two sets of teeth, one plan

attack("fang_and_hand", "Fang and Hand", "At will, slash damage. You go high, your beast goes low.", { hit: "wis", dmg: "1d8+ slash", up: D8, tags: "beast" });
attack("go_for_the_ankles", "Go for the Ankles", "Quick, at will. Your beast takes a bite. Pierce damage.", { a: "quick", hit: "wis", dmg: "1d4 pierce", up: "5:1d8 9:2d6", tags: "beast" });
attack("pounce", "Pounce", "Pierce damage from a great height, stunned on a failed save. Uses up a mark for more.", { n: "1/short", save: "dex:wis", dmg: "2d8+ pierce", combo: "marked 1d10 spend 5:2d8 9:3d8", half: true, up: "5:4d8 9:6d8", foe: "stunned 1", tags: "beast speed" });
heal("lick_wounds", "Lick Your Wounds", "Quick heal. Unhygienic, sincere, effective.", { a: "quick", n: "1/short", heal: "2d6+wis", up: "5:4d6 9:6d6", tags: "heal beast" });
guard("get_behind_me", "It Got in the Way", "Quick. Your beast stands over you: absorb 8 damage. Good beast.", { a: "quick", n: "2/short", me: "shielded 2 8", tags: "beast strength" });
debuff("circle_the_prey", "Circle the Prey", "Quick. Four eyes on one foe: marked for 3 turns.", { a: "quick", n: "3/short", foe: "marked 3", tags: "beast nature" });
buff("pack_song", "Pack Song", "Quick. You both howl. One of you is on key. Blessed for 4 turns.", { a: "quick", n: "1/short", me: "blessed 4", tags: "beast music" });
attack("skunk_friend", "The Skunk Is Also a Friend", "Poison damage to all foes. Failed saves are poisoned for 2 turns.", { n: "2/short", t: "all", save: "con:wis", dmg: "1d8 poison", half: true, up: "5:3d6 9:5d6", foe: "poisoned 2", tags: "beast nature" });
attack("two_throats", "Two Throats, One Growl", "At will, you and the beast both hit. Slash damage twice.", { hit: "wis", x: 2, dmg: "1d6+ slash", up: "9:1d10", tags: "beast" });
attack("bring_it_down", "Bring It Down", "Heavy pierce damage, slowed for 2 turns. Heavier still on a marked foe.", { n: "2/short", hit: "wis", dmg: "4d8+ pierce", combo: "marked 1d10 9:2d8", up: "9:6d8", foe: "slowed 2", tags: "beast strength" });
attack("stampede", "Stampede", "You know a lot of animals. Blunt damage to all foes, slowed on a fail.", { n: "1/short", t: "all", save: "dex:wis", dmg: "5d6 blunt", half: true, up: "9:7d6", foe: "slowed 2", tags: "beast nature strength" });
buff("alpha_call", "Run With Me", "Quick. An extra main action each turn for 3 turns. Keep up.", { a: "quick", n: "1/long", me: "hasted 3", tags: "beast speed" });
attack("moon_in_its_teeth", "The Moon in Its Teeth", "Your beast finally catches it. Massive radiant damage to one foe.", { n: "1/long", hit: "wis", dmg: "10d8+ radiant", tags: "beast light" });
attack("every_beast_you_fed", "Every Beast You Ever Fed", "They all came. Vast pierce damage to all foes; failures are frightened 3.", { n: "1/long", t: "all", save: "dex:wis", dmg: "13d8 pierce", half: true, foe: "frightened 3", tags: "beast nature fear" });
passive("one_heart_two_bodies", "One Heart, Two Bodies", "Strike hits one more time, 5 HP back each turn, +2 AC.", { extraAttack: 1, regen: 5, ac: 2 }, "beast heal nature");

// ---------------------------------------------------------------- chronicler: that is not quite how it happened

spell("red_ink", "Red Ink", "At will, force damage, half on a save. You correct a foe in the margin.", { save: "int:int", dmg: "1d8+ force", half: true, up: D8, tags: "lore" });
debuff("strike_that", "Strike That", "Quick. On reflection it swung less hard. Weakened for a turn, no save.", { a: "quick", n: "2/short", foe: "weakened 1", tags: "lore charm" });
heal("on_second_thought", "On Second Thought", "Quick heal. It was only ever a graze. See page twelve.", { a: "quick", n: "2/short", heal: "2d8", up: "5:4d8 9:6d8", tags: "heal lore" });
spell("plot_hole", "Plot Hole", "Force damage, half on a save, stunned if it fails. Deeper if the foe is weakened.", { n: "2/short", save: "int:int", dmg: "2d8+ force", combo: "weakened 1d8 5:2d8 9:3d8", half: true, up: "5:3d8 9:5d8", foe: "stunned 1", tags: "force lore" });
debuff("margin_note", "Margin Note", "Quick. 'Doomed?' you write beside its name. Marked for 3 turns, no save.", { a: "quick", n: "2/short", foe: "marked 3", tags: "lore truth" });
guard("armor_all_along", "Wearing Armor All Along", "Quick. A small continuity fix: absorb 8 damage.", { a: "quick", n: "2/short", me: "shielded 2 8", tags: "lore craft illusion" });
passive("foreshadowing", "Foreshadowing", "+3 initiative, +1 saves, advantage on history and your first turn.", { initiative: 3, saves: 1, skillAdv: ["history"], firstTurn: "advantage" }, "lore");
buff("unreliable_narrator", "Unreliable Narrator", "Quick. You were never standing there. Hidden, and blessed for 3 turns.", { a: "quick", n: "2/short", me: "hidden 2, blessed 3", tags: "illusion stealth charm" });
spell("paragraph_break", "Paragraph Break", "Force damage to all foes. Failed saves are slowed for 2 turns by the gap.", { n: "2/short", t: "all", save: "int:int", dmg: "4d6 force", half: true, up: "9:6d6", foe: "slowed 2", tags: "force lore" });
spell("cite_your_sources", "Cite Your Sources", "Mind damage, half on a save. Failures are frightened and weakened for 2.", { n: "2/short", save: "int:int", dmg: "4d8 mind", half: true, up: "9:6d8", foe: "frightened 2, weakened 2", tags: "truth lore mind" });
spell("run_on_sentence", "Run-On Sentence", "At will, force damage twice, half on a save, and furthermore, and furthermore.", { save: "int:int", x: 2, dmg: "1d6+ force", half: true, up: "9:1d10", tags: "lore" });
buff("tense_shift", "Tense Shift", "Quick. You act, you acted, you will have acted: an extra main action.", { a: "quick", n: "2/short", me: "hasted 1", tags: "speed lore" });
heal("flashback", "Flashback", "Quick, large heal, and 8 HP a turn for 3 turns. You were fine a page ago.", { a: "quick", n: "1/long", heal: "6d8", me: "regen 3 8", tags: "heal lore" });
spell("erase_a_sentence", "Erase a Sentence", "It had a good line there. Massive force damage, half on a save. Uses up a mark for more.", { n: "1/long", save: "int:int", dmg: "10d8+ force", combo: "marked 4d8 spend", half: true, tags: "force lore" });
spell("the_end", "The End", "You write two words. Colossal force damage to one foe, half on a save.", { n: "1/long", save: "int:int", dmg: "22d8+ force", half: true, tags: "lore force truth" });
buff("tell_it_again", "Tell It Again, Better", "Quick. A great heal, and an extra main action each turn for 4 turns.", { a: "quick", n: "1/long", heal: "10d8", me: "hasted 4", tags: "lore heal speed" });

// ---------------------------------------------------------------- species traits

passive("sp_older_mind", "Older Than Its Hands", "+1 to saves, and advantage on insight. You have done this before, somewhere.", { saves: 1, skillAdv: ["insight"] }, "mind lore");
buff("sp_seamlight", "Seamlight", "Quick. The seams brighten: a small heal, and blessed for 2 turns.", { a: "quick", n: "1/short", heal: "1d6", up: "5:2d6 9:3d6", me: "blessed 2", tags: "light heal" });
passive("sp_try_again", "Try Again", "Natural 1s get rerolled. Your ancestors called it stubbornness. So do you.", { lucky: true }, "charm");
passive("sp_long_memory", "Long Memory", "+2 initiative, and advantage on perception and history.", { initiative: 2, skillAdv: ["perception", "history"] }, "lore");
buff("sp_leaf_step", "Leaf Step", "Quick. One soft step and you are hidden.", { a: "quick", n: "1/short", me: "hidden 2", tags: "stealth nature" });
passive("sp_mine_blood", "Mine Blood", "+1 max HP per level, and resist poison. Dwarven tea explains both.", { hpPerLevel: 1, resist: ["poison"] }, "strength craft");
passive("sp_beneath_notice", "Beneath Notice", "+1 AC, and advantage on stealth. Tall people never look down.", { ac: 1, skillAdv: ["stealth"] }, "stealth");
spell("sp_dragon_breath", "Dragon Breath", "Fire damage to all foes, half on a save. Cover your mouth when you cough.", { n: "1/short", t: "all", save: "dex:con", dmg: "2d6 fire", half: true, up: "5:4d6 9:6d6", tags: "fire fear" });
passive("sp_clever_pockets", "Clever Pockets", "+1 to saves, and advantage on investigation and sleight.", { saves: 1, skillAdv: ["investigation", "sleight"] }, "craft");
debuff("sp_look_over_there", "What Is That Behind You", "Quick. It is nothing. The foe is marked for 2 turns while it checks.", { a: "quick", n: "1/short", foe: "marked 2", tags: "illusion charm" });
passive("sp_refuse_to_fall", "Refuse to Fall", "Once per fight, a blow that should drop you leaves you at 1 HP.", { relentless: true }, "strength");
spell("sp_horned_rebuke", "Horned Rebuke", "Quick. A foe burns for 3 turns if it fails its save. It started it.", { a: "quick", n: "1/short", save: "dex:cha", dmg: "1d6 fire", half: true, up: "5:2d6 9:3d6", foe: "burning 3", tags: "fire" });
guard("sp_cliff_shrug", "Cliff Shrug", "Quick. Weather has hit you harder. Absorb 10 damage.", { a: "quick", n: "1/short", me: "shielded 2 10", tags: "strength" });
passive("sp_banked_coals", "Banked Coals", "Resist fire, and 2 damage back to whoever hits you. You run warm.", { resist: ["fire"], thorns: 2 }, "fire light");
heal("sp_tide_returns", "The Tide Returns", "Quick. A small heal, and 3 HP a turn for 3 turns.", { a: "quick", n: "1/short", heal: "1d4", up: "5:2d4 9:4d4", me: "regen 3 3", tags: "heal nature" });
passive("sp_cold_water_born", "Cold Water Born", "Resist cold, and advantage on athletics. You find most baths too warm.", { resist: ["cold"], skillAdv: ["athletics"] }, "cold");
passive("sp_all_thorns", "All Thorns", "3 damage back to whoever hits you. Hugs require planning.", { thorns: 3 }, "nature");
passive("sp_moon_quiet", "Moon Quiet", "Resist mind and radiant damage. The moon told you not to worry.", { resist: ["mind", "radiant"] }, "mind light");
debuff("sp_silver_hush", "Silver Hush", "Quick. Moonlight in the eyes: a foe is weakened for 2 turns on a failed save.", { a: "quick", n: "1/short", save: "wis:wis", foe: "weakened 2", tags: "light charm" });
passive("sp_brass_bones", "Brass Bones", "+1 AC, immune to poison. Oil weekly. Never explain the ticking.", { ac: 1, immune: ["poison"] }, "craft");
passive("sp_perfect_mimic", "Perfect Mimic", "Advantage on deception and perception. You do a very good door hinge.", { skillAdv: ["deception", "perception"] }, "illusion music");
debuff("sp_murder_of_one", "Murder of One", "Quick. Your cousins point out a foe, loudly. Marked for 3 turns.", { a: "quick", n: "1/short", foe: "marked 3", tags: "beast fear" });
guard("sp_foxfire", "Foxfire", "Quick. A blue flame stands where you stood. Hidden, and absorb 4 damage.", { a: "quick", n: "1/short", me: "hidden 2, shielded 2 4", tags: "illusion fire charm" });
passive("sp_slow_stone", "Slow Stone", "Resist pierce damage, and +1 to saves. Arrows feel like opinions.", { resist: ["pierce"], saves: 1 }, "strength");
spell("sp_small_starfall", "Small Starfall", "Quick. A star the size of a plum. Radiant damage, half on a save.", { a: "quick", n: "1/short", save: "dex:wis", dmg: "2d6 radiant", half: true, up: "5:4d6 9:6d6", tags: "light" });
passive("sp_wish_residue", "Wish Residue", "+1 initiative, and advantage on persuasion. People tell you their wishes.", { initiative: 1, skillAdv: ["persuasion"] }, "charm light");
passive("sp_room_for_shadow", "Room for Shadow", "Resist shadow damage, and advantage on arcana. There is space in there.", { resist: ["shadow"], skillAdv: ["arcana"] }, "shadow");
spell("sp_borrow_warmth", "Borrow Warmth", "Quick. Shadow damage to a foe, and a small heal for you.", { a: "quick", n: "1/short", save: "con:cha", dmg: "1d6 shadow", half: true, heal: "1d6", up: "5:2d6 9:3d6", tags: "shadow heal" });

export default ABILITIES;
