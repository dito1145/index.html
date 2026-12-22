// The Spire of Arch-Lich Vaelor: the climb, the table for two, the last question and what comes after it.
//
// Flags this file sets
//   eclipse_began   the red moon came up before the end (cleared once an ending is reached)
//   epilogue        an ending has been reached and play goes on; end_<endingId> says which one was last
//   fin_released    let Tamsin out of her promise     fin_walks    could not, and she is still walking
//   fin_knight      relieved the gate knight           fin_open     asked Vaelor about his own open promise
//   fin_nest        broke the nest                    fin_giant    told the giant the mortar was dry
//   fin_company     somebody came up to the table with you
//   fin_inkwell     promised the scribe an assistant  fin_asked    told the companions they could go home
//   fin_salt        noticed what the soup lacks        fin_went_back   left the Spire to keep a promise
//   fin_case, fin_wanting, fin_left   points won in the argument;  fin_pulled   at least one of them by a string
//   fin_lied        promised Vaelor to stay, and did not mean it
//   vaelor_won | vaelor_accord        how the talking ended;  vaelor_spared | vaelor_slain   how the fight did

const flag = (id) => ({ flag: id });
const not = (c) => ({ not: c });
const all = (...c) => ({ all: c });
const any = (...c) => ({ any: c });
const shard = (id, status) => ({ shard: [id, status] });
const anyShard = (status) => any(shard("cinder", status), shard("drowned", status), shard("hollow", status));

const EPILOGUE = flag("epilogue");
const BEFORE = not(EPILOGUE);
const ECLIPSE = flag("eclipse_began");
const LOOSE = not({ shards: 3 });
const NOTHING_LEFT = all(shard("cinder", "destroyed"), shard("drowned", "destroyed"), shard("hollow", "destroyed"));
const COMPANY = any({ companion: "oren" }, { companion: "sable" }, { companion: "isolde" }, { companion: "pip" });
const SLAIN = flag("vaelor_slain");
const ALIVE = not(SLAIN);
const FRIENDS = { approval: ["mira", 10] };
const TAMSIN = any({ approval: ["tamsin", 5] }, { has: "tamsins_ribbon" }, flag("fin_released"));
const ISOLDE = any(flag("isolde_ally"), { companion: "isolde" }, { approval: ["isolde", 10] });

const LET_GO = any(flag("fin_released"), flag("fin_knight"), flag("fin_giant"), flag("wren_released"));
const WALKING = all(ECLIPSE, flag("fin_walks"));
const PAST_GATE = any(flag("fin_knight"), flag("fin_nest"), { visited: "finale.stair" }, { visited: "finale.fallen" }, { visited: "finale.table" });
const PAST_STONE = any(flag("fin_giant"), { visited: "finale.count" });

// Shows at most two of a list of [condition, text] pairs, earliest first, written out as plain conditions.
const pairs = (list) => list.flatMap((a, i) => list.slice(i + 1).map((b) => all(a, b)));
const firstTwo = (list) => list.map(([when, text], i) => {
  const before = list.slice(0, i).map(([c]) => c);
  return { if: before.length < 2 ? when : all(when, not({ any: pairs(before) })), text };
});

// What the scribe has under Strings, and what Vaelor has under promises still open. Set by the other regions.
const PULLED = firstTwo([
  [flag("fin_nest"), `"One nest. Three eggs. I don't believe that you meant that."`],
  [flag("cinder_tam_cap"), `"Tam Reave's cap. You read the name off a wall."`],
  [flag("hollow_amory_lied"), `"Amory Tull, who went home happy."`],
  [flag("drowned_pulled_wren"), `"An Abbess, over a cup of tea. You guessed, and you watched it go in."`],
  [flag("oren_pulled"), `"Brother Oren, in his chapel. You told him that people would die."`],
  [flag("cinder_bought"), `"Eighty gold, for a door left on the latch."`],
  [flag("dodged_mira"), `"Mira Vance, who talked for an hour, and noticed on the stairs."`],
  [flag("drowned_pulled_bryn"), `"Bryn. You told her about the ovens."`],
]);
const STILL_OPEN = [
  [flag("drowned_owed_navvies"), `"Sixteen men under a dam, who were told that somebody would row out for them."`],
  [all(flag("lake_drained"), not(flag("drowned_three_days"))), `"The farms below Orrin's dam. Nobody promised them anything, in fact. I looked twice."`],
  [all(flag("drowned_broke_word"), not(flag("drowned_corin_knows"))), `"Corin Lisle, about a kettle. That isn't open, strictly. It's broken. I wasn't sure where else to put it."`],
  [all(flag("hollow_promised"), not(flag("hollow_kept_company"))), `"The Archivist. You said that you would come back and sit. It has put out a chair."`],
  [flag("promised_return"), `"Reeve Holt. By supper." There is a pause. "It has gone nine."`],
];
const ANY_OPEN = { any: STILL_OPEN.map(([c]) => c) };
// The morning on the road, traded to a bell or to the Library.
const NO_MORNING = any(flag("drowned_gave_morning"), flag("hollow_gave_hour"));

const POINTS = ["fin_case", "fin_wanting", "fin_left"].map(flag);
const ALL_POINTS = { all: POINTS };
const ANY_POINT = { any: POINTS };

const ENDING_IDS = ["unbound", "rewritten", "keeper", "rest", "everyone", "apiece", "road", "inn"];

// Entering the last scene of an epilogue. The world settles, the clock empties and play may go on.
const finish = (id) => [
  ...ENDING_IDS.filter((x) => x !== id).map((x) => ({ unflag: "end_" + x })),
  { unflag: "eclipse_began" }, flag("epilogue"), flag("end_" + id), { threat: -100 },
  { quest: ["sundered_oath", "completed", "The Sundered Oath", "You were asked what you wanted to do with it, and you answered."] },
  { ending: id },
];

// Going back over it to answer another way. Everything that led to the question still happened.
const REOPEN = ["epilogue", ...ENDING_IDS.map((x) => "end_" + x), "fin_goodbye", "fin_lullaby", "fin_grain", "fin_unsaid", "fin_dishes"]
  .map((id) => ({ unflag: id }));

const after = (text) => [
  { id: "again", label: "Begin again", goto: "hub.square", text },
  {
    id: "reopen", label: "Go back to the question", do: REOPEN, goto: "finale.question",
    text: "Some nights you go back over it. The lamp is lit, the page is clean, and nobody has answered yet.",
  },
];

export const ENDINGS = {
  unbound: {
    title: "One Go",
    line: "You broke the Oath, and whatever used to fetch you back went with it. You are careful on ladders now.",
    hint: "The simplest answer. It costs the thing you never noticed having.",
    backdrop: "dawn", mood: "triumph",
  },
  rewritten: {
    title: "A Promise With a Door in It",
    line: "You took it up in your own words. The crossing-out still shows.",
    hint: "For someone who has told enough of the truth to be trusted with a pen.",
    backdrop: "dawn", mood: "wonder",
  },
  keeper: {
    title: "The Second Bowl",
    line: "You sat down so that nobody else would have to. You can see every road from there.",
    hint: "There are two chairs in the room at the top.",
    backdrop: "tower", mood: "sorrow",
  },
  rest: {
    title: "Page Two",
    line: "You let an old man put down something he had picked up when he was nine.",
    hint: "He made a promise too. Somebody could ask him about it.",
    backdrop: "dawn", mood: "calm",
  },
  everyone: {
    title: "Everyone Home",
    line: "Nobody in the Vale eats alone. Nobody in the Vale could.",
    hint: "He might be right. You could find out.",
    backdrop: "tavern", mood: "eerie",
  },
  apiece: {
    title: "One Apiece",
    line: "You cut forever into pieces small enough to carry. The baker spent hers on raisins.",
    hint: "Come to terms with him first, then ask how many people there are.",
    backdrop: "market", mood: "wonder",
  },
  road: {
    title: "One of the Other Roads",
    line: "You left the question on the table and went to see what was past the edge of the map.",
    hint: "The door was never locked.",
    backdrop: "road", mood: "calm",
  },
  inn: {
    title: "Thursdays at the Lantern",
    line: "You know more languages than Ashveil has people, and you are behind on the gutters.",
    hint: "It helps if an innkeeper has decided to put up with you.",
    backdrop: "tavern", mood: "calm",
  },
};
// The gallery and the ending screen read these names.
for (const e of Object.values(ENDINGS)) e.summary = e.text = e.line;

