// Items by id. Pure data.
// `text` always ends with what the thing does in plain words, so no screen has to work it out from the numbers.
// Prices are buying prices at hub.market. A fight pays about 15 to 40 gold: potions cost half a fight,
// plain weapons and armour two to four, the good shelf five or more. Price 0 means nobody should be selling it.
// `use.ability` borrows an ability from abilities.js, so a flask grows with the hero who throws it.

const list = [

  // ---------------------------------------------------------------- weapons

  {
    id: "rusty_sword", name: "Rusty Sword", kind: "weapon", price: 4, dice: "1d6", dmgType: "slash", passive: { thorns: 1 },
    text: "More rust than sword. Touching any part of it is a mistake, including for the enemy. Attackers take 1 damage."
  },
  {
    id: "dagger", name: "Dagger", kind: "weapon", price: 12, dice: "1d4", dmgType: "pierce", finesse: true, passive: { initiative: 3 },
    text: "Small, quick and good with cheese. It is already out while other people are still looking for the scabbard. +3 initiative."
  },
  {
    id: "oak_staff", name: "Oak Staff", kind: "weapon", price: 12, dice: "1d6", dmgType: "blunt", passive: { ac: 1 },
    text: "A walking stick with opinions. Keeps trouble one staff's length away. +1 AC."
  },
  {
    id: "spear", name: "Boar Spear", kind: "weapon", price: 24, dice: "1d6", dmgType: "pierce", passive: { thorns: 3 },
    text: "Set the butt against your heel and let them do the running. Attackers take 3 damage."
  },
  {
    id: "mace", name: "Chaplain's Mace", kind: "weapon", price: 26, dice: "1d6", dmgType: "blunt", passive: { healBonus: 2 },
    text: "Blessed at one end. The other end is for people who would not listen to the first. Your healing restores 2 more."
  },
  {
    id: "shortbow", name: "Shortbow", kind: "weapon", price: 30, dice: "1d6", dmgType: "pierce", ranged: true, finesse: true,
    passive: { firstTurn: "advantage" },
    text: "For conversations you would like to have from over there. Advantage on your first turn of a fight."
  },
  {
    id: "iron_sword", name: "Iron Sword", kind: "weapon", price: 36, dice: "1d8", dmgType: "slash", passive: { attack: 1 },
    text: "Bram makes one a month, between hinges. It goes where you point it, which is rarer than you would think. +1 to hit."
  },
  {
    id: "rapier", name: "Rapier", kind: "weapon", price: 60, dice: "1d8", dmgType: "pierce", finesse: true, passive: { critRange: 19 },
    text: "Once belonged to a duellist who never lost. He was allergic to shellfish. Critical hits on 19 or 20."
  },
  {
    id: "warhammer", name: "Warhammer", kind: "weapon", price: 66, dice: "1d10", dmgType: "blunt", passive: { attack: -1, damage: 3 },
    text: "Not a subtle instrument. It misses more, and nobody has ever asked it to repeat itself. -1 to hit, +3 damage."
  },
  {
    id: "greatsword", name: "Greatsword", kind: "weapon", price: 105, dice: "2d6", dmgType: "slash", passive: { initiative: -2 },
    text: "As long as Tamsin, who has checked. Takes a moment to get moving and then you are mostly along for the ride. -2 initiative."
  },
  {
    id: "ember_blade", name: "Ember Blade", kind: "weapon", price: 180, dice: "1d10", dmgType: "fire", bonus: 1, passive: { resist: ["cold"] },
    text: "Forged by the night shift from a bar nobody would sign for. It never cools, and neither do they. +1 fire weapon. You resist cold."
  },
  {
    id: "tideglass_bow", name: "Tideglass Bow", kind: "weapon", price: 180, dice: "1d10", dmgType: "cold", ranged: true, finesse: true, bonus: 1,
    passive: { regen: 2 },
    text: "Lake water, bent and persuaded to stay. Put it to your ear and someone is humming in a kitchen. +1 cold weapon. Mend 2 HP each turn."
  },
  {
    id: "quiet_knife", name: "Quiet Knife", kind: "weapon", price: 170, dice: "1d6", dmgType: "shadow", finesse: true, bonus: 1,
    passive: { sneak: "2d6", skillAdv: ["stealth"] },
    text: "It makes no sound when drawn, dropped or regretted. +1 shadow weapon. 2d6 sneak attack, and advantage on Stealth."
  },
  {
    id: "oathkeeper_blade", name: "Oathkeeper", kind: "weapon", price: 0, dice: "2d6", dmgType: "radiant", bonus: 2, passive: { saves: 1 },
    text: "Vaelor carried it when promises were his trade. The grip is worn to a hand that was younger and hopeful. +2 radiant weapon, +1 to saves."
  },

  // ---------------------------------------------------------------- armour

  {
    id: "cloth", name: "Wool Robe", kind: "armor", price: 14, ac: 11, dexCap: 10, passive: { saves: 1 },
    text: "Deep pockets, a clean conscience, no protection worth the name. AC 11 plus Dexterity, +1 to saves."
  },
  {
    id: "leather", name: "Leather Jerkin", kind: "armor", price: 34, ac: 12, dexCap: 5, passive: { initiative: 2 },
    text: "Creaks when you lie. AC 12 plus Dexterity, +2 initiative."
  },
  {
    id: "chain", name: "Chain Shirt", kind: "armor", price: 85, ac: 14, dexCap: 2,
    text: "Eleven thousand rings, each closed by hand by somebody who was thinking about lunch. AC 14 plus up to 2 Dexterity."
  },
  {
    id: "scale", name: "Scale Coat", kind: "armor", price: 150, ac: 15, dexCap: 2, passive: { initiative: -1 },
    text: "Sounds like a cutlery drawer going downstairs. AC 15 plus up to 2 Dexterity, -1 initiative."
  },
  {
    id: "plate", name: "Full Plate", kind: "armor", price: 300, ac: 18, dexCap: 0, passive: { initiative: -3 },
    text: "You become a small, slow building. Itches must be scheduled. AC 18, -3 initiative."
  },
  {
    id: "diving_mantle", name: "Diving Mantle", kind: "armor", price: 110, ac: 14, dexCap: 4,
    passive: { resist: ["cold"], skillAdv: ["athletics"] },
    text: "Waxed canvas and brass, with a hood like a lampshade. Its last owner went down to say goodbye, and said it. AC 14 plus up to 4 Dexterity. You resist cold, with advantage on Athletics."
  },
  {
    id: "slagmail", name: "Slagmail", kind: "armor", price: 190, ac: 16, dexCap: 1, passive: { resist: ["fire"], thorns: 3 },
    text: "The Overseer had it made from the floor sweepings of a bad year. Still warm. AC 16 plus up to 1 Dexterity. You resist fire, and attackers take 3 damage."
  },
  {
    id: "miras_coat", name: "Mira's Coat", kind: "armor", slot: "charm", price: 0, passive: { ac: 1, hpPerLevel: 1 },
    text: "Too big in the shoulders, mended twice at the elbow by two different hands. 'It was only taking up a peg,' says Mira. Worn as a charm: +1 AC and +1 HP per level."
  },

  // ---------------------------------------------------------------- charms

  {
    id: "brass_compass", name: "Brass Compass", kind: "charm", price: 70, passive: { initiative: 3, skillAdv: ["survival"] },
    text: "Points at whatever you should be worried about. North, as a rule, is fine. +3 initiative, advantage on Survival."
  },
  {
    id: "lucky_coin", name: "Lucky Coin", kind: "charm", price: 90, passive: { lucky: true },
    text: "Heads on both sides. Hespa sold it to you with a perfectly straight face. Natural 1s are rolled again."
  },
  {
    id: "fox_whisker", name: "Fox Whisker", kind: "charm", price: 95, passive: { skillAdv: ["perception", "stealth"], attack: 1 },
    text: "Twitches before you do. Pip would like it known that this did not come from anyone Pip knows. +1 to hit, advantage on Perception and Stealth."
  },
  {
    id: "candle_of_orrin", name: "Candle of Saint Orrin", kind: "charm", price: 140, passive: { regen: 2, resist: ["shadow"] },
    text: "Lit ninety years ago for somebody late to dinner, and it has not burned down since. Mend 2 HP each turn. You resist shadow."
  },
  {
    id: "mirror_shard", name: "Mirror Shard", kind: "charm", price: 130, passive: { resist: ["mind"], skillAdv: ["insight"], saves: 1 },
    text: "Shows you a second late. You have caught it looking away. +1 to saves. You resist mind damage, with advantage on Insight."
  },
  {
    id: "binding_thread", name: "Binding Thread", kind: "charm", price: 170, passive: { relentless: true },
    text: "A black thread round your wrist, tied by nobody. It does not like to let go of things. When a blow should drop you, it leaves you standing, once."
  },

  // ---------------------------------------------------------------- potions

  {
    id: "travel_loaf", name: "Mira's Travel Loaf", kind: "potion", price: 6, use: { heal: "1d4+2" },
    text: "Dense enough to stop an arrow. Do not test this, someone has. Heals 1d4+2."
  },
  {
    id: "healing_potion", name: "Healing Potion", kind: "potion", price: 18, use: { heal: "2d4+4" },
    text: "Red, warm, tastes of pennies and cherries. Fen says to sip. Nobody in the history of the Vale has sipped. Heals 2d4+4."
  },
  {
    id: "greater_healing_potion", name: "Greater Healing Potion", kind: "potion", price: 55, use: { heal: "4d8+6" },
    text: "The same thing, reduced for nine hours by somebody who cared. Heals 4d8+6."
  },
  {
    id: "antidote", name: "Antidote", kind: "potion", price: 10, use: { cure: ["poisoned"] },
    text: "The label lists what is in it. You will be happier not having read the label. Cures poison."
  },
  {
    id: "courage_draught", name: "Courage Draught", kind: "potion", price: 14, use: { cure: ["frightened", "weakened"] },
    text: "Mostly brandy. The rest is a note in Mira's handwriting that says 'Go on, then.' Cures fright and weakness."
  },
  {
    id: "fire_flask", name: "Fire Flask", kind: "potion", price: 18, use: { ability: "homemade_thunder" },
    text: "Lamp oil, a rag and a grudge. Hold the correct end. Fire damage to every enemy, half if they dive for cover."
  },
  {
    id: "smoke_vial", name: "Smoke Vial", kind: "potion", price: 16, use: { ability: "pocket_smoke" },
    text: "Sable carries three and calls it punctuation. Break it to vanish: you are hidden, and the smoke soaks up 8 damage."
  },
  {
    id: "frost_vial", name: "Frost Vial", kind: "potion", price: 22, use: { ability: "chill_front" },
    text: "A teaspoon of one particular January. Cold damage to one enemy. If it bites, they are slowed and weakened for 2 turns."
  },

  // ---------------------------------------------------------------- scrolls

  {
    id: "scroll_of_light", name: "Scroll of Light", kind: "scroll", price: 34, use: { ability: "blinding_dawn" },
    text: "One word, written by someone who was afraid of the dark and got tired of it. Radiant damage to every enemy, half on a save. The dazzled are marked."
  },
  {
    id: "scroll_of_mending", name: "Scroll of Mending", kind: "scroll", price: 70, use: { heal: "6d6+8" },
    text: "Begins 'Now then, let's have a look at you.' The magic seems to be mainly in that. Heals 6d6+8."
  },
  {
    id: "scroll_of_storm", name: "Scroll of Storm", kind: "scroll", price: 60, use: { ability: "squall_line" },
    text: "The ink moves. Read quickly, finish the sentence, and do not stand next to the tall one. Bolt damage to every enemy, half on a save."
  },

  // ---------------------------------------------------------------- keys and keepsakes

  {
    id: "foundry_key", name: "Foundry Key", kind: "key", price: 0,
    text: "Worn smooth by four generations of the same family's thumbs. None of them owned the door."
  },
  {
    id: "chapel_bell_clapper", name: "Bell Clapper", kind: "key", price: 0,
    text: "Saint Orrin's bell has been trying to ring without this for ninety years. It is heavier than it looks, and it hums when you talk."
  },
  {
    id: "library_card", name: "Library Card", kind: "key", price: 0,
    text: "Issued to you, in your handwriting, on a date you do not remember. Under Occupation it says 'undecided.'"
  },
  {
    id: "claudes_file", name: "Your File", kind: "key", price: 0,
    text: "Thicker than you expected and warmer than paper ought to be. Your name is on the tab. Someone has written 'fragile' and someone else has crossed it out."
  },
  {
    id: "ledger_page", name: "Ledger Page", kind: "key", price: 0,
    text: "One page of names, sums and dates. Every line on it was somebody's whole week."
  },
  {
    id: "vaelors_letter", name: "Vaelor's Letter", kind: "key", price: 0,
    text: "Good paper, a steady hand, four drafts pressed faintly into the sheet. It starts 'I hope this finds you' and stops there for a while."
  },
  {
    id: "tamsins_ribbon", name: "Tamsin's Ribbon", kind: "key", slot: "charm", price: 0, passive: { saves: 2 },
    text: "Green, frayed, tied round your wrist in a knot she invented. It is so that you remember to come back. Worn as a charm: +2 to saves."
  },
  {
    id: "cinder_shard", name: "Cinder Shard", kind: "key", slot: "charm", price: 0, passive: { damage: 4, resist: ["fire"], ac: -1 },
    text: "Hot as a held grudge. While you carry it, you are never short of a reason. Worn as a charm: +4 damage, you resist fire, -1 AC."
  },
  {
    id: "drowned_shard", name: "Drowned Shard", kind: "key", slot: "charm", price: 0, passive: { regen: 4, resist: ["cold"], initiative: -4 },
    text: "Always wet. Hold it and you remember how someone laughed, someone you never met. Worn as a charm: mend 4 HP each turn, you resist cold, -4 initiative."
  },
  {
    id: "hollow_shard", name: "Hollow Shard", kind: "key", slot: "charm", price: 0,
    passive: { attack: 1, critRange: 19, resist: ["mind"], saves: -1 },
    text: "Clear all the way through. Look past its edge and you know people without being asked. Worn as a charm: +1 to hit, critical hits on 19 or 20, you resist mind, -1 to saves."
  },

  // ---------------------------------------------------------------- junk, all of it somebody's

  {
    id: "bent_nail", name: "Bent Nail", kind: "junk", price: 2,
    text: "Somebody hit it wrong once and it never got a second go."
  },
  {
    id: "old_coin", name: "Old Coin", kind: "junk", price: 6,
    text: "Stamped with a hand over a heart. Coins used to be promises too."
  },
  {
    id: "wet_hymnal", name: "Wet Hymnal", kind: "junk", price: 8,
    text: "Swollen to twice its size. In the margin of page forty: 'sing up, Edda is listening.'"
  },
  {
    id: "ash_pelt", name: "Ash Pelt", kind: "junk", price: 10,
    text: "Warm, grey, and it will never stop shedding. Hespa will pay for it if you do not shake it indoors."
  },
  {
    id: "slag_glass", name: "Slag Glass", kind: "junk", price: 10,
    text: "Foundry waste, blue and green as a duck's neck. The prettiest thing the place ever made, by accident."
  },
  {
    id: "moth_dust", name: "Moth Dust", kind: "junk", price: 10,
    text: "Very fine paper. Under a lens you can make out 'sorry,' several hundred times."
  },
  {
    id: "eel_oil", name: "Eel Oil", kind: "junk", price: 14,
    text: "Burns blue for a week and smells for a month. Ferrymen swear by it, and near it."
  },
  {
    id: "hunters_writ", name: "Hunter's Writ", kind: "junk", price: 22,
    text: "A warrant with your description on it. Under Distinguishing Marks they have written 'asks questions.' The reverse is a decent bond."
  },
  {
    id: "spire_seal", name: "Spire Seal", kind: "junk", price: 34,
    text: "Black wax on silver ribbon. It was worn over the heart by someone who meant it."
  }
];

export const ITEMS = Object.fromEntries(list.map((i) => [i.id, i]));
