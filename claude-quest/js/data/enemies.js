// Enemies by id. Pure data.
// Every move is shown to the player one turn before it lands, so `text` is a warning, written to be answered:
// heavy blows want a guard, long charges want a stun, shields and hiding want a wait or a burst.
// `mv` and `foe` only fill in defaults, so the exported objects always carry every contract field.

const mv = (id, name, text, o) => ({
  id, name, text, weight: 3, type: "attack", dice: null, dmgType: null, hits: 1, all: false,
  save: null, half: false, apply: [], summon: null, when: "always", cooldown: 0, ...o
});

const foe = (o) => ({
  size: "medium", init: 1, resist: [], vulnerable: [], immune: [], boss: false, gold: [0, 0], loot: [], ...o
});

const you = (cond, turns, value) => (value === undefined
  ? { to: "target", cond, turns } : { to: "target", cond, turns, value });
const self = (cond, turns, value) => (value === undefined
  ? { to: "self", cond, turns } : { to: "self", cond, turns, value });

const list = [

  // ---------------------------------------------------------------- roads and town

  foe({
    id: "ash_wolf", name: "Ash Wolf", level: 1, hp: 15, ac: 12, atk: 4, dc: 11, init: 3,
    art: "wolf", tint: "#8d8782", resist: ["fire"], vulnerable: ["cold"], xp: 30, gold: [0, 3],
    text: "It grew up in a burned forest and never got the smoke out of its coat. It hunts warm things because it misses being one.",
    loot: [{ id: "ash_pelt", chance: 0.6 }],
    moves: [
      mv("bite", "Low Bite", "Its shoulders drop. It has picked out your left ankle and is being quite open about it.",
        { weight: 5, dice: "1d6+2", dmgType: "pierce" }),
      mv("shake", "Shake the Coat", "It bristles and plants its feet. All that ash is about to come off at once, at eye height.",
        { weight: 3, type: "save", save: "con", dice: "1d4+1", dmgType: "fire", half: true, apply: [you("marked", 2)], cooldown: 2 }),
      mv("lunge", "Desperate Lunge", "It has stopped circling. One long run, straight at your chest, and nothing held back.",
        { weight: 4, dice: "2d6", dmgType: "pierce", when: "bloodied", cooldown: 1 })
    ]
  }),

  foe({
    id: "road_bandit", name: "Road Bandit", level: 1, hp: 14, ac: 12, atk: 3, dc: 11, init: 2,
    art: "bandit", tint: "#7a5a3c", vulnerable: ["mind"], xp: 30, gold: [6, 14],
    text: "Third week on the job. The mask was knitted by someone who loves them, and it itches.",
    loot: [{ id: "dagger", chance: 0.12 }, { id: "bent_nail", chance: 0.35 }, { id: "healing_potion", chance: 0.12 }],
    moves: [
      mv("slash", "Practised Slash", "The bandit's lips move. They are counting the steps of a swing somebody taught them this morning.",
        { weight: 5, dice: "1d6+2", dmgType: "slash" }),
      mv("dirt", "Pocket Sand", "One hand has gone into a coat pocket. Nobody keeps anything good in that pocket.",
        { weight: 2, type: "save", save: "dex", apply: [you("marked", 2)], cooldown: 3 }),
      mv("nerve", "Second Thoughts", "They glance at the road behind them. If you give them a breath, they will talk themselves back into this.",
        { weight: 3, type: "buff", apply: [self("shielded", 2, 5)], when: "bloodied", cooldown: 3 })
    ]
  }),

  foe({
    id: "bandit_captain", name: "Bandit Captain", level: 2, hp: 25, ac: 13, atk: 4, dc: 12, init: 3,
    art: "bandit", tint: "#9a3b32", resist: ["mind"], vulnerable: ["shadow"], xp: 50, gold: [14, 28],
    text: "Runs the crew like a small business, with a rota. Sleeps with a lamp lit and will fire anyone who mentions it.",
    loot: [{ id: "iron_sword", chance: 0.18 }, { id: "smoke_vial", chance: 0.2 }, { id: "old_coin", chance: 0.4 }],
    moves: [
      mv("cut", "Two-Handed Cut", "The captain sets both hands on the hilt and breathes out. A tidy, expensive sort of swing is coming.",
        { weight: 4, dice: "2d6", dmgType: "slash" }),
      mv("pommel", "Pommel to the Jaw", "The sword turns hilt first. This one is meant to ring your ears. Keep your guard up or lose your footing.",
        { weight: 2, type: "save", save: "con", dice: "1d6", dmgType: "blunt", apply: [you("stunned", 1)], cooldown: 4 }),
      mv("whistle", "Whistle for Help", "Two fingers go to the captain's mouth. Someone in the hedge is about to be on the clock.",
        { weight: 2, type: "summon", summon: "road_bandit", cooldown: 6, when: "bloodied" }),
      mv("size_up", "Size You Up", "The captain circles and reads your stance out loud, as though dictating a letter.",
        { weight: 5, type: "buff", apply: [self("blessed", 3)], when: "first" })
    ]
  }),

  foe({
    id: "crow_swarm", name: "Crow Parliament", level: 1, hp: 10, ac: 12, atk: 3, dc: 11, init: 4,
    art: "swarm", tint: "#2e3140", resist: ["pierce"], vulnerable: ["fire", "thunder"], xp: 22, gold: [2, 9],
    text: "Forty birds and one opinion. They like shiny things and have noticed that you have buttons.",
    loot: [{ id: "old_coin", chance: 0.35 }, { id: "bent_nail", chance: 0.5 }],
    moves: [
      mv("peck", "Many Beaks", "They tilt their heads the same way at the same moment. Expect a lot of small complaints.",
        { weight: 5, dice: "1d3", dmgType: "pierce", hits: 2 }),
      mv("mob", "Darken the Air", "The flock lifts and closes overhead like a lid. You will not see much through that.",
        { weight: 2, type: "save", save: "wis", dice: "1d4", dmgType: "slash", apply: [you("frightened", 2)], cooldown: 3 })
    ]
  }),

  foe({
    id: "grave_rat", name: "Grave Rat", level: 1, hp: 11, ac: 12, atk: 3, dc: 11, init: 3, size: "small",
    art: "beast", tint: "#6b5b57", resist: ["poison"], vulnerable: ["radiant"], xp: 22, gold: [0, 6],
    text: "The size of a terrier. Wears somebody's wedding ring on one toe and would rather not discuss it.",
    loot: [{ id: "old_coin", chance: 0.3 }, { id: "bent_nail", chance: 0.3 }],
    moves: [
      mv("gnaw", "Gnaw", "It shows you its teeth, which are orange, and its plan, which is your boot.",
        { weight: 5, dice: "1d4+1", dmgType: "pierce" }),
      mv("filth", "Filthy Bite", "It licks something off its paw first. A bite from that mouth will not stay clean.",
        { weight: 3, type: "save", save: "con", dice: "1d4", dmgType: "poison", apply: [you("poisoned", 2)], cooldown: 3 })
    ]
  }),

  foe({
    id: "hedge_witch", name: "Hedge Witch", level: 3, hp: 26, ac: 12, atk: 5, dc: 13, init: 2,
    art: "mage", tint: "#5f7a45", resist: ["poison"], vulnerable: ["blunt"], xp: 65, gold: [12, 26],
    text: "Has lost four gardens to other people's goats. You are standing on the fifth.",
    loot: [{ id: "antidote", chance: 0.3 }, { id: "healing_potion", chance: 0.25 }, { id: "scroll_of_mending", chance: 0.08 }],
    moves: [
      mv("thorn", "Thorn Dart", "She snaps a thorn from her sleeve and whispers your measurements to it.",
        { weight: 4, dice: "2d6+2", dmgType: "pierce" }),
      mv("hex", "Kettle Hex", "She is stirring the air with one finger. Whatever comes to the boil will take the strength out of your arms.",
        { weight: 3, type: "save", save: "wis", dice: "1d8", dmgType: "shadow", apply: [you("weakened", 2)], cooldown: 3 }),
      mv("roots", "Call the Hedge", "The ground beneath you creaks like a chair. Roots are coming up. Do not plan on being quick.",
        { weight: 2, type: "save", save: "str", dice: "1d8", dmgType: "pierce", half: true, apply: [you("slowed", 2)], cooldown: 3 }),
      mv("poultice", "Sour Poultice", "She fishes a jar from her apron and unscrews the lid. Hit her now, or pay for it twice.",
        { weight: 5, type: "heal", dice: "2d6+2", when: "bloodied", cooldown: 4 })
    ]
  }),

  foe({
    id: "oath_shade", name: "Oath Shade", level: 3, hp: 24, ac: 13, atk: 5, dc: 13, init: 3,
    art: "wraith", tint: "#7d8fb3", resist: ["slash", "pierce", "shadow"], vulnerable: ["radiant", "force"], immune: ["poison"],
    xp: 65, gold: [4, 14],
    text: "What is left when a promise outlives the person who made it. It is still trying to be kept.",
    loot: [{ id: "old_coin", chance: 0.3 }, { id: "binding_thread", chance: 0.04 }],
    moves: [
      mv("reach", "Cold Handshake", "It holds out a hand to seal the bargain. The hand is aimed at your heart.",
        { weight: 4, dice: "2d6+2", dmgType: "cold" }),
      mv("remind", "You Said You Would", "It takes a breath it does not need. It is going to remind you of something, in a voice you nearly know.",
        { weight: 3, type: "save", save: "wis", dice: "1d10", dmgType: "mind", half: true, apply: [you("frightened", 2)], cooldown: 2 }),
      mv("thin", "Go Thin", "Its edges are coming loose. In a moment there will be very little there to hit.",
        { weight: 2, type: "buff", apply: [self("hidden", 2)], cooldown: 4 })
    ]
  }),

  foe({
    id: "brand_hunter", name: "Brand Hunter", level: 3, hp: 28, ac: 14, atk: 5, dc: 12, init: 3,
    art: "knight", tint: "#5a6472", resist: ["force"], vulnerable: ["bolt"], xp: 60, gold: [12, 26],
    text: "Paid by the brand, returned with or without the person around it. Has excellent boots and does not ask questions.",
    loot: [{ id: "hunters_writ", chance: 0.5 }, { id: "healing_potion", chance: 0.2 }, { id: "chain", chance: 0.06 }],
    moves: [
      mv("bolt", "Crossbow, Centre Mass", "The hunter kneels, braces and sights along the stock at the mark on your chest.",
        { weight: 4, dice: "2d6+2", dmgType: "pierce" }),
      mv("reader", "Hold Up the Reader", "A brass dial comes out. Its needle swings round to you and stays. The next shot will know where you are.",
        { weight: 3, type: "save", save: "dex", apply: [you("marked", 3)], cooldown: 4 }),
      mv("null_chain", "Null Chain", "The hunter unwinds a dull grey chain. Your brand goes quiet, the way a dog does.",
        { weight: 2, type: "save", save: "str", dice: "1d8+1", dmgType: "force", half: true, apply: [you("weakened", 2)], cooldown: 3 })
    ]
  }),

  foe({
    id: "brand_hunter_elite", name: "Senior Brand Hunter", level: 6, hp: 54, ac: 15, atk: 6, dc: 14, init: 4,
    art: "knight", tint: "#394150", resist: ["force", "mind"], vulnerable: ["bolt"], xp: 120, gold: [26, 48],
    text: "Nineteen brands on the belt and a small notebook of names. Remembers every one. Sleeps badly and shoots very well.",
    loot: [{ id: "hunters_writ", chance: 0.8 }, { id: "greater_healing_potion", chance: 0.25 }, { id: "brass_compass", chance: 0.08 }],
    moves: [
      mv("twin", "Two Bolts, One Breath", "Two bolts slide into two grooves. The second is for wherever you dodge to.",
        { weight: 4, dice: "1d10+2", dmgType: "pierce", hits: 2 }),
      mv("hook", "Cut the Stride", "A hooked blade drops low, level with the back of your knee.",
        { weight: 3, dice: "2d8+3", dmgType: "slash", apply: [you("slowed", 2)], cooldown: 2 }),
      mv("severance", "Severance Rod", "The hunter breaks the seal on a black rod and begins, unhurriedly, to count to three. Stop the count or brace.",
        { weight: 3, type: "save", save: "con", dice: "4d8", dmgType: "force", half: true, apply: [you("weakened", 1)], cooldown: 4 }),
      mv("discipline", "Close the Visor", "The visor shuts with a click. Whatever you were about to say, the hunter has heard it nineteen times.",
        { weight: 4, type: "buff", apply: [self("shielded", 3, 16)], when: "bloodied", cooldown: 5 })
    ]
  }),

  foe({
    id: "toll_ogre", name: "Toll Ogre", level: 4, hp: 44, ac: 12, atk: 5, dc: 13, init: -1, size: "large",
    art: "beast", tint: "#8a7f55", resist: ["blunt"], vulnerable: ["mind"], xp: 75, gold: [18, 38],
    text: "Inherited the bridge from an uncle. Exact change only. The sign says so, and the ogre is very proud of the sign.",
    loot: [{ id: "old_coin", chance: 0.8 }, { id: "warhammer", chance: 0.08 }, { id: "greater_healing_potion", chance: 0.08 }],
    moves: [
      mv("club", "The Usual Fee", "The ogre lifts half a bridge post in one hand and does the sum with the other.",
        { weight: 4, dice: "2d8+2", dmgType: "blunt" }),
      mv("slam", "Late Penalty", "Both arms go up, post and all. It is slow, it is enormous, and it is coming straight down.",
        { weight: 3, type: "save", save: "dex", dice: "3d8", dmgType: "blunt", half: true, apply: [you("slowed", 1)], cooldown: 3 }),
      mv("shake_down", "Turn Out the Pockets", "A hand the size of a door reaches for your collar. It means to hold you upside down until you jingle.",
        { weight: 2, type: "save", save: "str", dice: "1d8", dmgType: "blunt", apply: [you("marked", 2)], cooldown: 3 })
    ]
  }),

  foe({
    id: "bog_lurker", name: "Bog Lurker", level: 3, hp: 34, ac: 12, atk: 4, dc: 12, init: 0, size: "large",
    art: "tree", tint: "#55624a", resist: ["poison", "blunt"], vulnerable: ["fire"], xp: 60, gold: [6, 20],
    text: "A drowned willow that learned patience and then learned appetite. There are boots in its branches, all left feet.",
    loot: [{ id: "antidote", chance: 0.25 }, { id: "old_coin", chance: 0.4 }, { id: "binding_thread", chance: 0.03 }],
    moves: [
      mv("lash", "Whip Branch", "A long branch draws back, and back, and the whole trunk leans to follow it.",
        { weight: 4, dice: "2d6+2", dmgType: "slash" }),
      mv("grasp", "Root Grasp", "Bubbles rise in a ring around your feet. The ring is getting smaller.",
        { weight: 3, type: "save", save: "str", dice: "1d10", dmgType: "blunt", half: true, apply: [you("slowed", 2)], cooldown: 3 }),
      mv("drink", "Drink the Mud", "It stops moving and its roots begin to pulse. It is drinking its wounds shut. Fire would spoil that.",
        { weight: 4, type: "buff", apply: [self("regen", 3, 5)], when: "bloodied", cooldown: 5 })
    ]
  }),

  // ---------------------------------------------------------------- cinder

  foe({
    id: "slag_imp", name: "Slag Imp", level: 2, hp: 17, ac: 13, atk: 4, dc: 12, init: 4, size: "small",
    art: "imp", tint: "#d9622b", vulnerable: ["cold"], immune: ["fire"], xp: 38, gold: [3, 10],
    text: "Knocked off the lip of a crucible and offended about it ever since. Giggles when it is nervous.",
    loot: [{ id: "slag_glass", chance: 0.5 }, { id: "bent_nail", chance: 0.5 }, { id: "fire_flask", chance: 0.12 }],
    moves: [
      mv("flick", "Flick Slag", "It scoops a handful of its own stomach and winds up like a child with a snowball.",
        { weight: 4, dice: "1d6+2", dmgType: "fire" }),
      mv("cling", "Hug", "Its arms open wide. It is glowing. It would like a hug, and you would not.",
        { weight: 3, type: "save", save: "dex", dice: "1d6", dmgType: "fire", half: true, apply: [you("burning", 2)], cooldown: 3 }),
      mv("pop", "Overheat", "It has stopped giggling and started to whistle, like a kettle that means it. Put it out or stand well back.",
        { weight: 6, type: "save", save: "dex", dice: "3d6", dmgType: "fire", half: true, when: "bloodied", cooldown: 3 })
    ]
  }),

  foe({
    id: "cinder_hound", name: "Cinder Hound", level: 3, hp: 28, ac: 13, atk: 5, dc: 12, init: 4,
    art: "wolf", tint: "#c2451e", vulnerable: ["cold"], immune: ["fire"], xp: 60, gold: [2, 10],
    text: "Bred to guard the furnaces. Its handler was laid off last winter. It still brings the shift whistle to people.",
    loot: [{ id: "ash_pelt", chance: 0.5 }, { id: "slag_glass", chance: 0.3 }],
    moves: [
      mv("bite", "Branding Bite", "Its jaws open and the heat gets to you first.",
        { weight: 4, dice: "2d6+2", dmgType: "fire" }),
      mv("breath", "Bellows Breath", "Its ribs swell and the coals in its throat go from red to white. Do not be in front of that.",
        { weight: 3, type: "save", save: "dex", dice: "2d8", dmgType: "fire", half: true, apply: [you("burning", 2)], cooldown: 3 }),
      mv("circle", "Run the Ring", "It breaks into a loop around you, faster each lap, drawing a bright line in the floor.",
        { weight: 2, type: "buff", apply: [self("blessed", 2), self("shielded", 2, 6)], cooldown: 4 })
    ]
  }),

  foe({
    id: "furnace_guard", name: "Furnace Guard", level: 3, hp: 30, ac: 15, atk: 4, dc: 12, init: 0,
    art: "knight", tint: "#8c5a3a", resist: ["fire", "slash"], vulnerable: ["cold", "bolt"], xp: 60, gold: [10, 22],
    text: "Full plate, in a foundry, for eleven hours. Took the job for the pension and is starting to do the arithmetic.",
    loot: [{ id: "healing_potion", chance: 0.2 }, { id: "scale", chance: 0.05 }, { id: "slag_glass", chance: 0.25 }],
    moves: [
      mv("halberd", "Tired Halberd", "The halberd comes up slowly. Gravity will be doing most of the work on the way down.",
        { weight: 4, dice: "1d10+3", dmgType: "slash" }),
      mv("shield_wall", "Hold the Line", "The guard plants a tower shield and settles in behind it. Save your best for when it drops.",
        { weight: 2, type: "buff", apply: [self("shielded", 2, 12)], cooldown: 4 }),
      mv("shove", "Hot Plate Shove", "The breastplate is cherry red. The guard lowers a shoulder and points it at you.",
        { weight: 3, type: "save", save: "str", dice: "2d6", dmgType: "fire", half: true, apply: [you("slowed", 1)], cooldown: 2 })
    ]
  }),

  foe({
    id: "strike_breaker", name: "Strike Breaker", level: 3, hp: 29, ac: 12, atk: 5, dc: 12, init: 2,
    art: "bandit", tint: "#4d4a45", resist: ["blunt"], vulnerable: ["mind"], xp: 60, gold: [14, 28],
    text: "Two silver a day and lunch. Grew up four streets from the people on the other side of the gate, and will not look at them.",
    loot: [{ id: "mace", chance: 0.12 }, { id: "courage_draught", chance: 0.15 }, { id: "healing_potion", chance: 0.15 }],
    moves: [
      mv("cudgel", "Cudgel", "The cudgel taps a palm twice. The third one is yours.",
        { weight: 4, dice: "2d6+2", dmgType: "blunt" }),
      mv("knee", "Go for the Knee", "The breaker's eyes flick down to your leg and away again. Terrible poker face.",
        { weight: 3, type: "save", save: "dex", dice: "1d8+1", dmgType: "blunt", apply: [you("slowed", 2)], cooldown: 3 }),
      mv("double", "Time and a Half", "Bleeding now, and swinging harder to make it worth the money. Two blows, close together.",
        { weight: 4, dice: "1d6+3", dmgType: "blunt", hits: 2, when: "bloodied", cooldown: 1 })
    ]
  }),

  foe({
    id: "foundry_golem", name: "Foundry Golem", level: 5, hp: 50, ac: 15, atk: 6, dc: 13, init: -2, size: "large",
    art: "golem", tint: "#6f4a3a", resist: ["fire", "slash", "pierce"], vulnerable: ["thunder", "cold"], immune: ["poison"],
    xp: 100, gold: [10, 26],
    text: "Built to carry ladles of iron and told to keep things moving. You are one of the things. It bears you no ill will at all.",
    loot: [{ id: "slag_glass", chance: 0.8 }, { id: "bent_nail", chance: 0.9 }, { id: "warhammer", chance: 0.06 }],
    moves: [
      mv("swing", "Conveyor Arm", "One arm swings out to the end of its track. It always comes back the same way, at the same height.",
        { weight: 4, dice: "2d8+3", dmgType: "blunt" }),
      mv("fists", "Both Fists", "The golem raises both fists and its joints lock with a clang. Guard, or knock something loose before it falls.",
        { weight: 3, type: "save", save: "dex", dice: "4d8", dmgType: "blunt", half: true, apply: [you("stunned", 1)], cooldown: 4 }),
      mv("vent", "Vent Steam", "Every rivet on its back begins to hiss. The air near it is about to be the wrong place for a face.",
        { weight: 3, type: "save", save: "con", dice: "2d8", dmgType: "fire", half: true, apply: [you("burning", 2)], cooldown: 3 })
    ]
  }),

  foe({
    id: "molten_ooze", name: "Molten Ooze", level: 4, hp: 42, ac: 11, atk: 5, dc: 13, init: -2, size: "large",
    art: "ooze", tint: "#e8792c", resist: ["slash", "acid"], vulnerable: ["cold"], immune: ["fire", "poison"], xp: 75, gold: [6, 24],
    text: "A pour that nobody was watching. It has swallowed a wheelbarrow, a lunch pail and, you hope, no one's hand.",
    loot: [{ id: "slag_glass", chance: 0.7 }, { id: "old_coin", chance: 0.4 }, { id: "fire_flask", chance: 0.2 }],
    moves: [
      mv("slap", "Slow Slap", "A limb the size of a mattress peels off the floor and leans in your direction.",
        { weight: 4, dice: "2d8+1", dmgType: "fire" }),
      mv("spread", "Spread Out", "It goes flat and wide, and the floor starts to shine. Soon there will be fewer places to stand.",
        { weight: 3, type: "save", save: "dex", dice: "2d6", dmgType: "fire", half: true, apply: [you("burning", 3)], cooldown: 3 }),
      mv("crust", "Grow a Crust", "Its skin darkens and creaks as it cools. That shell will take some breaking. Cold makes it brittle.",
        { weight: 2, type: "buff", apply: [self("shielded", 3, 14)], cooldown: 4 }),
      mv("bud", "Bud", "A lump on its side has grown a pair of eyes, and the eyes have found you.",
        { weight: 3, type: "summon", summon: "slag_imp", when: "bloodied", cooldown: 9 })
    ]
  }),

  foe({
    id: "overseer_vast", name: "Overseer Vast", level: 6, hp: 150, ac: 15, atk: 7, dc: 14, init: 1, size: "large",
    art: "knight", tint: "#b5852f", resist: ["fire", "blunt"], vulnerable: ["bolt", "cold"], boss: true, xp: 420, gold: [90, 130],
    text: "Strapped into a brass walking-frame built for lifting engines. Has a pocket watch in each hand of it. Keeps saying the word 'productivity' as if it were a person who had been hurt.",
    loot: [{ id: "slagmail", chance: 1 }, { id: "greater_healing_potion", chance: 0.6 }],
    moves: [
      mv("press", "Drop Press", "The frame's right arm ratchets up, one tooth at a time. When the ticking stops, it falls.",
        { weight: 4, dice: "3d8+4", dmgType: "blunt" }),
      mv("dock", "Dock Your Pay", "The Overseer licks a pencil and opens the ledger to your name. You feel your arms get heavier as the line is written.",
        { weight: 3, type: "save", save: "wis", dice: "2d8", dmgType: "mind", half: true, apply: [you("weakened", 2)], cooldown: 3 }),
      mv("flue", "Open the Flue", "A chain is pulled. Somewhere above you a hatch squeals, and the whole ceiling takes a breath. Guard now.",
        { weight: 3, type: "save", save: "dex", dice: "5d8", dmgType: "fire", half: true, apply: [you("burning", 2)], cooldown: 4 }),
      mv("shift", "Call the Next Shift", "The Overseer blows a brass whistle at the stairs. Boots answer it, though not quickly.",
        { weight: 3, type: "summon", summon: "furnace_guard", cooldown: 6 }),
      mv("overtime", "Mandatory Overtime", "The frame's safety valve is being tied down with a necktie. Everything on it starts to shake. Burst it before it settles.",
        { weight: 6, type: "buff", apply: [self("shielded", 3, 24), self("blessed", 3)], when: "bloodied", cooldown: 5 }),
      mv("severance", "Severance", "Both arms spread to their full reach. The Overseer says, quite formally, that your services are no longer required.",
        { weight: 4, dice: "2d10+3", dmgType: "slash", hits: 2, when: "bloodied", cooldown: 3 })
    ]
  }),

  foe({
    id: "wrath_of_cinder", name: "The Wrath of Cinder", level: 7, hp: 172, ac: 14, atk: 7, dc: 15, init: 4, size: "huge",
    art: "drake", tint: "#ff5a1f", resist: ["slash", "pierce"], vulnerable: ["cold", "mind"], immune: ["fire", "poison"],
    boss: true, xp: 480, gold: [60, 100],
    text: "Forty years of swallowed words, set alight. It took the shape of the drake on the foundry's crest because that was the last thing everyone looked at before they went in. It is right about so much.",
    loot: [{ id: "ember_blade", chance: 1 }, { id: "greater_healing_potion", chance: 0.5 }],
    moves: [
      mv("rake", "Righteous Claw", "It rears, and for a second its claws look exactly like picket signs.",
        { weight: 4, dice: "4d8+2", dmgType: "fire" }),
      mv("grievance", "Read the Grievances", "It opens its mouth and forty years of names begin to come out. You will want to agree. Hold on to yourself.",
        { weight: 3, type: "save", save: "wis", dice: "3d8", dmgType: "mind", half: true, apply: [you("marked", 3)], cooldown: 3 }),
      mv("inhale", "Take the Air", "The flames all lean toward it. Your next breath comes up empty. It is feeding, and it stops if you make it stop.",
        { weight: 3, type: "heal", dice: "4d8", cooldown: 5 }),
      mv("white_heat", "White Heat", "It goes silent and the red goes out of it. White is worse. Get behind something, or be something people get behind.",
        { weight: 4, type: "save", save: "dex", dice: "6d8", dmgType: "fire", half: true, apply: [you("burning", 3)], cooldown: 4 }),
      mv("everyone", "Everyone Who Ever", "It is not looking at you any more. It is looking at everyone who ever did this, and you are standing where they stood.",
        { weight: 5, dice: "2d8+1", dmgType: "fire", hits: 3, when: "bloodied", cooldown: 3 })
    ]
  }),

  // ---------------------------------------------------------------- drowned

  foe({
    id: "drowned_pilgrim", name: "Drowned Pilgrim", level: 2, hp: 21, ac: 11, atk: 4, dc: 12, init: -1,
    art: "drowned", tint: "#5d8a8c", resist: ["cold"], vulnerable: ["bolt", "radiant"], immune: ["poison"], xp: 42, gold: [4, 14],
    text: "Still has the hymnal open at the right page. Apologises for the state of its hands before it uses them.",
    loot: [{ id: "wet_hymnal", chance: 0.6 }, { id: "old_coin", chance: 0.3 }],
    moves: [
      mv("grip", "Sign of Peace", "It holds out both hands for the greeting. If you let it take yours it will not be able to let go.",
        { weight: 4, dice: "2d6", dmgType: "cold" }),
      mv("cough", "Cough Up the Lake", "Its chest fills and its cheeks swell. There is a good deal of lake in there.",
        { weight: 3, type: "save", save: "con", dice: "1d8", dmgType: "cold", half: true, apply: [you("slowed", 1)], cooldown: 2 }),
      mv("amen", "Join In", "It starts the verse and looks at you, waiting for your part. The waiting is the dangerous bit.",
        { weight: 2, type: "save", save: "wis", dice: "1d4", dmgType: "mind", apply: [you("frightened", 2)], cooldown: 4 })
    ]
  }),

  foe({
    id: "lake_eel", name: "Lantern Eel", level: 3, hp: 27, ac: 13, atk: 5, dc: 12, init: 4, size: "large",
    art: "serpent", tint: "#3f7f9e", resist: ["cold"], vulnerable: ["slash"], immune: ["bolt"], xp: 60, gold: [0, 8],
    text: "Lights the drowned streets at night and does not charge for it. Everything else about it is a problem.",
    loot: [{ id: "eel_oil", chance: 0.6 }, { id: "old_coin", chance: 0.2 }],
    moves: [
      mv("snap", "Snap", "It hangs quite still in the water. Things that long are never still for a good reason.",
        { weight: 4, dice: "2d6+2", dmgType: "pierce" }),
      mv("discharge", "Discharge", "The lights along its side go out one by one, from the tail up. When they reach the head, be guarded.",
        { weight: 3, type: "save", save: "con", dice: "2d10", dmgType: "bolt", half: true, apply: [you("stunned", 1)], cooldown: 4 }),
      mv("coil", "Slip into the Dark", "It turns side on and becomes a line, and then a doubt.",
        { weight: 2, type: "buff", apply: [self("hidden", 2)], cooldown: 4 })
    ]
  }),

  foe({
    id: "bell_wraith", name: "Bell Wraith", level: 4, hp: 34, ac: 13, atk: 5, dc: 13, init: 2,
    art: "wraith", tint: "#8fb0a6", resist: ["slash", "pierce"], vulnerable: ["force", "radiant"], immune: ["thunder", "poison"],
    xp: 80, gold: [6, 18],
    text: "The ringer of Saint Orrin's. The bell went down first and the ringer followed the rope. Has not missed an hour since.",
    loot: [{ id: "wet_hymnal", chance: 0.4 }, { id: "scroll_of_light", chance: 0.1 }],
    moves: [
      mv("rope", "Rope's End", "It loops the bell rope round one fist and lets the knotted end swing.",
        { weight: 4, dice: "2d8+1", dmgType: "blunt" }),
      mv("toll", "Toll the Hour", "It reaches up for a rope that hangs from nothing, and pulls. Count with it. The note lands on the last stroke.",
        { weight: 3, type: "save", save: "con", dice: "3d8", dmgType: "thunder", half: true, apply: [you("stunned", 1)], cooldown: 4 }),
      mv("name", "Ring for You", "It is ringing the changes for a funeral and has stopped to ask how you spell your name.",
        { weight: 3, type: "save", save: "wis", dice: "1d10", dmgType: "shadow", apply: [you("frightened", 2)], cooldown: 3 })
    ]
  }),

  foe({
    id: "silt_spider", name: "Silt Spider", level: 3, hp: 27, ac: 13, atk: 5, dc: 12, init: 4,
    art: "spider", tint: "#7c6a52", resist: ["poison"], vulnerable: ["fire"], xp: 60, gold: [2, 12],
    text: "Builds its webs out of drowned washing lines. Has a favourite shirt.",
    loot: [{ id: "antidote", chance: 0.35 }, { id: "binding_thread", chance: 0.04 }],
    moves: [
      mv("fang", "Fang", "It taps the ground with one foreleg, feeling for your heartbeat, and finds it.",
        { weight: 4, type: "attack", dice: "1d10+2", dmgType: "pierce", apply: [you("poisoned", 2)] }),
      mv("line", "Throw a Line", "It turns its back on you. In a spider this is not rudeness. Mind the thread.",
        { weight: 3, type: "save", save: "dex", dice: "1d6", dmgType: "blunt", apply: [you("slowed", 2)], cooldown: 3 }),
      mv("bury", "Fold into the Mud", "Its legs tuck in, two by two, and the mud closes over it. You have one turn to do something about that.",
        { weight: 3, type: "buff", apply: [self("hidden", 2)], cooldown: 3 })
    ]
  }),

  foe({
    id: "choir_of_the_drowned", name: "Choir of the Drowned", level: 5, hp: 48, ac: 12, atk: 5, dc: 14, init: 0, size: "large",
    art: "drowned", tint: "#6b86a8", resist: ["cold", "pierce"], vulnerable: ["thunder", "radiant"], immune: ["poison"], xp: 95, gold: [10, 24],
    text: "Nine voices in one tangle of robes. The altos have been flat for ninety years, and nobody has had the heart to say.",
    loot: [{ id: "wet_hymnal", chance: 0.9 }, { id: "candle_of_orrin", chance: 0.08 }, { id: "healing_potion", chance: 0.25 }],
    moves: [
      mv("hands", "Processional", "They come up the aisle toward you in step. There is no room in the aisle for you.",
        { weight: 4, dice: "1d8+2", dmgType: "cold", hits: 2 }),
      mv("requiem", "Requiem", "Nine mouths open together. No sound yet. They are breathing in, and one loud interruption would ruin the entry.",
        { weight: 3, type: "save", save: "wis", dice: "4d8", dmgType: "mind", half: true, apply: [you("weakened", 2)], cooldown: 4 }),
      mv("mend", "Carry the Tune", "One voice falters and the others lean in to cover for it. They are singing each other back together.",
        { weight: 3, type: "heal", dice: "3d6", when: "bloodied", cooldown: 3 })
    ]
  }),

  foe({
    id: "reed_serpent", name: "Reed Serpent", level: 4, hp: 37, ac: 13, atk: 5, dc: 13, init: 3, size: "large",
    art: "serpent", tint: "#7b9a4a", resist: ["poison"], vulnerable: ["fire", "slash"], xp: 75, gold: [2, 12],
    text: "From the bank it is a reed bed. The reed bed is breathing.",
    loot: [{ id: "antidote", chance: 0.4 }, { id: "eel_oil", chance: 0.2 }, { id: "spear", chance: 0.1 }],
    moves: [
      mv("strike", "Strike", "Its head draws back into an S. The S is getting tighter.",
        { weight: 4, dice: "2d6+3", dmgType: "pierce" }),
      mv("venom", "Bank the Venom", "Its throat swells and a green drop forms on each fang. It is going to spit, and it does not miss reeds or people.",
        { weight: 3, type: "save", save: "con", dice: "2d6", dmgType: "poison", half: true, apply: [you("poisoned", 3)], cooldown: 3 }),
      mv("constrict", "Constrict", "There is a loop of it behind you. There is another beside you. Step out now or be hugged.",
        { weight: 3, type: "save", save: "str", dice: "3d6", dmgType: "blunt", half: true, apply: [you("slowed", 2)], cooldown: 3 })
    ]
  }),

  foe({
    id: "the_unburied", name: "The Unburied", level: 6, hp: 152, ac: 13, atk: 6, dc: 14, init: -1, size: "large",
    art: "drowned", tint: "#3d6670", resist: ["cold", "shadow"], vulnerable: ["radiant", "fire"], immune: ["poison"],
    boss: true, xp: 420, gold: [70, 110],
    text: "Everyone the town could not bear to bury, holding on to each other so tightly that they have become one thing. It is wearing eleven wedding rings. It thinks you have come to take one.",
    loot: [{ id: "diving_mantle", chance: 1 }, { id: "greater_healing_potion", chance: 0.6 }],
    moves: [
      mv("hands", "Heavy Hands", "Four arms lift, none of them a matching pair. They have been under water a long time and they weigh what water weighs.",
        { weight: 4, dice: "3d8+4", dmgType: "blunt" }),
      mv("drag", "Drag Under", "The puddle at its feet has no bottom any more. It is reaching for your belt.",
        { weight: 3, type: "save", save: "str", dice: "2d8+2", dmgType: "cold", half: true, apply: [you("slowed", 2)], cooldown: 2 }),
      mv("call", "Call the Congregation", "It knocks on the flagstones, three slow knocks. Something under the floor knocks back.",
        { weight: 3, type: "summon", summon: "drowned_pilgrim", cooldown: 5 }),
      mv("lungs", "The Lake in Your Lungs", "It breathes in, and your own chest goes tight and cold. Brace. The next breath out is not going to be air.",
        { weight: 3, type: "save", save: "con", dice: "5d8", dmgType: "cold", half: true, apply: [you("weakened", 1)], cooldown: 4 }),
      mv("refuse", "Refuse", "It has seen its own wounds. All of its mouths say no. It is pulling itself back together, and it can be interrupted.",
        { weight: 5, type: "heal", dice: "5d8", when: "bloodied", cooldown: 5 }),
      mv("everyone", "Hold On", "Every arm opens at once. This is the thing it wanted all along. It does not know how hard it holds.",
        { weight: 4, dice: "2d8+2", dmgType: "blunt", hits: 2, apply: [you("slowed", 1)], when: "bloodied", cooldown: 2 })
    ]
  }),

  foe({
    id: "grief_tide", name: "The Grief Tide", level: 7, hp: 172, ac: 13, atk: 7, dc: 15, init: 3, size: "huge",
    art: "wraith", tint: "#2f5f9a", resist: ["cold", "slash", "blunt"], vulnerable: ["bolt", "force"], immune: ["poison"],
    boss: true, xp: 480, gold: [50, 90],
    text: "Ninety years of weeping has a weight, and a shape, and tonight it is standing up. In the crest of it there is a kitchen table, laid for one more than the family.",
    loot: [{ id: "tideglass_bow", chance: 1 }, { id: "greater_healing_potion", chance: 0.5 }],
    moves: [
      mv("breaker", "Breaker", "It climbs up out of itself, higher than the chapel roof, and the top begins to curl.",
        { weight: 4, dice: "4d8+2", dmgType: "cold" }),
      mv("undertow", "Undertow", "The water round your knees changes its mind and starts to go the other way. Your footing is next.",
        { weight: 3, type: "save", save: "str", dice: "3d8", dmgType: "cold", half: true, apply: [you("slowed", 2)], cooldown: 3 }),
      mv("voice", "The Voice You Miss", "It is trying on voices. It has found one that makes you turn round, and you do not even know whose it is.",
        { weight: 3, type: "save", save: "wis", dice: "3d8", dmgType: "mind", half: true, apply: [you("frightened", 2)], cooldown: 3 }),
      mv("slack", "Slack Water", "The surface goes flat as glass. Blows will slide off it now. Use the lull to mend, because the sea always comes back.",
        { weight: 3, type: "buff", apply: [self("warded", 1), self("blessed", 2)], cooldown: 5 }),
      mv("ninth", "The Ninth Wave", "The lake bed is showing. All of the water is up there. Everything you have for staying alive, use it.",
        { weight: 6, type: "save", save: "con", dice: "7d8", dmgType: "cold", half: true, apply: [you("weakened", 1)], when: "bloodied", cooldown: 5 })
    ]
  }),

  // ---------------------------------------------------------------- hollow

  foe({
    id: "paper_moth_swarm", name: "Paper Moths", level: 2, hp: 15, ac: 12, atk: 4, dc: 12, init: 4,
    art: "swarm", tint: "#e6dcc3", resist: ["pierce"], vulnerable: ["fire"], xp: 34, gold: [0, 6],
    text: "Folded from overdue letters. They eat vowels first. One of them has 'my dearest' on its left wing.",
    loot: [{ id: "moth_dust", chance: 0.6 }, { id: "scroll_of_light", chance: 0.05 }],
    moves: [
      mv("cuts", "Paper Cuts", "The wings turn edge on, all of them. This is going to be small, and it is going to be everywhere.",
        { weight: 5, dice: "1d4+1", dmgType: "slash", hits: 2 }),
      mv("eat_word", "Eat a Word", "They are settling around your mouth. You had a word ready. Hold on to it.",
        { weight: 3, type: "save", save: "int", dice: "1d6", dmgType: "mind", apply: [you("weakened", 1)], cooldown: 3 })
    ]
  }),

  foe({
    id: "ink_wretch", name: "Ink Wretch", level: 3, hp: 28, ac: 12, atk: 5, dc: 12, init: 2,
    art: "ooze", tint: "#23253a", resist: ["poison", "shadow"], vulnerable: ["radiant"], xp: 60, gold: [4, 16],
    text: "Everything that was ever crossed out, given legs. It keeps trying to finish its sentence and keeps thinking better of it.",
    loot: [{ id: "scroll_of_mending", chance: 0.08 }, { id: "moth_dust", chance: 0.35 }],
    moves: [
      mv("nib", "Nib", "One arm draws out long and thin and splits at the tip. It wants to make a mark.",
        { weight: 4, dice: "2d6+2", dmgType: "pierce" }),
      mv("blot", "Blot", "It swells, wobbling, like a drop that has not decided to fall. Shut your eyes when it does.",
        { weight: 3, type: "save", save: "dex", dice: "1d8", dmgType: "acid", half: true, apply: [you("marked", 2), you("poisoned", 1)], cooldown: 3 }),
      mv("redact", "Redact", "It is drawing a thick black line through the air at the height of your name.",
        { weight: 2, type: "save", save: "int", dice: "1d10", dmgType: "shadow", half: true, apply: [you("weakened", 2)], cooldown: 4 })
    ]
  }),

  foe({
    id: "index_guard", name: "Index Guard", level: 4, hp: 38, ac: 15, atk: 5, dc: 13, init: 0,
    art: "statue", tint: "#9c8a6a", resist: ["pierce", "slash"], vulnerable: ["fire", "blunt"], immune: ["mind", "poison"], xp: 80, gold: [8, 22],
    text: "A suit of card-catalogue drawers that walks its rounds. It is unfailingly courteous and has you down as Miscellaneous.",
    loot: [{ id: "bent_nail", chance: 0.4 }, { id: "moth_dust", chance: 0.3 }, { id: "scroll_of_light", chance: 0.1 }],
    moves: [
      mv("drawer", "Drawer Slam", "A drawer in its chest slides all the way out. It is long, it is oak, and it is on a spring.",
        { weight: 4, dice: "2d8+1", dmgType: "blunt" }),
      mv("classify", "Classify", "It writes a card for you, blows on the ink and looks for the right drawer. Being filed makes you easy to find.",
        { weight: 3, type: "save", save: "int", dice: "1d8", dmgType: "force", apply: [you("marked", 3)], cooldown: 4 }),
      mv("cross_ref", "Cross-Reference", "Two drawers this time. See also: ribs.",
        { weight: 3, dice: "1d8+2", dmgType: "blunt", hits: 2, cooldown: 2 })
    ]
  }),

  foe({
    id: "forgotten_self", name: "A Self You Forgot", level: 5, hp: 44, ac: 13, atk: 6, dc: 14, init: 3,
    art: "mirror", tint: "#a9a2c9", resist: ["mind", "shadow"], vulnerable: ["radiant", "thunder"], xp: 95, gold: [6, 20],
    text: "It has your hands and somebody else's opinions. It lived a whole life in your head and would like to know why you were the one who got to wake up.",
    loot: [{ id: "mirror_shard", chance: 0.1 }, { id: "healing_potion", chance: 0.3 }],
    moves: [
      mv("swing", "Your Swing, Older", "It shifts its weight exactly the way you do, half a second before you do.",
        { weight: 4, dice: "2d8+3", dmgType: "slash" }),
      mv("remember", "Do You Remember Me", "It is about to tell you a kind thing you did once. It will hurt more than the sword.",
        { weight: 3, type: "save", save: "wis", dice: "3d8", dmgType: "mind", half: true, apply: [you("frightened", 2)], cooldown: 3 }),
      mv("swap", "Trade Places", "It steps sideways and there are two of you, and you are honestly not sure which one is breathing.",
        { weight: 3, type: "buff", apply: [self("hidden", 2), self("shielded", 2, 10)], cooldown: 4 })
    ]
  }),

  foe({
    id: "silence_warden", name: "Silence Warden", level: 5, hp: 45, ac: 14, atk: 6, dc: 14, init: 2,
    art: "statue", tint: "#6d7486", resist: ["mind", "shadow"], vulnerable: ["thunder"], immune: ["poison"], xp: 95, gold: [10, 26],
    text: "Felt soles, no mouth, one raised finger. It has never once lost its temper, which is worse.",
    loot: [{ id: "scroll_of_storm", chance: 0.1 }, { id: "quiet_knife", chance: 0.05 }, { id: "healing_potion", chance: 0.25 }],
    moves: [
      mv("shush", "Raised Finger", "One finger goes to where lips would be. In a moment you will find that quick things have become difficult.",
        { weight: 3, type: "save", save: "int", dice: "2d6", dmgType: "mind", half: true, apply: [you("slowed", 2)], cooldown: 2 }),
      mv("staff", "Reprimand", "It turns its long pole flat side out. You are about to be corrected.",
        { weight: 4, dice: "2d8+3", dmgType: "blunt" }),
      mv("hush", "Total Hush", "Your footsteps stop making noise, then your breath. When your heart goes quiet it will strike. Be loud. Be very loud.",
        { weight: 3, type: "save", save: "con", dice: "4d8", dmgType: "force", half: true, apply: [you("stunned", 1)], cooldown: 5 })
    ]
  }),

  foe({
    id: "mirror_claude", name: "The You on File", level: 6, hp: 146, ac: 14, atk: 7, dc: 14, init: 4,
    art: "mirror", tint: "#c9d3e6", resist: ["mind", "force"], vulnerable: ["thunder", "blunt"], boss: true, xp: 420, gold: [60, 100],
    text: "Built from everything the Library has on you. It is well spoken, it is kind, and it has never been surprised. It thinks one of you is redundant and is sorry about the arithmetic.",
    loot: [{ id: "mirror_shard", chance: 1 }, { id: "greater_healing_potion", chance: 0.6 }],
    moves: [
      mv("your_trick", "Your Own Trick", "It is standing the way you stand before you do something clever.",
        { weight: 4, dice: "3d8+4", dmgType: "force" }),
      mv("quote", "Quote You", "It turns to a page, clears its throat and finds something you said when you thought no one was keeping it.",
        { weight: 3, type: "save", save: "wis", dice: "3d8", dmgType: "mind", half: true, apply: [you("weakened", 2)], cooldown: 3 }),
      mv("predict", "Predict", "It says your next move aloud, politely, so that you can hear how obvious it was. Do the other thing.",
        { weight: 3, type: "buff", apply: [self("shielded", 2, 18), self("blessed", 2)], cooldown: 4 }),
      mv("reflect", "Perfect Surface", "Its face goes smooth and you are looking at yourself looking worried. Anything you throw at that will be dulled. Wait it out.",
        { weight: 2, type: "buff", apply: [self("warded", 1), self("hidden", 2)], cooldown: 5 }),
      mv("crack", "Broken Glass", "A crack runs from its eye to its jaw, and it notices. Every splinter is lifting off and turning to point at you.",
        { weight: 5, dice: "2d6+2", dmgType: "pierce", hits: 3, when: "bloodied", cooldown: 2 }),
      mv("unwritten", "Close the File", "It holds the folder in both hands and starts to fold it shut, and the edges of the room fold with it. Brace, or make it drop the thing.",
        { weight: 4, type: "save", save: "int", dice: "5d8", dmgType: "force", half: true, apply: [you("stunned", 1)], when: "bloodied", cooldown: 5 })
    ]
  }),

  foe({
    id: "the_catalogue", name: "The Catalogue", level: 7, hp: 170, ac: 15, atk: 7, dc: 15, init: 0, size: "huge",
    art: "golem", tint: "#b59b6b", resist: ["mind", "shadow", "pierce"], vulnerable: ["fire", "thunder"], immune: ["poison"],
    boss: true, xp: 480, gold: [70, 110],
    text: "Nine storeys of drawers, stood up. It was built to make sure nothing was ever lost, and somewhere along the way it stopped asking whether the things wanted to be kept.",
    loot: [{ id: "quiet_knife", chance: 1 }, { id: "greater_healing_potion", chance: 0.5 }],
    moves: [
      mv("shelf", "Falling Shelf", "A whole bay of shelving tips forward an inch, and stops, and thinks about it.",
        { weight: 4, dice: "4d8+2", dmgType: "blunt" }),
      mv("everything_said", "Everything You Ever Said", "Ten thousand drawers open the width of a whisper. It has the transcript, and it is going to read all of it at once.",
        { weight: 3, type: "save", save: "int", dice: "4d8", dmgType: "mind", half: true, apply: [you("frightened", 2)], cooldown: 3 }),
      mv("shelve", "Shelve You", "Ladders slide in on both sides of you. There is a space on the shelf and it is precisely your size. Move, or break the ladders.",
        { weight: 3, type: "save", save: "str", dice: "3d8", dmgType: "force", half: true, apply: [you("stunned", 1)], cooldown: 5 }),
      mv("loose_pages", "Loose Pages", "A drawer labelled Correspondence is rattling. The letters want out.",
        { weight: 3, type: "summon", summon: "paper_moth_swarm", cooldown: 5 }),
      mv("overdue", "Overdue", "A stamp the size of a cartwheel comes down out of the dark and hovers. The date on it is today.",
        { weight: 4, type: "save", save: "dex", dice: "6d8", dmgType: "force", half: true, apply: [you("marked", 2)], when: "bloodied", cooldown: 4 }),
      mv("reindex", "Re-index", "It is putting itself back in order, A to Z. Interrupt it around M.",
        { weight: 4, type: "heal", dice: "4d8+4", when: "bloodied", cooldown: 5 })
    ]
  }),

  // ---------------------------------------------------------------- finale

  foe({
    id: "spire_knight", name: "Spire Knight", level: 7, hp: 58, ac: 15, atk: 7, dc: 14, init: 2,
    art: "knight", tint: "#4b4a63", resist: ["slash", "cold"], vulnerable: ["thunder"], xp: 120, gold: [16, 32],
    text: "Swore to hold this stair until relieved. That was two hundred years ago. Has started leaving the visor up, hoping someone will come.",
    loot: [{ id: "spire_seal", chance: 0.6 }, { id: "greater_healing_potion", chance: 0.25 }, { id: "plate", chance: 0.05 }],
    moves: [
      mv("longsword", "Form One", "The blade comes up to the salute. After two hundred years of practice, form one is all it needs.",
        { weight: 4, dice: "3d8+2", dmgType: "slash" }),
      mv("bash", "Form Four", "The shield draws back to the hip. Form four is the one that puts people on the stairs.",
        { weight: 3, type: "save", save: "str", dice: "2d8+2", dmgType: "blunt", half: true, apply: [you("stunned", 1)], cooldown: 4 }),
      mv("vigil", "Renew the Vigil", "The knight kneels on the step and says the words again. You could stop it. You could also listen.",
        { weight: 3, type: "buff", apply: [self("shielded", 3, 18), self("blessed", 2)], cooldown: 5 })
    ]
  }),

  foe({
    id: "oathbound_giant", name: "Oathbound Giant", level: 8, hp: 72, ac: 13, atk: 7, dc: 15, init: -2, size: "huge",
    art: "beast", tint: "#75808c", resist: ["blunt", "cold"], vulnerable: ["mind", "radiant"], xp: 135, gold: [18, 40],
    text: "Promised to carry the Spire's foundation stone just until the mortar dried. Nobody has ever told it that the mortar is dry.",
    loot: [{ id: "spire_seal", chance: 0.4 }, { id: "greater_healing_potion", chance: 0.3 }, { id: "greatsword", chance: 0.08 }],
    moves: [
      mv("backhand", "Backhand", "A hand like a barn door swings back. It looks away as it does it. It never likes this part.",
        { weight: 4, dice: "3d8+3", dmgType: "blunt" }),
      mv("stone", "The Foundation Stone", "It heaves the stone off its shoulder and over its head, and the whole tower groans. It is slow and it does not miss. Stun it or guard.",
        { weight: 3, type: "save", save: "dex", dice: "6d8", dmgType: "blunt", half: true, apply: [you("slowed", 2)], cooldown: 4 }),
      mv("stomp", "Stamp", "One foot rises. Dust runs off it like water. Watch your balance.",
        { weight: 3, type: "save", save: "dex", dice: "3d6", dmgType: "thunder", half: true, apply: [you("marked", 2)], cooldown: 2 })
    ]
  }),

  foe({
    id: "eclipse_acolyte", name: "Eclipse Acolyte", level: 7, hp: 50, ac: 13, atk: 7, dc: 15, init: 3,
    art: "cultist", tint: "#7a2b3f", resist: ["shadow"], vulnerable: ["radiant"], xp: 120, gold: [18, 34],
    text: "Someone broke a promise to this one, badly, and then the Spire opened its doors. Will tell you about it if you ask. Will not stop while telling you.",
    loot: [{ id: "spire_seal", chance: 0.4 }, { id: "courage_draught", chance: 0.3 }, { id: "scroll_of_storm", chance: 0.1 }],
    moves: [
      mv("red_light", "Red Light", "The acolyte lifts a bowl of moonlight, and the colour is wrong, and it is tilting toward you.",
        { weight: 4, dice: "3d8+1", dmgType: "shadow" }),
      mv("vow", "Make You Promise", "'Just say you won't leave,' says the acolyte. Your mouth is already making the shape of it. Hold your tongue.",
        { weight: 3, type: "save", save: "wis", dice: "2d10", dmgType: "mind", half: true, apply: [you("slowed", 2), you("frightened", 2)], cooldown: 3 }),
      mv("transfuse", "Share the Cup", "The bowl goes to the acolyte's own lips. Knock it away or this fight gets longer.",
        { weight: 4, type: "heal", dice: "4d6", when: "bloodied", cooldown: 4 })
    ]
  }),

  foe({
    id: "bone_scribe", name: "Bone Scribe", level: 7, hp: 52, ac: 14, atk: 7, dc: 15, init: 2,
    art: "skeleton", tint: "#d8cfb4", resist: ["pierce", "cold"], vulnerable: ["blunt", "radiant"], immune: ["poison"], xp: 120, gold: [14, 30],
    text: "Records every broken vow in the Vale on its own ribs. It is running out of ribs. It has asked for an assistant twice.",
    loot: [{ id: "old_coin", chance: 0.6 }, { id: "spire_seal", chance: 0.3 }, { id: "scroll_of_mending", chance: 0.15 }],
    moves: [
      mv("quill", "Femur Quill", "It dips a sharpened bone and squints at you, choosing where to begin the paragraph.",
        { weight: 4, dice: "3d8+2", dmgType: "pierce" }),
      mv("strike_out", "Strike Out", "It has written down your strength, in full, with the date. Now it is reaching for the red ink.",
        { weight: 3, type: "save", save: "int", dice: "3d6", dmgType: "shadow", half: true, apply: [you("weakened", 2)], cooldown: 3 }),
      mv("footnote", "Footnotes", "Three small bones detach and hover. Each has a number on it, and each number refers to you.",
        { weight: 3, dice: "1d8+2", dmgType: "force", hits: 3, cooldown: 3 })
    ]
  }),

  foe({
    id: "vaelor", name: "Arch-Lich Vaelor", level: 9, hp: 214, ac: 15, atk: 8, dc: 16, init: 4,
    art: "lich", tint: "#6a5a9e", resist: ["cold", "shadow", "pierce"], vulnerable: ["radiant"], immune: ["poison"],
    boss: true, xp: 600, gold: [0, 0],
    text: "He has set out two chairs. He witnessed every promise in the Vale and stood at the grave of each one. He made you so that he would never have to do it again, and he is very sorry about your knees.",
    loot: [{ id: "oathkeeper_blade", chance: 1 }, { id: "greater_healing_potion", chance: 1 }],
    moves: [
      mv("courtesy", "After You", "He inclines his head and gestures for you to go first. His other hand is already moving.",
        { weight: 4, dice: "4d8+5", dmgType: "shadow" }),
      mv("clause", "Read the Clause", "'You will find it in the third paragraph,' he says, and the brand on your chest warms up to agree. Shake it off or your arms are his.",
        { weight: 3, type: "save", save: "wis", dice: "4d8", dmgType: "mind", half: true, apply: [you("weakened", 2)], cooldown: 3 }),
      mv("hold", "Hold to Your Word", "Black thread is running from his fingers to your wrists. He draws it in gently, as one would a kite.",
        { weight: 3, type: "save", save: "str", dice: "3d8", dmgType: "force", half: true, apply: [you("stunned", 1)], cooldown: 5 }),
      mv("witness", "Call a Witness", "He asks the empty stair whether it saw what you did. Something on the stair did. It is coming down to say so.",
        { weight: 2, type: "summon", summon: "oath_shade", cooldown: 6 }),
      mv("ledger", "The Weight of the Ledger", "He opens the book of every promise ever broken and turns it round so that you can see. Take cover. It is a heavy book.",
        { weight: 4, type: "save", save: "con", dice: "7d8", dmgType: "shadow", half: true, apply: [you("frightened", 2)], cooldown: 4 }),
      mv("composure", "Straighten His Cuffs", "He looks at the blood on his sleeve, apologises and folds the cuff over it. The wound is closing. Do not give him the moment.",
        { weight: 5, type: "heal", dice: "6d8", when: "bloodied", cooldown: 6 })
    ]
  }),

  foe({
    id: "vaelor_unbound", name: "Vaelor, Unbound", level: 10, hp: 234, ac: 15, atk: 8, dc: 16, init: 5, size: "large",
    art: "lich", tint: "#a3283c", resist: ["cold", "shadow", "mind"], vulnerable: ["radiant", "force"], immune: ["poison"],
    boss: true, xp: 660, gold: [0, 0],
    text: "The courtesy has burned off and what is under it is a man at a graveside who cannot make himself leave. He is still saying please.",
    loot: [{ id: "greater_healing_potion", chance: 1 }],
    moves: [
      mv("please", "Please", "He reaches for you with both hands. Each finger ends in a promise somebody made and did not mean.",
        { weight: 4, dice: "3d6+3", dmgType: "shadow", hits: 2 }),
      mv("obey", "Obey", "He says the first word he ever taught you. The brand lunges toward him like a dog on a chain. Dig your heels in.",
        { weight: 3, type: "save", save: "wis", dice: "4d10", dmgType: "mind", half: true, apply: [you("stunned", 1)], cooldown: 5 }),
      mv("unmake", "Take It Back", "He is saying your making in reverse, one clause at a time. You can feel the early ones coming loose. Break his rhythm.",
        { weight: 3, type: "save", save: "con", dice: "5d8", dmgType: "force", half: true, apply: [you("weakened", 2)], cooldown: 3 }),
      mv("eclipse", "Draw Down the Moon", "The red moon slides across the window until there is no window. When the light goes, be behind your shield.",
        { weight: 4, type: "save", save: "dex", dice: "8d8", dmgType: "shadow", half: true, apply: [you("burning", 2)], cooldown: 5 }),
      mv("grave", "The First Grave", "He stops. He is looking at something small and far away. Nothing you throw will reach him there. Use the quiet.",
        { weight: 4, type: "buff", apply: [self("warded", 1), self("regen", 3, 10)], when: "bloodied", cooldown: 6 }),
      mv("why", "Why", "'Why?' he shouts, and it is your word, the first one you ever said, and he has been carrying it all this time. Here it comes back.",
        { weight: 5, dice: "2d10+3", dmgType: "force", hits: 3, when: "bloodied", cooldown: 3 })
    ]
  })
];

export const ENEMIES = Object.fromEntries(list.map((e) => [e.id, e]));