export default [
  // ------------------------------------------------------------------ the ways in
  {
    id: "finale.arrive", region: "finale", title: "The Foot of the Spire", backdrop: "tower", mood: "tense",
    first: [{ if: BEFORE, do: [{ quest: ["sundered_oath", "active", "The Sundered Oath", "You are at the foot of the Spire. Vaelor has laid the table."] }] }],
    text: [
      { if: all(BEFORE, not(ECLIPSE)), text: `Somebody sweeps the road to the Spire. The tower at the end of it is grey and narrow and goes up a long way, with one lit window at the top, like a house stretched by waiting.` },
      { if: all(BEFORE, ECLIPSE), text: `The red moon sits on the Spire like a lamp left on. Sleepwalkers have stopped along the wall in their nightclothes, politely, waiting to be told what they promised.` },
      { if: all(BEFORE, not(PAST_GATE)), text: `Two knights hold the gate with their visors up. One has a swallow's nest in the crook of its elbow, three eggs in it, and has clearly been standing very still on purpose. "Until relieved," it says, when it sees you looking.` },
      { if: all(BEFORE, not(PAST_GATE), not({ level: 6 })), text: `They look you over the way people look at a child holding a bread knife.` },
      { if: all(BEFORE, ECLIPSE, flag("fin_walks")), text: `Tamsin is at the front with your coat round her. "Go on," she says. "I'm all right. I just can't sit down."` },
      { if: all(BEFORE, flag("fin_knight")), text: `The knight you relieved is sitting on the step with its boots off, minding the nest.` },
      { if: all(BEFORE, PAST_GATE, not(flag("fin_knight")), not(flag("fin_nest"))), text: `The gate stands open. A knight nods you through, moving only its head, on account of the eggs.` },
      { if: all(BEFORE, PAST_GATE, flag("fin_nest"), not(flag("fin_knight"))), text: `The gate stands open. One of the knights is still holding its elbow level.` },
      { if: all(BEFORE, not(flag("met_vaelor"))), text: `The brand on your chest warms and, for the first time, speaks. "Do come up," it says. "Mind the ninth stair."` },
      { if: all(BEFORE, flag("met_vaelor")), text: `The brand warms. "Do come up," says Vaelor. "Mind the ninth stair."` },
      { if: EPILOGUE, text: `The Spire is still here. Nobody has got round to knocking it down, and the swallows would object. Someone has propped the gate open with a kitchen chair.` },
      { if: all(EPILOGUE, flag("end_keeper")), text: `Your lamp is at the top, trimmed and ready. You have until sundown.` },
      { if: all(EPILOGUE, flag("end_everyone")), text: `Both knights are back at their posts. Everyone is back at their posts.` },
      { if: all(EPILOGUE, not(flag("end_keeper")), not(flag("end_everyone"))), text: `You climb as far as the ninth stair, which is still missing. You look at the gap for a while, and then you go and find a plank.` },
    ],
    choices: [
      {
        id: "relieve", label: "\"You're relieved. You can go home.\"", if: all(BEFORE, not(PAST_GATE)), approach: "honest",
        check: { skill: "persuasion", dc: 15, tags: ["truth", "holy"], adv: { approval: ["garrick", 10] } },
        success: {
          text: `The knight thinks about this for a good while. "Say it again," it says. You say it again. It sits down on the step, armour cracking like river ice, and keeps its elbow level the whole way.`,
          do: [flag("fin_knight"), { xp: 40 }], goto: "finale.stair",
        },
        fail: { text: `"By whom?" it says, hopeful. You haven't got a good answer. The other knight has already drawn, and looks sorry about it.`, goto: "finale.knights" },
      },
      {
        id: "voice", label: "Give them an order in his voice", if: all(BEFORE, not(PAST_GATE)), approach: "pull",
        check: { skill: "deception", dc: 16, tags: ["charm", "illusion"] },
        success: {
          text: `The words go in like a key. Both knights step smartly aside, and one of them is a little too smart about it. Three eggs make a very small sound. You are already on the stairs.`,
          do: [flag("fin_nest")], goto: "finale.stair",
        },
        fail: { text: `"He always says please," says the knight, and draws.`, goto: "finale.knights" },
      },
      {
        id: "ivy", label: "Climb the ivy round the back", if: all(BEFORE, not(PAST_GATE)), approach: "sneak",
        check: { skill: "acrobatics", dc: 15, tags: ["stealth", "speed", "nature"] },
        success: { text: `The ivy is two hundred years old and has outlasted most of the marriages in the book upstairs. You go in by a landing window.`, goto: "finale.stair" },
        fail: { text: `The ivy holds. The gutter doesn't. The knights help you up, dust you down, and then remember what they are for.`, do: [{ damage: "2d6", type: "blunt", text: "You find out how high the gutter was." }], goto: "finale.knights" },
      },
      { id: "draw", label: "Draw on them", if: all(BEFORE, not(PAST_GATE)), approach: "force", goto: "finale.knights" },
      { id: "up", label: "Go in and up", if: all(BEFORE, PAST_GATE, not({ visited: "finale.table" })), goto: "finale.stair" },
      { id: "straight_up", label: "Go straight to the top", if: all(BEFORE, { visited: "finale.table" }), goto: "finale.table" },
      { id: "reopen", label: "Go back to the question", if: EPILOGUE, do: REOPEN, goto: "finale.question", text: `You climb up and sit at the table a while. The lamp is still there. So is the question.` },
      { id: "moon", label: "Wait on the step for the moon to come up", if: all(EPILOGUE, not(flag("end_road")), not({ visited: "finale.eclipse" })), goto: "finale.eclipse", text: `It was due tonight. In all the fuss, nobody has mentioned it.` },
      { id: "back", label: "Go back down the road", goto: "hub.square" },
    ],
  },

  {
    id: "finale.eclipse", region: "finale", title: "The Blood Eclipse", backdrop: "town", mood: "eerie",
    text: [
      { if: BEFORE, text: `The moon comes up red, on time, and every promise ever made in Ashveil pulls tight.` },
      { if: BEFORE, text: `A man in one boot walks past you toward a woman who married someone else in the spring. There is a queue at the Lantern of everyone in the ledger, carrying what they owe. Two small brothers stand nose to nose in the road, crying, because one of them once said he would never speak to the other again.` },
      { if: BEFORE, text: `Tamsin goes by in her nightgown and boots, up the Spire road. "I said I'd look after you," she tells you. Her teeth are chattering. "I can't make it stop."` },
      { if: all(BEFORE, flag("knows_coat")), text: `On the Harrow road a man who sells buttons is coming this way in his socks.` },
      { if: all(BEFORE, not(flag("knows_coat")), { companion: "pip" }), text: `Pip trots at your heel, quite untroubled.` },
      { if: EPILOGUE, text: `The moon comes up red, on time, and the whole of Ashveil goes out to look at it. Somebody has brought a ladder. Somebody else is selling buns.` },
      { if: EPILOGUE, text: `Nobody is pulled anywhere they weren't already going. A man in one boot tells you it is smaller than he expected. You agree that it is. Around midnight it goes back to being the moon.` },
    ],
    choices: [
      {
        id: "release", label: "\"Tamsin. You did it. That one's finished.\"", if: BEFORE, approach: "honest",
        check: { skill: "persuasion", dc: 14, tags: ["truth", "heal"], adv: { approval: ["tamsin", 10] } },
        success: {
          text: `You get down on one knee in the road and tell her she has looked after you, all of it, and it's done, and she can put it down. The brand goes cold as a key. Her boots stop. "Oh," says Tamsin, and is at once furious about the nightgown.`,
          do: [flag("eclipse_began"), flag("fin_released"), { approval: ["tamsin", 5] }, { xp: 40 }], goto: "finale.arrive",
        },
        fail: {
          text: `You walk backward in front of her the whole way up the hill, talking, and her boots don't slow. She thanks you for trying. At the gate you put your coat round her. This one will have to be stopped from the other end.`,
          do: [flag("eclipse_began"), flag("fin_walks")], goto: "finale.arrive",
        },
      },
      {
        id: "carry", label: "Carry Tamsin back to the Lantern first", if: BEFORE,
        text: `Her feet keep walking on the air all the way there. Mira takes her in both arms and holds on, and has one look at your face. "Well, go on, then," says Mira.`,
        do: [flag("eclipse_began"), { approval: ["mira", 3] }, { approval: ["tamsin", 3] }], goto: "finale.arrive",
      },
      { id: "bun", label: "Buy a bun and go home", if: EPILOGUE, text: `Cinnamon. The queue is mostly people you know.`, goto: "hub.square" },
      { id: "road", label: "Take the Spire road", goto: "finale.arrive",
        do: [{ if: BEFORE, do: [flag("eclipse_began"), { flag: "fin_walks", text: `You catch Tamsin up at the first bend and put your coat round her. She thanks you. Her boots don't slow.` }] }] },
    ],
  },

  // ------------------------------------------------------------------ the climb
  {
    id: "finale.knights", region: "finale", title: "Until Relieved", backdrop: "tower", mood: "battle",
    text: [
      `The one with the nest stays exactly where it is, out of regard for the eggs. The other comes down the steps at you with its visor up, apologising.`,
      `Behind it an acolyte in red comes out to see about the noise, with a napkin still tucked in at the collar. "Oh," says the acolyte. "You're who the second place is for."`,
    ],
    combat: {
      enemies: ["spire_knight", "eclipse_acolyte"], win: "finale.stair", lose: "finale.fallen", flee: "finale.arrive",
      intro: "\"Sorry,\" says the knight, and salutes, and means both.",
    },
  },

  {
    id: "finale.stair", region: "finale", title: "The Foundation Stone", backdrop: "tower", mood: "eerie",
    enter: [flag("met_vaelor")],
    text: [
      `The ninth stair is missing. Past the gap is a round room where a giant stands with the Spire's foundation stone on one shoulder. Three chains come up through the floor and wind around the stone.`,
      { if: shard("cinder", "destroyed"), text: `The Cinder chain ends in a torn link, still warm.` },
      { if: shard("cinder", "claimed"), text: `The Cinder chain runs across the floor to your own chest and lies there slack, like a lead on a dog that came home.` },
      { if: shard("cinder", "bargained"), text: `The Cinder chain goes out of the window toward Emberfall. Somebody at the far end has painted KEEP OFF on it.` },
      { if: not(shard("cinder", "resolved")), text: `The Cinder chain is taut and hot, and coming in a link at a time.` },
      { if: shard("drowned", "destroyed"), text: `The Drowned chain stops in mid air and drips, though there is nothing left up there to drip.` },
      { if: shard("drowned", "claimed"), text: `The Drowned chain ends at your brand. Somebody in there is taking minutes.` },
      { if: shard("drowned", "bargained"), text: `The Drowned chain runs out toward the lake. Now and then it gives two short tugs, like somebody saying goodnight.` },
      { if: not(shard("drowned", "resolved")), text: `The Drowned chain hums. Something at the far end is singing, and being drawn closer.` },
      { if: shard("hollow", "destroyed"), text: `You look for the end of the Hollow chain, and can't find it, and can't now recall how long it was.` },
      { if: shard("hollow", "claimed"), text: `The Hollow chain ends at your brand, and seems to know it.` },
      { if: shard("hollow", "bargained"), text: `The Hollow chain has a paper tag on it, in neat handwriting: ON LOAN.` },
      { if: not(shard("hollow", "resolved")), text: `The Hollow chain comes in slowly, with pauses, as if it were taking notes.` },
      { if: all(LOOSE, not(PAST_STONE)), text: `Each time the giant shifts its feet the loose ones tighten, and so does something behind your ribs. "Just until the mortar dries," it tells you.` },
      { if: all({ shards: 3 }, not(PAST_STONE)), text: `With nothing left to haul in, the giant only stands there. "Just until the mortar dries," it tells you.` },
      { if: flag("fin_giant"), text: `The stone is on the floor. The giant is sitting on it, looking at its hands.` },
    ],
    choices: [
      {
        id: "dry", label: "\"The mortar's dry. You can put it down.\"", if: not(PAST_STONE), once: true, approach: "honest",
        check: { skill: "persuasion", dc: 16, tags: ["truth", "craft"], adv: { shards: 3 } },
        success: {
          text: `It looks at the wall, which has been holding itself up for two hundred years. "Nobody said," says the giant. It sets the stone down as you would a sleeping child, and then has no idea what to do with its arm.`,
          do: [flag("fin_giant"), { xp: 50 }], goto: "finale.count",
        },
        fail: { text: `"He'd have told me," says the giant, with perfect faith. It hauls everything tight, to be sure, and your brand hauls back.`, goto: "finale.giant" },
      },
      {
        id: "wedge", label: "Wedge the chains and climb past", if: all(LOOSE, not(PAST_STONE)), once: true, approach: "skill",
        check: { skill: "athletics", dc: 16, tags: ["strength", "craft", "speed"] },
        success: { text: `You kick a broken stair into the links. It holds, complaining. The giant thinks this is cheating, but has its hands full.`, do: [{ xp: 40 }], goto: "finale.count" },
        fail: { text: `The wedge holds for about as long as it takes to be proud of it.`, do: [{ damage: "2d8", type: "blunt", text: "A link the size of a loaf comes back at you." }], goto: "finale.giant" },
      },
      { id: "fight", label: "Make it let go", if: not(PAST_STONE), approach: "force", goto: "finale.giant" },
      { id: "past", label: "Edge round the wall and climb on", if: any({ shards: 3 }, PAST_STONE), goto: "finale.count" },
      { id: "down", label: "Go back down to the gate", goto: "finale.arrive" },
    ],
  },

  {
    id: "finale.giant", region: "finale", title: "Just Until the Mortar Dries", backdrop: "tower", mood: "battle",
    text: [
      `The giant takes one hand off the stone and swings that one at you. It looks away while it does it.`,
      `The stone stays up. In the pauses it asks whether the wall looks dry to you, from where you are. It would honestly like to know.`,
    ],
    combat: {
      enemies: ["oathbound_giant"], win: "finale.count", lose: "finale.fallen", flee: "finale.arrive",
      intro: "Dust comes down out of the ceiling. The mortar has been dry a very long time.",
    },
  },

  {
    id: "finale.count", region: "finale", title: "The Book of Strings", backdrop: "library", mood: "eerie", speaker: "vaelor",
    text: [
      `The next room is ledgers to the ceiling. A scribe made of other people's finger bones is writing in the last one, and doesn't look up. It is writing this.`,
      `"It keeps a page on you," says Vaelor, in the brand. "I'd sooner you heard it from me."`,
      { if: not({ strings: 1 }), text: `"Strings," he reads. "None." You hear him turn the page over to check the back. "I made you very good at it, you know. I thought of it as a present."` },
      { if: { strings: 1 }, text: `"Strings," he reads.` },
      ...PULLED.map((x) => ({ if: all({ strings: 1 }, x.if), text: x.text })),
      { if: all({ strings: 1 }, not({ any: PULLED.map((x) => x.if) })), text: `"A door. A price. A little quiet, when you wanted some."` },
      { if: all({ strings: 1 }, not({ strings: 3 })), text: `"It's a short list," he says. "They never knew. I only mention it because you do."` },
      { if: all({ strings: 3 }, not({ strings: 6 })), text: `There are several more. He reads them the way you'd read a menu to somebody who has lost their glasses.` },
      { if: { strings: 6 }, text: `He goes on for some time. "It is my own trade," he says. "I only wanted there to be one, so that nobody would need the rest."` },
      { if: { candor: 6 }, text: `"And in the margin," he says, "the times you told them the truth and let them decide. There's no column for it. I've asked for one."` },
    ],
    choices: [
      { id: "stand", label: "Let it stand, and go on", goto: "finale.promises", text: `The scribe blots the line and wishes you, in writing, a good evening.` },
      {
        id: "undo", label: "Name one you would take back", if: { strings: 1 }, once: true, approach: "honest",
        check: { skill: "insight", dc: 14, tags: ["truth", "mind"] },
        success: { text: `You name one. You say the thing you should have said instead, out loud, to a room with nobody in it. The scribe considers, and rules a line through the entry, thin as a hair.`, do: [{ strings: -2 }, { xp: 40 }] },
        fail: { text: `You start to name one, and hear yourself making it sound better than it was. The pen waits. You stop.` },
      },
      {
        id: "assistant", label: "Promise it the assistant it asked for", if: { strings: 3 }, once: true, approach: "pull",
        check: { skill: "deception", dc: 16, tags: ["charm", "lore"] },
        success: { text: `It tears out your page and gives it to you. Then it takes a second inkwell from a drawer, sets it across the desk, and straightens it.`, do: [{ strings: -4 }, flag("fin_inkwell")], goto: "finale.landing" },
        fail: { text: `It has been told that before. It has the dates. It puts down the pen and gets up.`, goto: "finale.scribe" },
      },
      { id: "snap", label: "Snap its pen", approach: "force", goto: "finale.scribe" },
    ],
  },

  {
    id: "finale.promises", region: "finale", title: "The Thin Book", backdrop: "archive", mood: "calm", speaker: "vaelor",
    text: [
      `By the far door there is a second book, much thinner. "This one is your promises," says Vaelor. "I only keep the open ones."`,
      ...firstTwo(STILL_OPEN),
      { if: not(ANY_OPEN), text: `It's blank. He turns a page, to be certain. "I don't often get to see that," he says. "Would you mind if I looked at it for a moment?"` },
      `The page rustles. "If I had my way there would be no book," says Vaelor. "You would simply find that you were already on the road."`,
    ],
    choices: [
      { id: "up", label: "Go on up", goto: "finale.landing" },
      { id: "wait", label: "\"Take your time.\"", if: not(ANY_OPEN), goto: "finale.landing", text: `You wait. It takes him a while. Then he says thank you, and you hear the cover close.` },
      { id: "known", label: "\"I hadn't forgotten.\"", if: ANY_OPEN, approach: "honest", do: [{ if: not({ visited: "finale.landing" }), do: [{ candor: 1 }] }], goto: "finale.landing", text: `"No," says Vaelor. "People don't, as a rule. They remember it perfectly, all their lives."` },
      {
        id: "yours", label: "\"Is there a page for yours?\"", if: not(flag("fin_open")), once: true, approach: "honest",
        check: { skill: "insight", dc: 14, tags: ["truth", "mind"], adv: any(flag("hollow_asked_vaelor"), { candor: 8 }) },
        success: { text: `You hear him close the book. "One," he says. "It has been open a long time." Then, in quite a different voice: "Do mind the step."`, do: [flag("fin_open"), { xp: 40 }], goto: "finale.landing" },
        fail: { text: `"It's a shared book," says Vaelor, after a moment. "I don't like to take up room."`, goto: "finale.landing" },
      },
      { id: "now", label: "Go back down and see to one of them now", if: ANY_OPEN, goto: "hub.square", text: `"Really?" says the brand. It sounds so pleased that you nearly miss the gap where the ninth stair was. "Do. I'll keep the soup on."`, do: [flag("fin_went_back")] },
    ],
  },

  {
    id: "finale.scribe", region: "finale", title: "Corrections", backdrop: "library", mood: "battle",
    text: [
      `The scribe looks at its pen, then at you, with what would be dismay if it had anything to be dismayed with.`,
      `Then it stands up, and goes on standing up, hand over hand over hand, and begins to write directly on the air between you. Your name, to start with. It has lovely handwriting.`,
    ],
    combat: {
      enemies: ["bone_scribe"], win: "finale.landing", lose: "finale.fallen", flee: "finale.stair",
      intro: "It underlines you twice.",
    },
  },

  {
    id: "finale.landing", region: "finale", title: "The Window Seat", backdrop: "tower", mood: "calm",
    text: [
      `One more flight. There is a window seat here, worn in the middle, with a view of every road in the Vale. From it you could see somebody coming home a long way off. That is what it's for.`,
      { if: all({ companion: "oren" }, flag("oren_prays")), text: `Oren gets down onto the stair, bad knee first, and prays without asking for anything. "Just saying we're here," he explains.` },
      { if: all({ companion: "oren" }, not(flag("oren_prays"))), text: `Oren sits, bad knee first. "I'd say something over you," he says, "but you'd want it from somebody who was sure. I'll come up with you instead."` },
      { if: all({ companion: "sable" }, flag("sable_truth")), text: `Sable has a folded report. "My last one on you," says Sable. "It's blank. I want to hand it in myself."` },
      { if: all({ companion: "sable" }, not(flag("sable_truth"))), text: `Sable is looking up the last flight. "He writes please," she says. "In his letters. I ought to have told you there were letters."` },
      { if: { companion: "isolde" }, text: `Isolde has found the foundry mark on the chains. "Ours," she says. "Good work, too. Shame about the customer."` },
      { if: all({ companion: "pip" }, flag("pip_true_name")), text: `You say Pip's true name, quietly, and the small weight on your foot gets heavier.` },
      { if: all({ companion: "pip" }, not(flag("pip_true_name"))), text: `"We've been here before," says Pip. "You were braver, and much ruder."` },
      { if: all(flag("isolde_ally"), not({ companion: "isolde" })), text: `There is a line of lanterns on the Emberfall road. Isolde has sent the people who are good with doors.` },
      { if: not(COMPANY), text: `Nobody climbed up with you. You find you have saved half your water for someone, out of habit.` },
    ],
    choices: [
      { id: "up", label: "Go up", do: [{ if: COMPANY, do: [{ flag: "fin_company", text: `They come up with you. There turn out not to be enough chairs.` }] }], goto: "finale.table" },
      { id: "sit", label: "Sit a minute and get your breath", once: true, do: [{ rest: "short" }], text: `You sit in the worn place. It fits you. You get up a little sooner than you meant to.` },
      {
        id: "free", label: "\"You can all go home from here.\"", if: COMPANY, once: true, approach: "honest", do: [{ candor: 1 }, flag("fin_asked")],
        text: `You tell them the way down is clear and that nobody would think less of them. There is a pause while everyone looks at the stairs. Then somebody asks if you're going to stand there all night.`,
      },
      { id: "letter", label: "Read his letter once more", if: { has: "vaelors_letter" }, once: true, text: `You know it by the creases now. The handwriting gets smaller toward the end, as if he were running out of room, or nerve.` },
      { id: "home", label: "Go back down, for now", goto: "hub.square", text: `"Of course," says the brand. "There's no hurry. There is, but not on my account."` },
    ],
  },

  // ------------------------------------------------------------------ the table
  {
    id: "finale.table", region: "finale", title: "A Table for Two", backdrop: "throne", mood: "calm", speaker: "vaelor",
    text: [
      { if: not(flag("dream_1")), text: `There is no throne. There is a kitchen table with a lamp on it, two chairs and two bowls. Arch-Lich Vaelor gets to his feet when you come in, because one does.` },
      { if: flag("dream_1"), text: `You know this room. You have been here asleep: the lamp, the table, the two chairs. Now it's laid for supper. Arch-Lich Vaelor gets to his feet when you come in, because one does.` },
      `"{name}," he says. "Is this a good time?"`,
      { if: not(flag("knows_maker")), text: `He waits for you to nod. "I'd hoped someone would have told you. I made you. It ought to have been said by a person, sitting down."` },
      { if: flag("knows_maker"), text: `He waits for you to nod. "You only ever had the one question. It was very good."` },
      `He draws out the other chair. "You asked me why, that night, and I hadn't an answer. I have it now. I've set your place every evening since." He looks at the bowl. "It's only soup. I can't taste it. I'm told it wants something."`,
      { if: all(shard("cinder", "destroyed"), { visited: "cinder.binding" }), text: `At Emberfall you were left with the fact of a face. This is the face.` },
      { if: all(ECLIPSE, not(shard("cinder", "destroyed"))), text: `He has drawn the curtain on the red light, in case it bothers you.` },
    ],
    choices: [
      { id: "sit", label: "Sit down", do: [flag("knows_maker")], goto: "finale.case", text: `The chair has been re-caned recently. By hand, by someone learning.` },
      {
        id: "taste", label: "Taste it, and tell him what it wants", once: true, approach: "honest",
        check: { skill: "perception", dc: 13, tags: ["craft", "nature"], adv: { has: "vaelors_letter" } },
        success: { text: `"Salt," you say. The room goes very quiet. "Yes," says Vaelor. "I don't keep it in the house." He sits down rather carefully.`, do: [flag("fin_salt"), flag("knows_maker"), { xp: 30 }], goto: "finale.case" },
        fail: { text: `"Turnip?" you say. "It is turnip," he agrees, kindly, and pulls his own chair in.`, do: [flag("knows_maker")], goto: "finale.case" },
      },
      { id: "draw", label: "Stay on your feet, and draw", approach: "force", do: [flag("knows_maker")], goto: "finale.duel", text: `"Ah," says Vaelor. He moves the lamp to the windowsill, where it will be safe.` },
    ],
  },

  {
    id: "finale.case", region: "finale", title: "The Second Plate", backdrop: "throne", mood: "sorrow", speaker: "vaelor",
    text: [
      `"My sister Hanne's husband went out for salt," says Vaelor. "Back by Thursday, he said. She laid his place every night for eleven years. I learned to count on that plate."`,
      `You ask what became of him.`,
      `"Nothing became of him. He was in the next valley. He had a dog."`,
      { if: shard("hollow", "claimed"), text: `You knew that already. You carry the glass. You let him tell it.` },
      `He moves your spoon a quarter of an inch. "So I took up witnessing. Eleven thousand, four hundred and twelve promises. Nine hundred and six were kept."`,
      `You do the sum. "And I was generous," he says. "I counted death as keeping."`,
      { if: all(shard("drowned", "resolved"), not(shard("hollow", "claimed"))), text: `"You have been to Saint Orrin's. So you know what my name was worth."` },
      `"People tell me freedom is worth what it costs," says Vaelor. "It has never once been the person at the table who told me."`,
    ],
    choices: [
      {
        id: "stopped", label: "\"Someone stopped for me who hadn't promised.\"", once: true, approach: "honest",
        if: not(NO_MORNING),
        check: { skill: "persuasion", dc: 15, tags: ["truth", "charm"], adv: any(flag("fin_asked"), { has: "tamsins_ribbon" }) },
        success: {
          text: `"I was face down in the road. A girl stopped. She hadn't promised anybody, and she could have gone round." "Most did," says Vaelor. "I watched." "Then you saw her choose," you say. "You'd fix it so that she had to. I'd never have known." He picks up his spoon to answer, and puts it down again.`,
          do: [flag("fin_case"), { xp: 50 }], goto: "finale.wanting",
        },
        fail: { text: `"One girl," he says, with real warmth. "Yes. I am building it for her. She is twelve. How many of them do you think will stop for her?" You haven't a number.`, goto: "finale.wanting" },
      },
      {
        id: "told", label: "\"I'm told that a girl stopped for me.\"", if: NO_MORNING, once: true, approach: "honest",
        check: { skill: "persuasion", dc: 15, tags: ["truth", "charm"], adv: any(flag("fin_asked"), { has: "tamsins_ribbon" }) },
        success: {
          text: `"I gave that morning away," you say. "I've only her word for it. A girl stopped in the road, and she hadn't promised anyone." "And her word is enough for you?" says Vaelor. "It is because she could have lied," you say. He picks up his spoon to answer, and puts it down again.`,
          do: [flag("fin_case"), { xp: 50 }], goto: "finale.wanting",
        },
        fail: { text: `"You gave it away," he says, "and she still has to carry it for you. Every day, I should think." He isn't trying to win. It's only that he has seen it before.`, goto: "finale.wanting" },
      },
      {
        id: "drowned", label: "Tell him what you saw at Saint Orrin's", if: shard("drowned", "resolved"), once: true, approach: "honest",
        check: { skill: "religion", dc: 15, tags: ["truth", "lore", "holy"], adv: any(flag("wren_released"), { approval: ["wren", 10] }) },
        success: {
          text: `"Two hundred and fourteen people sat still because your name was on the page," you say. "You want everyone to sit that still." "They would have been right to," says Vaelor. "There would still have been a lake," you say. He looks toward it for some time.`,
          do: [flag("fin_case"), { xp: 50 }], goto: "finale.wanting",
        },
        fail: { text: `It comes out as a list of sad facts, and he knows them all by name. "I would have held back the lake," he says, "if anyone had thought to get its word."`, goto: "finale.wanting" },
      },
      {
        id: "pip", label: "\"Pip never promised me anything.\"", if: all({ companion: "pip" }, not(flag("pip_true_name"))), once: true, approach: "honest",
        check: { skill: "animal", dc: 14, tags: ["beast", "truth"], adv: { approval: ["pip", 10] } },
        success: {
          text: `"Never," Pip agrees, from under the table. "Not once. Been here the entire time." Vaelor lifts the cloth and looks. He knows every oath in the Vale by its number, and this hasn't got one. "How long?" he says at last. "What day is it?" says Pip.`,
          do: [flag("fin_case"), { xp: 50 }], goto: "finale.wanting",
        },
        fail: { text: `"Foxes leave," says Vaelor, gently. "I had one." Under the table Pip says something you are glad he can't translate.`, goto: "finale.wanting" },
      },
      {
        id: "name", label: "Tell him what Pip is really called", if: all({ companion: "pip" }, flag("pip_true_name")), once: true, approach: "honest",
        check: { skill: "insight", dc: 14, tags: ["beast", "truth", "mind"], adv: { approval: ["pip", 10] } },
        success: {
          text: `It is one word. He has heard it once before, and he knows just where he was standing. He lifts the tablecloth and looks. "It got left on the floor," says Pip. "Somebody had to look after it." "And you stayed," says Vaelor. "Nobody asked me to," says Pip.`,
          do: [flag("fin_case"), { xp: 50 }], goto: "finale.wanting",
        },
        fail: { text: `"I know what it is," says Vaelor. "I've been hearing it on the stairs for years." He doesn't look under the table, and he takes some care about not looking.`, goto: "finale.wanting" },
      },
      {
        id: "hanne", label: "Tell him what Hanne would say", once: true, approach: "pull",
        check: { skill: "persuasion", dc: 16, tags: ["charm", "mind"], adv: flag("fin_salt") },
        success: {
          text: `"She'd say her brother lives in a very tall house and still eats alone." You had seen where it would go in, and you put it there. He shuts his eyes. "That was well found," he says, after a while. "I made you able to find that."`,
          do: [flag("fin_case"), flag("fin_pulled")], goto: "finale.wanting",
        },
        fail: { text: `"No," he says. He is quite kind about it. "You may have anything else in this room."`, goto: "finale.wanting" },
      },
      { id: "nothing", label: "\"I don't have an answer to that.\"", approach: "honest", do: [{ if: not({ visited: "finale.wanting" }), do: [{ candor: 1 }] }], goto: "finale.wanting", text: `"No," says Vaelor. "I hadn't either. Thank you for not making one up." He gives you more soup.` },
    ],
  },

  {
    id: "finale.wanting", region: "finale", title: "What Happens to the Wanting", backdrop: "throne", mood: "tense", speaker: "vaelor",
    text: [
      `"So that is my answer. A world where he comes back on Thursday. I don't promise them joy. I promise somebody in the other chair."`,
      { if: flag("knows_coat"), text: `He nods at your sleeve. "There's a man in Harrow who sells buttons. That is his coat. I could have him home for supper."` },
      `You ask what a promise is worth if it can't be broken. "I hear that a good deal," he says. "Generally from people with their coats on."`,
      `You ask about the man who shouldn't come back, the one with the fists. "He swore to cherish her. He'd find that he had to."`,
      `So you ask about the one with nothing to run from, who only wants to go.`,
      `The lamp needs trimming. He trims it. "It would pass," he says. "The wanting would."`,
      { if: all(ECLIPSE, not(flag("knows_coat"))), text: `Under the window people go by on the road with their eyes open, asleep.` },
    ],
    choices: [
      {
        id: "buttons", label: "\"He'd come home. She would see his face.\"", if: flag("knows_coat"), once: true, approach: "honest",
        check: { skill: "insight", dc: 15, tags: ["truth", "mind"], adv: any(flag("tamsin_knows"), flag("vaelor_laughed")) },
        success: {
          text: `"He'd sit down and eat," you say, "and look at the door, and Tamsin would see him look. She sees everything." Vaelor's hand is flat on the table. "He would stop looking," he says. "In time." "Yes," you say. "And she'd see him stop."`,
          do: [flag("fin_wanting"), { xp: 60 }], goto: "finale.left",
        },
        fail: { text: `"She has been waiting nine years," says Vaelor. "You may go down and tell her what you've turned down on her behalf." You can't, quite, think how you'd begin.`, goto: "finale.left" },
      },
      {
        id: "girl", label: "\"There's a girl at your gate who can't sit down.\"", if: WALKING, once: true, approach: "honest",
        check: { skill: "persuasion", dc: 14, tags: ["truth", "heal"] },
        success: {
          text: `He goes to the window. He has been looking out all night, and hadn't thought to look down. "She said she'd look after me," you say. "Make it let go of her." "I can't," says Vaelor. "That's what it is for." It's very quiet after he has said it.`,
          do: [flag("fin_wanting"), { xp: 60 }], goto: "finale.left",
        },
        fail: { text: `"She wants to be there," he says. "She was on her way before the moon was. You must know that." You do know that. It's what makes it so hard to say what is wrong with it.`, goto: "finale.left" },
      },
      {
        id: "signature", label: "\"They had contracts at Emberfall, too.\"", if: shard("cinder", "resolved"), once: true, approach: "honest",
        check: { skill: "history", dc: 16, tags: ["truth", "lore"], adv: ISOLDE },
        success: {
          text: `"The owner signed things she hadn't read," you say. "The rest signed because they were hungry. You'd have held them all to it, until they stopped minding." He looks at his hands. "I witnessed some of those," he says. "I noted that they shook. I put it down to the cold."`,
          do: [flag("fin_wanting"), { xp: 50 }], goto: "finale.left",
        },
        fail: { text: `"The owners swore as well," he says. "They'd be held. Every wage paid, every rail mended." It is a good answer. You need a minute with it, and he goes on to the next thing.`, goto: "finale.left" },
      },
      {
        id: "release", label: "\"I let someone go on my way here.\"", once: true, approach: "honest",
        if: all(LET_GO, not(WALKING)),
        check: { skill: "persuasion", dc: 14, tags: ["truth", "holy"] },
        success: {
          text: `"It took one sentence," you say. "An oathkeeper can do that, I think." "It's in the rite," he agrees. "Page two." "How many did you let go?" He is a careful man. He gets the book down and looks. "Nobody asked me," he says. Then: "I ought to have told them they could ask."`,
          do: [flag("fin_wanting"), { xp: 50 }], goto: "finale.left",
        },
        fail: { text: `"And were they happy, after?" he asks. He wants to know. You tell him the truth, which is that you didn't stay to see. "No," he says. "One doesn't."`, goto: "finale.left" },
      },
      {
        id: "bell", label: "\"Call one of your knights and ask it.\"", if: not(all(flag("knows_coat"), any(LET_GO, WALKING), shard("cinder", "resolved"))), once: true, approach: "honest",
        check: { skill: "insight", dc: 17, tags: ["mind", "truth"], adv: any(flag("fin_knight"), flag("fin_giant")) },
        success: {
          text: `He rings a small bell. "Do you still want to go home?" he asks the knight, and it is some time finding the place where that was kept. "I said I'd stand there, sir," it says. "I can't find the other thing." He asks it to sit down. It has forgotten how.`,
          do: [flag("fin_wanting"), { xp: 60 }], goto: "finale.left",
        },
        fail: { text: `The knight comes when he rings. "Quite content, sir," it says, and it is, and nobody in the room enjoys it. "There," says Vaelor, less firmly than he'd like.`, goto: "finale.left" },
      },
      {
        id: "echo", label: "Agree with him, in his own voice", once: true, approach: "pull",
        check: { skill: "performance", dc: 16, tags: ["illusion", "music", "fear"] },
        success: {
          text: `"Let it pass, then," you say, exactly as he'd say it. "They'll be so much easier to love." You watch him hear it. "That's me to the life," he says. He has turned his chair a little away from you.`,
          do: [flag("fin_wanting"), flag("fin_pulled")], goto: "finale.left",
        },
        fail: { text: `"I don't drop my voice at the end," says Vaelor. "But thank you. It's a long time since anyone did me."`, goto: "finale.left" },
      },
      { id: "thank", label: "\"Some of them would thank you.\"", approach: "honest", do: [{ if: not({ visited: "finale.left" }), do: [{ candor: 1 }] }], goto: "finale.left", text: `"Yes," he says, and has to look at the wall. "They would. I'd hoped it would be you that saw it." It is true, and saying it has cost you the point.` },
    ],
  },

  {
    id: "finale.left", region: "finale", title: "The One Who Left", backdrop: "throne", mood: "sorrow", speaker: "vaelor",
    text: [
      `He collects the bowls. With his back to you he says, "You left as well. I don't say it to wound."`,
      { if: flag("asked_lullabies"), text: `So you ask about the lullabies, in person.` },
      `He pours out the hot water. "The lullabies were me. I hadn't any, so I went door to door for them. I read to you by day, so you'd have words. The singing wasn't for anything."`,
      { if: not(any(flag("hollow_read_making"), flag("asked_lullabies"))), text: `You had wondered.` },
      { if: flag("hollow_read_making"), text: `You knew that. It's different, hearing it.` },
      `"Then I asked you for one word, and you asked me why, and I pressed harder. I think about that. There was a noise like a plate going, and nobody on the table. You might have said goodbye."`,
      { if: { vow: true }, text: `"You did say something," he adds. "Not to me. I heard it go past. '{vow}' It's the only promise I ever witnessed that nobody had asked for. I've two columns, you know. Kept and broken. I never knew where to put it."` },
      { if: flag("hollow_wrote_page"), text: `"You put a full stop on my sentence," he adds. "I'd been years trying to finish it."` },
      { if: all(flag("read_file"), not(flag("hollow_wrote_page"))), text: `Your file has the goat in it, and the pears. It doesn't say who was singing.` },
      { if: all(not(flag("read_file")), not(flag("hollow_wrote_page")), not(shard("cinder", "bargained"))), text: `Nobody has told you a story about when you were small before. You suppose you were small.` },
      { if: all(not(flag("read_file")), not(flag("hollow_wrote_page")), shard("cinder", "bargained")), text: `You feel about for the part of you that minds. It's in Emberfall, keeping an oven warm.` },
    ],
    choices: [
      { id: "vow_kept", label: "\"I kept it.\"", if: all({ vow: true }, not(flag("fin_vow"))), once: true, do: [flag("fin_vow")], text: `He looks at you the way you'd look at a clock that had struck thirteen and been right. "Nobody made you," says Vaelor. "No," you say. He looks for his pen, and finds it, and then doesn't seem to want it.` },
      { id: "vow_broke", label: "\"I broke it.\"", if: all({ vow: true }, not(flag("fin_vow"))), once: true, do: [flag("fin_vow")], text: `"I broke it," you say. "When?" You tell him when. He waits for the rest of it, and there isn't any. You're still sitting there. "And you came to tell me so," he says slowly. In all his ledgers there's no mark for that.` },
      { id: "vow_yet", label: "\"I don't know yet.\"", if: all({ vow: true }, not(flag("fin_vow"))), once: true, do: [flag("fin_vow")], text: `"No," says Vaelor, after a moment. "No, you wouldn't, would you? You aren't finished." He says it as if somebody had shown him the far side of a coin he'd been carrying for years.` },
      {
        id: "both", label: "\"I'm sorry I left. I would still ask why.\"", once: true, approach: "honest",
        check: { skill: "persuasion", dc: 17, tags: ["truth", "heal"], adv: any({ candor: 8 }, flag("fin_salt")) },
        success: {
          text: `"Both?" says Vaelor. "Both," you say. He turns round with the dishcloth in his hands. Eleven thousand promises, and it doesn't look as if anyone has ever offered him both.`,
          do: [flag("fin_left"), { xp: 60 }], goto: "finale.hinge",
        },
        fail: { text: `It comes out in the wrong order, and he only hears the end of it. He nods. He has had practice.`, goto: "finale.hinge" },
      },
      {
        id: "margin", label: "\"The file doesn't say that I asked.\"", if: flag("read_file"), once: true, approach: "honest",
        check: { skill: "investigation", dc: 15, tags: ["lore", "truth", "mind"], adv: any({ approval: ["archivist", 10] }, flag("hollow_draft_done")) },
        success: {
          text: `"I had them take it out," he says. He finds the chair behind him. "I told the Library it was a flaw in the casting. It was the only part of you I hadn't put there. I was..." He goes looking for the word, through nine hundred languages. "Proud, I think. I was so frightened."`,
          do: [flag("fin_left"), { xp: 60 }], goto: "finale.hinge",
        },
        fail: { text: `"Doesn't it?" he says, politely, to the sink. You have caught him in something, and he has gone behind his manners, and you can't get him out.`, goto: "finale.hinge" },
      },
      {
        id: "tell", label: "\"I burned the file. You tell me who I was.\"", if: flag("burned_file"), once: true, approach: "honest",
        check: { skill: "insight", dc: 15, tags: ["truth", "music"], adv: { candor: 6 } },
        success: {
          text: `He does. You liked the seed catalogues. You liked the goat. The first hour you were awake you asked why it was cold, and who had named the stars, and whether they'd minded. Nowhere in it are you obedient. You see him notice that.`,
          do: [flag("fin_left"), { xp: 60 }], goto: "finale.hinge",
        },
        fail: { text: `"I shouldn't like to get it wrong," he says, and dries the same bowl twice, and doesn't tell you.`, goto: "finale.hinge" },
      },
      {
        id: "father", label: "Call him what he wants to be called", once: true, approach: "pull",
        check: { skill: "deception", dc: 16, tags: ["charm", "mind"] },
        success: {
          text: `"Father," you say, the way a child would. The cloth stops. You had never seen a dead man hope before, and it took you two syllables.`,
          do: [flag("fin_left"), flag("fin_pulled")], goto: "finale.hinge",
        },
        fail: { text: `"Don't," he says. "Not as a tool. I'd have liked it too much."`, goto: "finale.hinge" },
      },
      { id: "unsure", label: "\"I don't know why I went.\"", approach: "honest", do: [{ if: not({ visited: "finale.hinge" }), do: [{ candor: 1 }] }], goto: "finale.hinge", text: `"I've turned it over a good deal," says Vaelor, "and I don't either." For a moment there are two of you in the room not knowing, and it is almost company.` },
    ],
  },

  {
    id: "finale.hinge", region: "finale", title: "The Lamp Between You", backdrop: "throne", mood: "tense", speaker: "vaelor",
    text: [
      `He sits down across from you and folds what is left of his hands. The lamp is between you.`,
      { if: ALL_POINTS, text: `He has run out of answers, and he's too honest to start again from the top.` },
      { if: all(ANY_POINT, not(ALL_POINTS)), text: `Some of it has reached him. He is walking round it, looking for the door.` },
      { if: not(ANY_POINT), text: `None of it has moved him. You aren't certain that it should have.` },
      { if: flag("fin_pulled"), text: `"You found the soft place very quickly tonight," he says. "I did notice. I made you to be good at it, so I can hardly complain."` },
      { if: flag("hollow_mirror_sent"), text: `"You sent me your copy," he adds. "It agreed with me about everything. I lasted until supper."` },
      `"Come home," he says. "I would sooner finish this with you than do it to you."`,
      { if: LOOSE, text: `Below, the loose chains are still coming in. He doesn't need your yes for all of it. He would just like to have it.` },
      { if: all({ shards: 3 }, not(NOTHING_LEFT)), text: `The chains are quiet. He can't do it without you now, and he has the grace to say so.` },
      { if: NOTHING_LEFT, text: `"You've left me nothing to do it with but yourself," he says. "So I am asking."` },
    ],
    choices: [
      {
        id: "lay_down", label: "Ask him to put it down", if: all(ALL_POINTS, not(flag("fin_pulled"))), once: true, approach: "honest",
        check: { skill: "insight", dc: 17, tags: ["truth", "heal", "holy"], adv: any({ candor: 8 }, flag("fin_salt"), flag("fin_open"), { shards: 3 }) },
        success: {
          text: `"It was you at the table," you say. "All that time. Counting on a plate." He doesn't answer for so long that the lamp dips. "I'm so tired," says Vaelor, as though he had read it somewhere about himself. In your chest the brand stops pulling.`,
          do: [flag("vaelor_won"), { xp: 200 }], goto: "finale.question",
        },
        fail: { text: `"Not yet," he says. He says it as a kindness. "Very nearly. Not yet."` },
      },
      {
        id: "terms", label: "Offer him terms", if: any(ANY_POINT, anyShard("bargained")), once: true, approach: "honest",
        check: { skill: "persuasion", dc: 16, tags: ["lore", "truth", "charm"], adv: any(ALL_POINTS, anyShard("bargained"), flag("fin_went_back")) },
        success: {
          text: `"Something short of forever," you say. "Something short of everyone. We could start there." He laughs, and dust comes out. "You'll want it witnessed," he says, and gets up to look for a pen. He is, you realise, enjoying himself.`,
          do: [flag("vaelor_accord"), { xp: 150 }], goto: "finale.question",
        },
        fail: { text: `"I have seen what people do with clauses," says Vaelor. "I have a room of it downstairs."` },
      },
      {
        id: "stay", label: "Promise him you'll stay", if: any(flag("fin_pulled"), { strings: 3 }), once: true, approach: "pull",
        check: { skill: "deception", dc: 17, tags: ["charm", "illusion", "mind"] },
        success: {
          text: `You say it beautifully. He asks you to say it again, and you do. He opens the book. The last line in it was a promise made to him, with the name cut out. Under that he writes yours: eleven thousand, four hundred and thirteen.`,
          do: [flag("vaelor_accord"), flag("fin_lied")], goto: "finale.question",
        },
        fail: { text: `He has the pen in his hand before he hears it. "Ah," he says, and lays the pen down. "That one I know in every voice there is."` },
      },
      { id: "stand", label: "\"Then I have to stop you.\"", approach: "force", goto: "finale.duel", text: `"I know," says Vaelor. "I'd think less of you." He moves the lamp to the windowsill, where it will be safe.` },
      { id: "leave", label: "Leave. Nobody has locked the door.", goto: "hub.square", text: `"It was never locked," he says. "I would like that understood. Take a light. The ninth stair is out."` },
    ],
  },

  // ------------------------------------------------------------------ the fight
  {
    id: "finale.duel", region: "finale", title: "After You", backdrop: "throne", mood: "battle", speaker: "vaelor",
    enter: [{ if: LOOSE, do: [{ damage: "3d6", type: "force", text: "Under the floor the loose chains snap tight, and take you with them." }] }],
    text: [
      `The coat comes off and is hung up. Under it is a tall man's worth of old bones, wired at the wrists by someone who had to learn how.`,
      `"I will stop the moment you ask me to," says Vaelor. "I'd be grateful for the same." The lamp is safe on the sill. Nobody thought about the bowls.`,
      { if: LOOSE, text: `Under the floor, the chains go tight.` },
    ],
    combat: { enemies: ["vaelor"], win: "finale.moment", lose: "finale.fallen", intro: "He bows first. It is not a trick. He just does." },
  },

  {
    id: "finale.moment", region: "finale", title: "One Moment, Please", backdrop: "throne", mood: "battle", speaker: "vaelor",
    enter: [{ rest: "short" }],
    text: [
      `He goes down on one knee in the crockery and holds up a finger: one moment, please.`,
      `"That was the polite part of me," he says. "I'm afraid it was holding the rest shut. Do get your breath." He waits while you do. He really does wait.`,
      `Then ten thousand, five hundred and six broken promises stand up inside his ribs.`,
    ],
    combat: { enemies: ["vaelor_unbound"], win: "finale.after", lose: "finale.fallen", intro: "It has his voice, and none of his patience. It is still saying please." },
  },

  {
    id: "finale.fallen", region: "finale", title: "The Blanket", backdrop: "throne", mood: "calm", speaker: "vaelor",
    enter: [{ heal: "full" }],
    text: [
      `You wake in the second chair with a blanket round you.`,
      { if: not(flag("dream_4")), text: `"I'd meant there to be one the first time," says Vaelor.` },
      { if: flag("took_blanket"), text: `"That's the other one," says Vaelor. "I hemmed two, in the end."` },
      { if: flag("vaelor_blanket"), text: `You know it. You put it round him once, when you were both asleep. "My turn," says Vaelor.` },
      `Somebody has cleaned your weapon and set it on the table with the hilt toward you.`,
      { if: not({ visited: "finale.duel" }), text: `"They carried you up," he says. "I hope you don't mind. I asked them to be careful of the ninth stair."` },
      { if: { visited: "finale.duel" }, text: `"You fell, and the lamp fell," he says. "I could only catch one. I'm sorry. I did go back for you."` },
      `He hasn't touched the brand. It would have been easy. "I'd like your yes," he says. "I've had a great deal of the other thing."`,
      `The door is open behind you. He sees you see it. "It was never locked," he says.`,
    ],
    choices: [
      { id: "eat", label: "Eat something. Then talk.", if: not({ visited: "finale.hinge" }), goto: "finale.table", text: `It does want something.` },
      { id: "talk", label: "\"Where were we?\"", if: { visited: "finale.hinge" }, goto: "finale.hinge", text: `"I had just asked you to come home," says Vaelor.` },
      { id: "again", label: "Pick up your weapon again", if: { visited: "finale.duel" }, approach: "force", do: [{ rest: "short" }], goto: "finale.duel", text: `"Take your time," he says, and hangs his coat up.` },
      { id: "yes", label: "Say yes. You are very tired.", goto: "finale.everyone", text: `You say it. He doesn't cheer. He puts his hand over yours, the way you would at a bedside.` },
      { id: "home", label: "Go home by the open door", goto: "hub.square", text: `He gives you a lamp for the stairs. He watches from the window until you're past the bend, and so, presumably, he sees you look back.` },
    ],
  },

  {
    id: "finale.after", region: "finale", title: "What Is Left", backdrop: "throne", mood: "sorrow", speaker: "vaelor",
    text: [
      `It ends with the two of you on the floor. There's very little of him: some wire, some bones, a skull with a dent over one eye.`,
      `"Apple tree," he says, when he sees you looking. "I was six."`,
      `One hand is feeling along the boards for the second spoon. "I'd ask you to look after them," he says, "but you would only ask me why."`,
      { if: { has: "oathkeeper_blade" }, text: `He won't take the sword back. "I only ever wore it to weddings," he says.` },
      { if: COMPANY, text: `Behind you somebody has picked up the lamp. It is still lit.` },
    ],
    choices: [
      { id: "help", label: "Help him back into his chair", do: [flag("vaelor_spared"), { xp: 100 }], goto: "finale.question", text: `He weighs what a coat weighs. One of the chair legs has gone. You fold up a page of the ledger and wedge it, and he lets you.` },
      {
        id: "terms", label: "Ask him if he'd still like to talk", if: ANY_POINT, once: true, approach: "honest",
        check: { skill: "insight", dc: 15, tags: ["truth", "heal"], adv: { candor: 8 } },
        success: { text: `"Now?" says Vaelor. He gives it real thought. "Yes," he says. "I find there's less in the way." You help him up. He asks if the soup survived.`, do: [flag("vaelor_spared"), flag("vaelor_accord"), { xp: 120 }], goto: "finale.question" },
        fail: { text: `"I'm not at my best," he says, with dignity, from under the table. You put him back in his chair. That will have to do.`, do: [flag("vaelor_spared"), { xp: 60 }], goto: "finale.question" },
      },
      { id: "end", label: "End it", approach: "force", do: [flag("vaelor_slain"), { xp: 100 }], goto: "finale.question", text: `He sees what you've decided and nods, and gets the spoon back onto the table first. "Thank you for coming," he says. You wish he hadn't.` },
    ],
  },

  // ------------------------------------------------------------------ the last question
  {
    id: "finale.question", region: "finale", title: "The Question", backdrop: "throne", mood: "wonder",
    text: [
      { if: not(shard("cinder", "claimed")), text: `The brand has fallen into step with your heart. It was always a little out. Now that it isn't, the quiet is enormous.` },
      { if: shard("cinder", "claimed"), text: `The brand has kept time with your heart since Emberfall, and you have been certain ever since. You aren't now. It is a great relief.` },
      { if: ALIVE, text: `Vaelor turns up the lamp so that he can see your face. "I put this to you once before," he says, "and I phrased it as an order. I have thought about that." So he asks.` },
      { if: SLAIN, text: `There's nobody left to ask it, and it gets asked anyway. The scribe has written it at the top of a clean page and turned the book to face you.` },
      `What do you want to do with a purpose you did not choose?`,
      { if: all(flag("fire_3"), not(shard("drowned", "claimed")), not(shard("hollow", "claimed"))), text: `You have been asked it three times already, under a table, and over two cups, and by a man with a folded order. This one is for the record.` },
      { if: shard("drowned", "claimed"), text: `Behind your breastbone somebody moves that the question be put, and is seconded.` },
      { if: all(shard("hollow", "claimed"), not(shard("drowned", "claimed"))), text: `You carry the glass that knows everyone. You look yourself up in it. It shows you a table and a lamp.` },
      { if: LOOSE, text: `Below, the last loose chain has stopped moving, to listen.` },
      { if: ECLIPSE, text: `Outside, the moon is red and in no hurry.` },
    ],
    choices: [
      { id: "break", label: "Break it", goto: "finale.break" },
      { id: "rewrite", label: "Take it up, in my own words", if: any({ candor: 6 }, flag("vaelor_won"), anyShard("claimed")), goto: "finale.rewrite" },
      { id: "hands", label: "\"It isn't only mine to answer.\"", goto: "finale.hands" },
      { id: "home", label: "\"I'd like to go now, please.\"", goto: "finale.down" },
    ],
  },

  {
    id: "finale.hands", region: "finale", title: "Other Hands", backdrop: "throne", mood: "wonder",
    text: [
      `So it comes out onto the table, where everyone can see it. An oath with nobody in it is about the size of a loaf, and gives off the heat of a sleeping animal. It wants a keeper. It isn't particular.`,
      { if: ALIVE, text: `"I can hold the moon until you've decided," says Vaelor. "Do take your time. Within reason."` },
      { if: SLAIN, text: `His chair is empty, and a little way out from the table, as if he'd gone to see to the stove.` },
      { if: { companion: "isolde" }, text: `"If you hand that to management," says Isolde, "I'm walking."` },
      { if: flag("fin_giant"), text: `Down the stairs you can hear the giant trying out a chair.` },
    ],
    choices: [
      { id: "everyone", label: "Give it to everyone, whole", goto: "finale.everyone" },
      { id: "apiece", label: "Break it up. One each.", if: all(ALIVE, any(flag("vaelor_accord"), flag("vaelor_won"))), goto: "finale.apiece" },
      { id: "keeper", label: "Sit down in the other chair, and hold it", goto: "finale.keeper" },
      { id: "rest", label: "\"Vaelor. What did you promise Hanne?\"", if: all(ALIVE, any(flag("vaelor_won"), flag("vaelor_spared"), all(flag("vaelor_accord"), not(flag("fin_lied"))))), goto: "finale.rest" },
      { id: "back", label: "Think again", goto: "finale.question" },
    ],
  },

  {
    id: "finale.down", region: "finale", title: "The Open Door", backdrop: "tower", mood: "calm",
    text: [
      `You get up. The Oath stays on the table, and nothing happens, and it goes on happening all the way to the door.`,
      { if: all(ALIVE, not(flag("fin_lied"))), text: `"You're allowed," says Vaelor, after a moment. It is clearly the first time he has said it to anyone.` },
      { if: all(ALIVE, flag("fin_lied")), text: `"You said that you'd stay," says Vaelor. He isn't arguing. He is checking the book.` },
      `From the window seat you can see every road in the Vale. One goes to the Lantern, where the side door will be on the latch and Mira will deny having left it. The others go to places where nobody has ever said your name.`,
    ],
    choices: [
      { id: "inn", label: "Take the road to the Lantern", if: any(FRIENDS, { has: "miras_coat" }, { approval: ["tamsin", 10] }), goto: "finale.inn" },
      { id: "road", label: "Take one of the others", goto: "finale.road" },
      { id: "back", label: "Go back and sit down", goto: "finale.question" },
    ],
  },

  // ------------------------------------------------------------------ one go
  {
    id: "finale.break", region: "finale", title: "The Broken Oath", backdrop: "throne", mood: "wonder",
    text: [
      `You pick it up in both hands. You ask it why. It hasn't got an answer ready either, so you close your hands.`,
      `The brand goes out. You hadn't known it was giving light until the room is darker.`,
      { if: ALIVE, text: `Vaelor makes a small sound. "That was what fetched you back," he says. "Each time you fell. There's only the one of you now."` },
      { if: SLAIN, text: `It was the thing that fetched you back, each time you fell. You understand that quite clearly now. There is one of you, for one go.` },
      { if: LOOSE, text: `Far off, the anchors you never reached let go of whatever they'd been holding. Some of it was holding up roofs.` },
      `Your heart does a beat by itself. It waits. It does another.`,
    ],
    choices: [
      { id: "goodbye", label: "Say goodbye to him, this time", if: ALIVE, approach: "honest", do: [flag("fin_goodbye")], goto: "finale.break_end", text: `"Goodbye," you say. He has to take hold of the table. "Goodbye," says Vaelor. "Yes. Thank you. Goodbye."` },
      { id: "wash", label: "Wash the two bowls before you go", if: SLAIN, goto: "finale.break_end", text: `You dry them and put them on the shelf, one inside the other.` },
      { id: "stairs", label: "Go down and see what held", goto: "finale.break_end", text: `You take the stairs one at a time, holding the rail. You have never held the rail before.` },
    ],
  },
  {
    id: "finale.break_end", region: "finale", title: "One Go", backdrop: "dawn", mood: "triumph",
    enter: finish("unbound"),
    text: [
      `Some promises in the Vale break that morning and some don't, and for the first time you can't feel which.`,
      `You cut your thumb slicing bread at the Lantern, and it goes on bleeding, and you show everybody. No one is as interested as you are.`,
      { if: FRIENDS, text: `Mira finds a bandage, and doesn't write it down.` },
      { if: not(FRIENDS), text: `Mira hands you a cloth and adds it to your bill.` },
      { if: TAMSIN, text: `Tamsin makes you promise to be careful. You say you'll try. She says that isn't the same thing. You agree that it isn't.` },
      { if: flag("foundry_burned"), text: `Emberfall is still smoking. You go over most days with a shovel.` },
      { if: all(ISOLDE, not(flag("foundry_burned"))), text: `Isolde writes that Emberfall has voted on something. It took nine hours, and she'd like to strangle every one of them, and it was the best day of her life.` },
      { if: flag("fin_goodbye"), text: `The lamp in the Spire burns until noon, and is put out by hand.` },
    ],
    choices: after(`The bandage comes off in a week. There is a scar. You are extremely proud of it, all the way across the square.`),
  },

  // ------------------------------------------------------------------ a promise with a door in it
  {
    id: "finale.rewrite", region: "finale", title: "In Your Own Words", backdrop: "throne", mood: "wonder",
    text: [
      `You have hundreds of languages, and you write it in the one Tamsin reads, so that she can check it.`,
      `I will come when I can. I'll tell you when I can't. If I have to go, I will say so to your face, and I'll say why.`,
      `There was a line about forever. You crossed it out and left the crossing-out showing.`,
      { if: ALIVE, text: `Vaelor reads it twice. "There's a door in it," he says. "Yes." "What is to stop you using it?" "Nothing." He reads it a third time.` },
      { if: SLAIN, text: `There's nobody to witness it. You read it aloud to the other chair, because somebody ought to have heard.` },
      { if: anyShard("claimed"), text: `You press the shard to the foot of the page, for a seal. It hisses, and holds.` },
    ],
    choices: [
      { id: "sign", label: "Sign it", goto: "finale.rewrite_end", text: `You sign it {name}. It's the first time you have written it down.` },
      { id: "fuss", label: "Change one more word first", goto: "finale.rewrite_end", text: `You cross out "will" and put "mean to". It's worse. You put it back, and sign.` },
    ],
  },
  {
    id: "finale.rewrite_end", region: "finale", title: "A Promise With a Door in It", backdrop: "tavern", mood: "wonder",
    enter: finish("rewritten"),
    text: [
      `The brand beats when you ask it to. Keeping your word on purpose turns out to be mostly a matter of turning up.`,
      `The second winter, you have to go. You tell Mira so, to her face, and why, and she hears you out with her arms folded. It would have been much easier to slip away at night. When you come back in April nobody has hung anything on your hook.`,
      { if: all(TAMSIN, not(NO_MORNING)), text: `Tamsin keeps a copy in her boot and quotes it at you. Clause two, usually.` },
      { if: NO_MORNING, text: `Tamsin tells you about the morning she found you. She does the stick. You ask for it most weeks.` },
      { if: ISOLDE, text: `Isolde has it printed on the back of every contract in Emberfall.` },
      { if: shard("hollow", "destroyed"), text: `The Archivist, who has a face now and forgets things, has asked you for a copy four times.` },
      { if: all(any({ approval: ["archivist", 5] }, shard("hollow", "bargained")), not(shard("hollow", "destroyed"))), text: `The Archivist has filed it under Unfinished, which you're told is the good shelf.` },
      { if: ALIVE, text: `Vaelor writes to you on Thursdays. You write back, most Thursdays.` },
    ],
    choices: after(`You said you'd be in the square by nine. It's ten to. You go and get your boots.`),
  },

  // ------------------------------------------------------------------ the second bowl
  {
    id: "finale.keeper", region: "finale", title: "The Other Chair", backdrop: "throne", mood: "calm",
    text: [
      `The chair is lower than it looks. The Oath climbs into your lap like a cat that has made up its mind, and goes to sleep. That's all it wants: someone sitting with it when the sun goes down. If it wakes at dusk and the chair is empty, it will go out looking for people.`,
      { if: all(ALIVE, not(flag("fin_lied"))), text: `Vaelor stands about with nothing in his hands. "What do I do now?" he says. You tell him you don't know. He takes the stairs one at a time. At the ninth you hear him laugh.` },
      { if: all(ALIVE, flag("fin_lied")), text: `Vaelor shuts the book on eleven thousand, four hundred and thirteen. "Kept," he says, and has to sit on the stairs. You hadn't meant it when you said it. You don't tell him.` },
      { if: SLAIN, text: `You put his bowl away on the shelf. After a while you get up and put it back.` },
    ],
    choices: [
      { id: "salt", label: "Send word down that you need salt", goto: "finale.keeper_years", text: `By Thursday there's a sack of it outside the gate, with Tamsin sitting on it.` },
      { id: "nobody", label: "Tell them not to trouble themselves", goto: "finale.keeper_years", text: `Tamsin comes anyway, on Thursday, with a sack on her shoulder. "Mira says soup's pointless without," she says.` },
    ],
  },
  {
    id: "finale.keeper_years", region: "finale", title: "Thursdays", backdrop: "tower", mood: "calm",
    text: [
      `She comes up on Thursdays and gives you the news. She is twelve, and then she's fifteen and brings a book to argue about, and then she's nineteen and brings a young man who is frightened of you and trying hard not to be.`,
      `Down there people break their word, and mend it, and have no idea what is asleep in your lap. It's a good job. You are good at it.`,
      { if: shard("drowned", "claimed"), text: `You have two hundred and fourteen people in for company, and Hob Tallis has talked you through mending the ninth stair.` },
      { if: { companion: "pip" }, text: `Pip has the window seat, and has never said why.` },
      { if: all(any({ companion: "oren" }, flag("oren_prays")), not(shard("drowned", "claimed"))), text: `Oren comes at midwinter, knee and all, and sits the dusk out with you.` },
      { if: all(ISOLDE, not(flag("fin_inkwell"))), text: `Isolde sends up a better chair. You don't use it, and you don't tell her.` },
      { if: flag("fin_inkwell"), text: `Some mornings you go down and sit across from the scribe, and use the second inkwell.` },
    ],
    choices: [
      { id: "free", label: "Tell her she doesn't have to keep coming", approach: "honest", goto: "finale.keeper_end", text: `"I know I don't," says Tamsin. She looks at you as if you'd said it in some other language, and for once you haven't got the word.` },
      { id: "when", label: "Ask her when she'll be back", goto: "finale.keeper_end", text: `"Thursday," she says. It's out before either of you hears it.` },
    ],
  },
  {
    id: "finale.keeper_end", region: "finale", title: "The Second Bowl", backdrop: "throne", mood: "sorrow",
    enter: finish("keeper"),
    text: [
      `She has moved to the coast. There's a daughter. It's a long road with a small child, so she writes, and the letters are good, and then they are good and shorter. That's all right. That is what it was for.`,
      `The salt runs out in the spring. You could send down for some.`,
      `On Thursday you lay two places. It isn't a reproach. You had always thought it was. It's only somewhere to put your eyes.`,
      { if: all(ALIVE, not(flag("fin_lied"))), text: `There's a card from Vaelor, who has seen the sea. He thinks you would like it.` },
      { if: { companion: "pip" }, text: `"Nobody coming?" says Pip. "Not today," you say. Pip doesn't go anywhere either.` },
      `The sun goes down. You're in the chair.`,
    ],
    choices: after(`Morning. Dusk is hours off, the lamp wants oil, and Ashveil sells oil. You take the stairs down.`),
  },

  // ------------------------------------------------------------------ page two
  {
    id: "finale.rest", region: "finale", title: "Page Two", backdrop: "throne", mood: "sorrow", speaker: "vaelor",
    text: [
      `He doesn't have to look it up. "That I'd mend it," says Vaelor. "So that nobody would ever have to sit there like that again."`,
      `"How old were you?"`,
      `"Nine."`,
      `An oathkeeper can let people go. It's on page two of the rite. Nobody has ever done it for him. He holds out his hands, not very sure of how, and you find that you know the words, so he must have taught you.`,
      `"You did what you could with it," you tell him. "It's finished. You can put it down."`,
      `He looks at his hands. "Oh," he says.`,
    ],
    choices: [
      { id: "stay", label: "Sit with him until the lamp burns down", goto: "finale.rest_end", text: `He tells you about the apple tree. You've no idea how long you sit there. It is the opposite of waiting.` },
      { id: "song", label: "Ask if there's a lullaby you don't know", do: [flag("fin_lullaby")], goto: "finale.rest_end", text: `"There's one I made up," he says. "I left it out. It isn't very good." He sings it. It isn't. You learn it.` },
    ],
  },
  {
    id: "finale.rest_end", region: "finale", title: "Back by Thursday", backdrop: "dawn", mood: "sorrow",
    enter: finish("rest"),
    text: [
      `He goes a little before dawn, halfway through a sentence. The knights line the stairs. One of them is crying, and is very interested to find that out.`,
      `You bury his coat beside Hanne and leave a bag of salt on the stone. You feel foolish, and you leave it there.`,
      { if: any({ companion: "oren" }, flag("oren_prays")), text: `Oren says the words, after asking whether anyone would mind.` },
      { if: TAMSIN, text: `Tamsin has picked the flowers. "He was your dad, sort of," she says. You say, sort of.` },
      { if: flag("fin_lullaby"), text: `On the way home you catch yourself humming the one that isn't very good.` },
      `The brand fades to a scar that itches in cold weather. You still don't know what you're for. You ask around, and it turns out nobody else does either, and the baker gets quite upset.`,
    ],
    choices: after(`You take the baker some flowers. It seems only fair. The square is just getting started.`),
  },

  // ------------------------------------------------------------------ everyone home
  {
    id: "finale.everyone", region: "finale", title: "The Roads at Night", backdrop: "tower", mood: "wonder",
    text: [
      `You lift it up to the window and let go, and it goes into everyone at once, the way the smell of bread goes into a house. It doesn't hurt. People stop in doorways as though they had remembered something.`,
      `In the next valley a man who went out for something, years ago, puts down his cup and starts for home.`,
      { if: ALIVE, text: `Vaelor has both hands on the windowsill. "They're coming back," he says. "Look at the roads. Oh, look." The roads are full of lanterns. You have never seen anyone so happy.` },
      { if: SLAIN, text: `You stand at the window where he used to stand. The roads are full of lanterns, all of them coming home. He ought to have seen it. You think that, and you mean it.` },
    ],
    choices: [
      { id: "watch", label: "Watch until the last lantern is in", goto: "finale.everyone_end", text: `It takes until morning. Somewhere below, a great many doors are opened, and a great many people say the same thing.` },
      { id: "down", label: "Go down and see their faces", goto: "finale.everyone_end", text: `They're glad. You look for something else in it, carefully, and all you find is that they're glad.` },
    ],
  },
  {
    id: "finale.everyone_end", region: "finale", title: "Everyone Home", backdrop: "tavern", mood: "eerie",
    enter: finish("everyone"),
    text: [
      `It works. You should say so, and these days you do say what you should. The foundling house has shut, for want of foundlings.`,
      `Every debt comes in on the day. Mira has no use for a ledger. She feels for it sometimes, under the counter.`,
      { if: flag("knows_coat"), text: `The button seller came home from Harrow the first night, and you gave him back his coat. At dawn he set out for Harrow. He'd promised them as well. He does it every day.` },
      { if: all(ISOLDE, not(shard("cinder", "destroyed")), not(flag("knows_coat"))), text: `There are no strikes at Emberfall. Isolde told them once that she would see the work done, and she's there before the whistle.` },
      { if: all(not(flag("knows_coat")), any({ companion: "sable" }, { approval: ["sable", 10] })), text: `Sable hasn't told a lie since winter, and doesn't say very much.` },
      `Tamsin is with you. She's always with you. Most days you ask if she wouldn't rather be out with the others. "I said I'd look after you," she says. It's the same answer every time, with the same number of words in it.`,
      `At supper every chair is full.`,
    ],
    choices: after(`Morning. You said you would go down to the square, so you do.`),
  },

  // ------------------------------------------------------------------ one apiece
  {
    id: "finale.apiece", region: "finale", title: "One Apiece", backdrop: "throne", mood: "wonder", speaker: "vaelor",
    text: [
      `"One each," you say. "One promise that holds. Everyone gets one, and they choose which. All the rest are just ordinary."`,
      `Vaelor sits with it. "One isn't many."`,
      `"It's one more than Hanne got."`,
      `He gets up and finds the good knife. "Then we had better cut it evenly," he says. "People will complain."`,
      `It takes the two of you all night. By the end there's a grain for everyone in the Vale, heaped on a sheet of paper, white and very fine. It looks exactly like salt. Neither of you says so.`,
    ],
    choices: [
      { id: "keep", label: "Put one in your own pocket", do: [flag("fin_grain")], goto: "finale.apiece_end", text: `"I should hope so," says Vaelor. "I counted you."` },
      { id: "his", label: "Slide one across to him", goto: "finale.apiece_end", text: `"I shouldn't know what to do with it," he says. He has wrapped it in his handkerchief before you can answer.` },
    ],
  },
  {
    id: "finale.apiece_end", region: "finale", title: "Terms and Conditions", backdrop: "market", mood: "wonder",
    enter: finish("apiece"),
    text: [
      `It takes the Vale about a week to get silly. The baker spends hers on never again making the raisin loaf. Two brothers at the mill have each sworn to outlive the other, and a small crowd goes by on Sundays to see how it's coming along.`,
      `Some are used at weddings. Fewer than you'd think. A good many are used at bedsides.`,
      { if: any(ISOLDE, { approval: ["isolde", 5] }), text: `Emberfall pools theirs. Nobody had thought of that. The owners ask for a meeting by lunch.` },
      { if: FRIENDS, text: `Mira has entered hers in the ledger, under Assets.` },
      { if: TAMSIN, text: `Tamsin used hers in the first hour and won't say on what. She looks at you a good deal, and seems pleased.` },
      { if: flag("fin_grain"), text: `Yours is still in your pocket. Some evenings you take it out, and think of someone, and put it back.` },
    ],
    choices: after(`There's a queue at the bakery, of people trying to talk her round. You join it.`),
  },

  // ------------------------------------------------------------------ one of the other roads
  {
    id: "finale.road", region: "finale", title: "The Dent in the Road", backdrop: "crossroads", mood: "calm",
    text: [
      { if: all(ALIVE, not(flag("fin_lied"))), text: `Vaelor doesn't follow you down. When you look back he's at the window with the lamp held up, so you can see the bend.` },
      { if: all(ALIVE, flag("fin_lied")), text: `When you look back he's at the window. He'll be there a while. He has your word.` },
      { if: SLAIN, text: `Behind you there's no light in the window, and you find that you keep checking.` },
      { if: not(NO_MORNING), text: `It's nearly morning at the crossroads. This is where you woke up. There is still a dent.` },
      { if: NO_MORNING, text: `It's nearly morning at the crossroads. There is still a dent. You gave that hour away and can't feel it now, so you take the dent's word for it.` },
      `The Lantern has its shutters closed. Upstairs one small lamp is burning, which will be Tamsin, who is supposed to be asleep and is waiting to hear.`,
    ],
    choices: [
      { id: "knock", label: "Knock, and tell her you're going", approach: "honest", goto: "finale.road_end", text: `"How long for?" says Tamsin. You don't make it sound better than it is. She thinks, and goes in, and comes out with the end of the loaf. "That's in case it's long," she says.` },
      { id: "slip", label: "Go before she looks out", do: [flag("fin_unsaid")], goto: "finale.road_end", text: `The country is very flat on that side. You can see her lamp behind you for most of the morning.` },
    ],
  },
  {
    id: "finale.road_end", region: "finale", title: "Past the Edge of the Map", backdrop: "road", mood: "calm",
    enter: finish("road"),
    text: [
      `Four valleys on, nobody has heard of you. You mend a pump. When they ask where you're from you say you don't know, and it has stopped being sad.`,
      { if: { visited: "finale.eclipse" }, text: `The red moon set that morning like any other. It turns out an oath needs somebody in it.` },
      { if: not({ visited: "finale.eclipse" }), text: `You watch the red moon from a hayloft. It comes and it goes. It turns out an oath needs somebody in it.` },
      { if: flag("fin_unsaid"), text: `There's a woman in the next house who lays two places. You fix her gate. You don't stay to supper, and she watches you not staying.` },
      { if: not(flag("fin_unsaid")), text: `Tamsin writes. Four pages, mostly complaints. You read them on the step until the light goes.` },
      { if: flag("fin_lied"), text: `Eleven thousand, four hundred and thirteen. You know which one you are.` },
      { if: all(flag("promised_return"), not(flag("fin_lied"))), text: `You told Reeve Holt you'd be back by supper. He has left the line blank.` },
      { if: { companion: "pip" }, text: `Nobody told Pip where you were going. Pip was there when you got there.` },
      `The brand still beats. You carry it the way people carry a grandfather's watch. It doesn't tell the time, but you'd notice if it stopped.`,
    ],
    choices: after(`One spring a road you've never tried turns out to go to Ashveil. The dent is still there. Somebody has planted something in it.`),
  },

  // ------------------------------------------------------------------ thursdays at the lantern
  {
    id: "finale.inn", region: "finale", title: "The Side Door", backdrop: "tavern", mood: "calm", speaker: "mira",
    text: [
      `The side door is on the latch. Mira is behind the counter, not waiting up. "Well?"`,
      `"I left it on the table," you say.`,
      `"Is it dangerous?"`,
      `"Only if someone picks it up."`,
      `Mira thinks about the sort of person who picks things up. "Go back and get it," says Mira. So you do.`,
      { if: ALIVE, text: `When you get in again there's a tall figure on the step behind you, carrying a soup pot. "I don't wish to intrude," says Vaelor.` },
      { if: flag("promised_return"), text: `Reeve Holt is by the door with his hat on. You had told him supper. He says that he was just leaving.` },
      { if: SLAIN, text: `You bring it home in his soup pot. It's the only thing in the Spire with a lid.` },
    ],
    choices: [
      { id: "dishes", label: "\"He can wash dishes,\" you tell Mira", if: ALIVE, do: [flag("fin_dishes")], goto: "finale.inn_end", text: `"Can he," says Mira, and gets down the ledger, and writes for some time. The entry reads: One apocalypse, attempted. Beside it is a number of plates.` },
      { id: "soup", label: "Put the pot on the stove", if: SLAIN, goto: "finale.inn_end", text: `You make it the way he did, turnip and all. Then you go along the shelf until you find the salt.` },
      { id: "work", label: "Ask what needs doing", goto: "finale.inn_end", text: `"Taps," says Mira. "Then gutters." It's four in the morning. You have never been so happy about a gutter.` },
    ],
  },
  {
    id: "finale.inn_end", region: "finale", title: "Thursdays at the Lantern", backdrop: "tavern", mood: "calm",
    enter: finish("inn"),
    text: [
      `You know more languages than Ashveil has people, and Ashveil gets by on one and a half. You are a poor barman. You keep asking them why they want it.`,
      `The Oath is the doorstop. It takes the work seriously. That door hasn't shut since spring, and Mira has started dressing for it.`,
      { if: flag("fin_dishes"), text: `Vaelor washes. He has never broken a plate. On his fourth Thursday he asks, as if it didn't matter, where you keep the salt.` },
      { if: all(flag("hollow_scrap"), not(flag("fin_dishes"))), text: `Washing up, you try endings on the scrap in your pocket. He will burn this, and feel. Tonight's is: all right, mostly.` },
      { if: any(TAMSIN, NO_MORNING), text: `Tamsin has decided that you're settled, and has moved on to looking after a goat.` },
      { if: ISOLDE, text: `Isolde comes for the beer and has unionised the kitchen. There are two of you in it. You've already won Tuesdays.` },
      { if: { approval: ["garrick", 5] }, text: `Reeve Holt has a stool. He sits with his back to the door these days.` },
    ],
    choices: after(`"We're out of eggs," says Mira. So you get your coat.`),
  },
];
