// Ashveil: the opening, the town, its side jobs, the near roads and the fireside.
// Rewards sit on choices that close behind you, so walking back in never pays twice.

// ---------------------------------------------------------------- small helpers

const not = (c) => ({ not: c });
const all = (...c) => ({ all: c });
const any = (...c) => ({ any: c });
const flag = (f) => ({ flag: f });
const unset = (f) => not(flag(f));
const threatBand = (lo, hi) => (hi ? all({ threat: lo }, not({ threat: hi })) : { threat: lo });
const exactly = (n) => (n >= 3 ? { shards: 3 } : all({ shards: n }, not({ shards: n + 1 })));
const when = (cond, text) => ({ if: cond, text });
// Sets one flag of a family and clears the rest, so a job begun twice still tells one story.
const only = (chosen, family) => [...family.filter((f) => f !== chosen).map((f) => ({ unflag: f })), { flag: chosen }];

const JOBS = {
  biscuit: "Answers to Biscuit",
  lodger: "The Wrong House",
  baby: "Any Skill Considered",
  duel: "Someone to Lose a Fight",
  wanted: "A Good Likeness",
  toll: "The Ogre on Nessel Bridge",
  crows: "Crows Robbing Graves",
};
const begin = (job, note) => ({ quest: ["job_" + job, "active", JOBS[job], note] });
const finish = (job, note, xp, gold) => [
  { flag: "job_" + job + "_done" },
  { quest: ["job_" + job, "completed", JOBS[job], note] },
  { xp },
  ...(gold ? [{ gold }] : []),
];
const jobDone = (job) => flag("job_" + job + "_done");
const jobOpen = (job, ...after) => all(not(jobDone(job)), ...after.map(jobDone));
// Two of them need the brand, and the voice in it.
const babyOpen = () => all(jobOpen("baby"), BEFORE);
const wantedOpen = () => all(jobOpen("wanted", "lodger"), BEFORE);
const tollOpen = () => all(jobOpen("toll"), any(jobDone("baby"), AFTER));

// What the regions leave behind.
const AFTER = flag("epilogue"); // an ending has been reached and play goes on
const BEFORE = not(AFTER);
const ended = (id) => all(AFTER, flag("end_" + id));
const NO_BRAND = all(AFTER, any(flag("end_unbound"), flag("end_rest"), flag("end_inn")));
const dread = (lo, hi) => all(threatBand(lo, hi), BEFORE);
const FORGOT = any(flag("drowned_gave_morning"), flag("hollow_gave_hour")); // he traded away the morning he woke
const UNTOLD = all(FORGOT, unset("tamsin_told"), BEFORE);
const UNTOLD_LATE = all(FORGOT, unset("tamsin_told"), AFTER, unset("end_keeper"), unset("end_everyone"));
const NO_WARNING = all(flag("lake_drained"), unset("drowned_three_days"));
const CLAIM = all(NO_WARNING, unset("lake_signed"), BEFORE);
const SUPPER = all(flag("promised_return"), any(flag("fin_went_back"), AFTER));
const BRYN = any({ shard: ["drowned", "destroyed"] }, { shard: ["drowned", "bargained"] });
const BRYN_PULLED = all(flag("drowned_pulled_bryn"), unset("bryn_settled"));
const KETTLE = all(flag("drowned_broke_word"), unset("kettle_told"));
const MESSAGE = all(BEFORE, flag("biscuit_lie"), unset("biscuit_closed"), any({ shards: 1 }, jobDone("lodger"), jobDone("baby")));
const FIRST_DAY = not({ visited: "hub.crowd" }); // he can die in his very first fight
const BENCH = all({ strings: 3 }, unset("strings_met"));

const LODGER = ["lodger_told", "lodger_lied", "lodger_fought"];
const DUEL = ["duel_lost", "duel_won", "duel_taught", "duel_told"];

// ---------------------------------------------------------------- the opening

const opening = [
  {
    id: "hub.wake", region: "hub", title: "No Yesterday", backdrop: "crossroads", mood: "wonder",
    text: [
      `You wake face down in the road with gravel in your teeth. You know the boiling point of silver. You know every lullaby ever sung.`,
      `You do not know who sang them to you.`,
      `Something pokes your ear. A stick. "Are you dead?" asks a girl. "It's fine if you are. It just changes who I fetch."`,
    ],
    choices: [
      {
        id: "alive", label: `"Not dead. New, I think."`, approach: "honest",
        text: `"New," she repeats, and walks all the way round you, looking for the seam.`,
        do: [{ flag: "woke_new" }, { candor: 1 }], goto: "hub.tamsin",
      },
      {
        id: "check", label: `"One moment. I'm checking."`,
        text: `You take stock. Fingers: ten or so. Name: one. Yesterday: none. "Not dead," you report. "Some parts missing."`,
        do: [{ flag: "woke_checking" }], goto: "hub.tamsin",
      },
      {
        id: "still", label: "Lie still. See what she does.", approach: "sneak",
        text: `A long sigh. Then she sits down in the road beside you. "All right," she says. "I'll wait with you till somebody comes." You find you can't leave her waiting. You open your eyes.`,
        do: [{ flag: "played_dead" }, { approval: ["tamsin", 3] }], goto: "hub.tamsin",
      },
    ],
  },

  {
    id: "hub.tamsin", region: "hub", title: "Finder's Duty", backdrop: "crossroads", mood: "calm", speaker: "tamsin",
    text: [
      `She is twelve, with a green ribbon losing its grip on her hair and the manner of a harbourmaster. "Tamsin Reed. I found you, so you're mine till somebody older notices."`,
      when({ species: "wakened" }, `She looks you over. "You haven't got any scars. Not one. I've got nine, and I'm twelve."`),
      when({ species: "human" }, `She looks you over. "You're completely ordinary," she says. "That's how I knew something was up."`),
      when({ species: "elf" }, `"Your ears are listening to something behind me," she says, and turns to check. It is a goat.`),
      when({ species: "dwarf" }, `"You're built like our stove," she says, with real approval. "It's a good stove."`),
      when({ species: "halfling" }, `She stands up very straight beside you, to be sure. "I'm taller," she says. "This is the best day."`),
      when({ species: "dragonborn" }, `"Is it rude to ask about the teeth?" she says. "I'm not asking about the teeth. I'm asking if it's rude."`),
      when({ species: "gnome" }, `"Are you a grown-up," she asks, "or are we both going to be in trouble?" You say you'd like to know that too.`),
      when({ species: "halforc" }, `"Could you lift me?" she asks. You could. She nods and puts that away somewhere for later.`),
      when({ species: "tiefling" }, `She studies the horns. "Do you have to put jumpers on sideways?" It's an excellent question. You don't know yet.`),
      when({ species: "goliath" }, `"I thought you were part of the hill," she admits. "I ate my lunch on you."`),
      when({ species: "emberkin" }, `"You've singed the road," she says. There is a neat black outline of you in the gravel, one arm up, as if asking a question.`),
      when({ species: "tidesworn" }, `"It hasn't rained in a month and you're lying in a puddle," she says. "I'd like that explained, when you can."`),
      when({ species: "thornling" }, `"You've got a snail," she says. She moves it from your shoulder to a dock leaf, and says goodbye to it on your behalf.`),
      when({ species: "moonkin" }, `"You glow a bit," she says. "Only in the creases." She seems to think you'd want to be told.`),
      when({ species: "gearwright" }, `She puts an ear to your back. "You tick," she says. "It's a good tick. The inn clock's much worse."`),
      when({ species: "ravenfolk" }, `"There was a crow on you," she says. "I thought it was eating you, but I think you were just chatting."`),
      when({ species: "foxkin" }, `"Your ears moved when I said dead," she says. "So I knew. I only asked to be polite."`),
      when({ species: "stoneborn" }, `"This is the second stick," she says. She shows you the first. It didn't survive you.`),
      when({ species: "starling" }, `"There's a light on in you," she says, squinting, and taps her own collarbone. "About here. Were you expecting somebody?"`),
      when({ species: "hollowborn" }, `"You haven't got a shadow," she says. "Or it's late." You both look. It turns up a moment afterwards.`),
      when({ vow: true }, `"You were talking, before the stick," she adds. "You said, '{vow}' Who were you telling?" You haven't the faintest idea.`),
      `"What do they call you?" The word gets there before the thinking does: {name}. You check your pockets for anything else that's yours. You have no pockets.`,
    ],
    choices: [
      {
        id: "alone", label: `"What are you doing out here alone?"`,
        text: `"I'm not alone," says Tamsin, patiently, and points at you.`,
        do: [{ approval: ["tamsin", 3] }], goto: "hub.coat",
      },
      {
        id: "brand", label: "Ask her about the black thing in your chest",
        text: `She looks so that you don't have to. "It's a stone," she says. "It's going in and out." A pause. "It isn't going when your heart goes. It's a bit after."`,
        goto: "hub.coat",
      },
      {
        id: "stick", label: "Thank her for the stick",
        text: `"Most people don't," says Tamsin. She thinks it over and gives you the stick.`,
        do: [{ approval: ["tamsin", 4] }], goto: "hub.coat",
      },
    ],
  },

  {
    id: "hub.coat", region: "hub", title: "One Coat, Lent", backdrop: "town", mood: "calm", speaker: "mira",
    first: [{ item: "miras_coat" }, { note: "Mira Vance lent you a coat and wrote it in her ledger." }],
    text: [
      `A woman comes down the road from the inn with a coat over one arm and a ledger under the other. She looks at you the way she'd look at weather.`,
      `"Mira Vance. That's my road you've been asleep on." The coat goes round your shoulders. It smells of cedar and of somebody else. She writes, saying it aloud: "One coat. Lent."`,
    ],
    choices: [
      {
        id: "honest", label: `"I can't pay for this. I have nothing."`, approach: "honest",
        text: `"I can see that," says Mira. "I can see very nearly all of that. It says lent." She blows on the ink.`,
        do: [{ candor: 1 }, { approval: ["mira", 5] }], goto: "hub.brand",
      },
      {
        id: "whose", label: `"Whose was it?"`,
        text: `"A man who said he'd be back by supper." She shuts the ledger on the subject. Tamsin, for once, has nothing to add.`,
        do: [{ flag: "asked_coat" }, { approval: ["mira", 3] }], goto: "hub.brand",
      },
      {
        id: "flatter", label: "Admire her handwriting. She's proud of it.", approach: "pull",
        text: `"That's a beautiful hand," you say. Her chin lifts a quarter of an inch. It was that easy. You notice how easy it was, and a moment later so does she.`,
        do: [{ strings: 1 }, { approval: ["mira", 4] }], goto: "hub.brand",
      },
    ],
  },

  {
    id: "hub.brand", region: "hub", title: "A Courteous Voice", backdrop: "crossroads", mood: "eerie", speaker: "vaelor",
    first: [
      { flag: "met_vaelor" },
      { quest: ["sundered_oath", "active", "The Sundered Oath", "A voice in your chest has asked, politely, for three shards: one in the Emberfall foundry, one under the lake at Saint Orrin's, one in the Quiet Library. It would like them before the moon turns red."] },
    ],
    text: [
      `The stone in your chest beats twice and speaks.`,
      `"Good morning. I hope this isn't a bad time." The voice is old, and very kind. "I am Vaelor. You're cold. I am so sorry, I had meant there to be a blanket. Don't answer aloud, it will worry the child."`,
      `"Three pieces of your oath are loose in the Vale. I'd be grateful to have them home before the moon turns red." A pause, as if he's looking over your shoulder. "And you will want to step to the left. Now, if you would."`,
    ],
    choices: [
      {
        id: "left", label: "Step to the left",
        text: `You step left. Teeth close on the air where your throat was. "Thank you," says the voice, and it sounds as though he means it.`,
        do: [{ flag: "obeyed_first" }, { cond: "hidden", turns: 2 }], goto: "hub.first_fight",
      },
      {
        id: "why", label: `Stay exactly where you are. "Why?"`, approach: "honest",
        text: `Silence, with something in it very like a wince. Then the reason arrives, and gets you by the sleeve. It hurts. You feel, absurdly, better for having asked.`,
        do: [{ flag: "asked_why" }, { candor: 1 }, { damage: "1d4", type: "slash" }, { cond: "blessed", turns: 4 }, { xp: 5 }],
        goto: "hub.first_fight",
      },
      {
        id: "tamsin", label: "Never mind left. Get Tamsin behind you.",
        text: `You go forward and put yourself between the girl and whatever it is. "Ah," says the voice, after a moment. "Yes. That too."`,
        do: [{ flag: "shielded_tamsin" }, { approval: ["tamsin", 4] }, { approval: ["mira", 4] }, { cond: "warded", turns: 2 }],
        goto: "hub.first_fight",
      },
    ],
  },

  {
    id: "hub.first_fight", region: "hub", title: "Something in the Barley", backdrop: "crossroads", mood: "battle",
    enter: [{ cond: "shielded", turns: 6, value: 14 }], // a borrowed coat, so that hitting things badly is enough
    text: [
      `It comes out of the barley: a wolf the size of a calf, made mostly of smoke. The grass gives up where it treads. It holds its head on one side, as if it's trying to remember a word.`,
      `Mira has Tamsin by the collar and is walking backwards. Your hands come up on their own. They're the hands of a {class}, apparently. The coat turns out to be thicker than it looked.`,
    ],
    combat: {
      enemies: ["ash_wolf"], win: "hub.after_wolf", lose: "hub.first_loss",
      intro: `"Do be careful," says the voice in the stone. "I've only the one of you."`,
    },
  },

  {
    id: "hub.after_wolf", region: "hub", title: "Good Boy", backdrop: "crossroads", mood: "sorrow", speaker: "tamsin",
    first: [{ flag: "biscuit_tag" }, { note: "The first ash wolf wore a dog's collar. The tag said BISCUIT." }],
    text: [
      `The wolf sighs, like a dog in front of a fire, and comes apart into warm ash.`,
      `Something clinks. Tamsin gets there first. It's a leather collar, chewed along one side, with a brass tag. She reads it out loud, and her voice goes small halfway through the word.`,
      `BISCUIT.`,
    ],
    choices: [
      {
        id: "keep", label: "Keep the collar. Somebody will be looking.",
        text: `It goes into the coat pocket. It weighs nothing, and you can feel it there all the way up the road.`,
        do: [{ approval: ["tamsin", 2] }], goto: "hub.crowd",
      },
      {
        id: "how", label: `"What turns a dog into that?"`,
        text: `"It started when the red came into the moon," says Mira. "Dogs first. Dogs feel things first." She picks up the collar, and gives it to you as if you'd know.`,
        do: [{ approval: ["mira", 2] }], goto: "hub.crowd",
      },
      {
        id: "sorry", label: "Tell the ash you're sorry", approach: "honest",
        text: `You tell it. Tamsin waits until you've finished. "He'd have said it back," she decides, and puts the collar in your pocket.`,
        do: [{ candor: 1 }, { approval: ["tamsin", 4] }], goto: "hub.crowd",
      },
    ],
  },

  {
    id: "hub.first_loss", region: "hub", title: "A First Attempt", backdrop: "crossroads", mood: "sorrow", speaker: "garrick",
    enter: [{ heal: "full" }],
    first: [{ flag: "biscuit_tag" }, { flag: "lost_first" }, { note: "The first ash wolf wore a dog's collar. The tag said BISCUIT." }],
    text: [
      `You lose. To one wolf, in front of a child, on what you believe is your first day.`,
      `You come round to the hum of a bowstring. The Reeve, Garrick Holt, is lowering his bow as if it's heavier than it was this morning. Where the wolf stood there's a drift of warm ash and a dog's collar. Tamsin holds the brass tag where you can read it.`,
      `BISCUIT.`,
    ],
    choices: [
      {
        id: "thank", label: "Thank the man with the bow",
        text: `"Don't," says Holt. He's looking at the collar. "I threw sticks for that one."`,
        do: [{ approval: ["garrick", 4] }], goto: "hub.crowd",
      },
      {
        id: "again", label: `"I'd like another go at that."`,
        text: `"You were very good at the beginning," says Tamsin loyally. "When it hadn't noticed you."`,
        do: [{ approval: ["tamsin", 3] }], goto: "hub.crowd",
      },
    ],
  },

  {
    id: "hub.crowd", region: "hub", title: "Mixed Reviews", backdrop: "town", mood: "tense", speaker: "garrick",
    text: [
      `Ashveil has come out to look at you: thirty people and a goose. "He went for it," says the baker. "They never came this close before he did," says the man next to her, and that's true as well.`,
      `Reeve Garrick Holt has a tired face and a blank warrant. "Brands draw trouble," he says. "I'd like you gone before the moon turns." Then everyone waits to see what you are. So do you.`,
    ],
    choices: [
      {
        id: "honest", label: `"I don't know what I am. I'd like to."`, approach: "honest",
        check: { skill: "persuasion", dc: 11, tags: ["truth", "charm"] },
        success: {
          text: `They turn that over, looking for the price on it. There isn't one. The baker gives you a roll. It's yesterday's, but you haven't had a yesterday, so you're delighted.`,
          do: [{ flag: "crowd_warm" }, { approval: ["garrick", 3] }, { xp: 10 }], goto: "hub.square",
        },
        fail: {
          text: `"He doesn't know," someone repeats, backing away. The goose stays where it is. Holt looks at you a little longer than he needs to. "That's the first true thing I've heard today," he says.`,
          do: [{ flag: "crowd_wary" }, { approval: ["garrick", 4] }, { xp: 5 }], goto: "hub.square",
        },
      },
      {
        id: "pull", label: "Wonder aloud who let wolves get this close", approach: "pull",
        check: { skill: "deception", dc: 12, tags: ["charm", "mind"] },
        success: {
          text: `You say it gently, to nobody. Thirty heads turn toward Holt. It works the way a lever works. He looks back at you, and you watch him understand exactly what you did.`,
          do: [{ flag: "crowd_warm" }, { flag: "pulled_crowd" }, { approval: ["garrick", -8] }, { xp: 10 }], goto: "hub.square",
        },
        fail: {
          text: `"I did," says Holt, before anyone can turn round. "Four men, nine roads. I let it get this close." The heads all come back to you.`,
          do: [{ flag: "crowd_wary" }, { flag: "pulled_crowd" }, { approval: ["garrick", -5] }], goto: "hub.square",
        },
      },
      {
        id: "sing", label: "Hum the lullaby they were all sung", approach: "skill",
        check: { skill: "performance", dc: 12, tags: ["music"], adv: { cls: "bard" } },
        success: {
          text: `By the second line a butcher is mouthing the words. "That's my nan's," says a woman at the back. "Where did you get that?" You'd give a good deal to be able to tell her.`,
          do: [{ flag: "crowd_warm" }, { xp: 15 }], goto: "hub.square",
        },
        fail: {
          text: `Wrong valley. Here, it turns out, it's what they sing at burials. There's a long silence, and then the goose leaves.`,
          do: [{ flag: "crowd_wary" }, { xp: 5 }], goto: "hub.square",
        },
      },
      {
        id: "show", label: "Open the coat. Let them see it beat.", approach: "force",
        check: { skill: "intimidation", dc: 12, tags: ["fear", "shadow"] },
        success: {
          text: `Nobody speaks. The stone beats, and a moment behind it so does everyone's idea of you. When you do up the coat, they let you through. It isn't friendly. It's a clear road, though.`,
          do: [{ flag: "crowd_wary" }, { approval: ["garrick", 2] }, { xp: 10 }], goto: "hub.square",
        },
        fail: {
          text: `You open the coat. It's cold, and you have no shirt. "Oh, put it away, love," says the baker, and the whole thing is somehow over.`,
          do: [{ flag: "crowd_warm" }, { xp: 5 }], goto: "hub.square",
        },
      },
      {
        id: "sweep", label: "Fetch a broom. Sweep up what's left of him.",
        text: `You sweep Biscuit into a clean flour sack, all of him, and tie it at the neck. When you look up most of the crowd has gone home quietly, and the Reeve is holding the dustpan.`,
        do: [{ flag: "swept_ash" }, { flag: "crowd_warm" }, { approval: ["garrick", 5] }, { xp: 5 }], goto: "hub.square",
      },
    ],
  },
];

// ---------------------------------------------------------------- the town

const town = [
  {
    id: "hub.square", region: "hub", title: "Ashveil", backdrop: "town", mood: "calm",
    text: [
      `Ashveil: one pump, one bell, four hundred people who've heard about you.`,
      when(ended("unbound"), `Promises get broken here the ordinary way now. A man was late for his own wedding on Saturday, and said he was sorry, and she's still deciding. People stop you to ask how the thumb is.`),
      when(ended("rewritten"), `Somebody has copied your oath out in chalk on the side of the pump. The clause about the door gets the most use. People say when they'll be back, and then come and say so when they won't.`),
      when(ended("keeper"), `The pump is new, and half of these people were born since. They know you as the one with the lamp, who comes down for oil and has to be home by sundown. Nobody asks what it's for. You're rather proud of that.`),
      when(ended("rest"), `The baker has your flowers in the window, next to the raisin loaf. Nobody here ever met him, not to speak to. All the same, most mornings there's a bag of salt on the chapel step, and no one will say who leaves it.`),
      when(ended("everyone"), `It's very tidy. Every stall is open, because they said they'd be open. The boot seller has a fever, and is selling boots. You said that you'd come down to the square, so you have.`),
      when(ended("apiece"), `One promise each that can't be broken, and most people still have theirs on them. In the middle of an argument you'll see a hand go to a pocket, and think, and come out empty. The baker won't discuss the raisin loaf.`),
      when(ended("road"), `It's smaller than you've been telling people. The bell is the same. Nobody makes a fuss. Somebody hands you a bucket, because you're standing next to the pump, and it's only when you've filled it that you find you need to sit down.`),
      when(ended("inn"), `You've come out for eggs. It takes an hour, because everyone wants a word, and most of them want to know what has happened to the soup. It's salt, you tell them. Somebody noticed about the salt.`),
      when(all(exactly(0), BEFORE), `Smoke stands over the Emberfall road. The lake road is too still. The road to the Quiet Library is quiet in a way that seems deliberate.`),
      when(all(exactly(1), BEFORE), `One shard is settled, and word got back before you did. People tell you which road they'd take next, as if you'd asked.`),
      when(all(exactly(2), BEFORE), `Two shards are settled. The children have a new game called Branded. You watched a whole round of it and still couldn't tell who wins.`),
      when(all(exactly(3), BEFORE), `Three shards are settled. People lower their voices as you go by, then come after you to ask whether you've eaten.`),
      when(dread(0, 25), `The moon is a pale thumbprint in the daylight. You'd hardly notice the red.`),
      when(dread(25, 50), `There's a rust stain along one edge of the moon. Shutters are closing a little earlier than they did.`),
      when(dread(50, 75), `The moon is half red and up all day. The baker sells out by nine. People are buying for a siege that nobody has announced.`),
      when(dread(75), `The moon is nearly all red. Dogs don't come when they're called, and their owners have stopped calling. Whatever you're going to do, do it soon.`),
      when(all(flag("foundry_burned"), not(CLAIM), BEFORE), `Ash from Emberfall has drifted in the gutters. Nobody has swept it.`),
      when(all(flag("lake_drained"), not(NO_WARNING), BEFORE), `A cart rattles past with a church bell on it, weed and all.`),
      when(CLAIM, `A family with a cart and no farm is asking at the pump for work. The water came in the night, they say. Nobody had told them.`),
      when(UNTOLD, `Tamsin is on top of her barrel with a stick across her knees, looking at you as if you might have been swapped.`),
      when(all({ strings: 4 }, unset("strings_settled"), not(UNTOLD)), `Some people smile at you half a second late, as if they've checked the smile for a hook.`),
      when(all({ candor: 5 }, not({ strings: 4 }), not(UNTOLD)), `People have begun asking you things straight out. Word is that you'll answer.`),
      when(all(flag("crowd_wary"), BEFORE, not({ shards: 1 }), not({ candor: 5 }), not({ strings: 4 }), not(UNTOLD)), `A woman crosses the square to avoid you, sees you see, and crosses back, embarrassed.`),
      when(all(flag("crowd_warm"), BEFORE, not({ shards: 1 }), not({ candor: 5 }), not({ strings: 4 }), not(UNTOLD)), `The baker lifts a hand as you pass. It's most of a wave.`),
    ],
    choices: [
      { id: "inn", label: "The Lantern and Last: fire, food, a bed", goto: "hub.inn" },
      { id: "board", label: "Read the job board", goto: "hub.board" },
      { id: "market", label: "Walk down Market Row", goto: "hub.market" },
      { id: "doors", label: "Call on Brother Oren, the Reeve or Tamsin", goto: "hub.doors" },
      { id: "roads", label: "Go out to the crossroads", goto: "hub.crossroads" },
    ],
  },

  {
    id: "hub.doors", region: "hub", title: "Three Doors", backdrop: "town", mood: "calm",
    text: [
      `The chapel door is propped open with a hymnal. The Reeve's door is shut, with a light under it at all hours.`,
      `The third is a barrel by the pump with OFFICE chalked on it. Underneath, smaller: KNOCK. There is nothing on it you could call a front.`,
      when({ companion: "oren" }, `Since Oren took to the road with you there's a card on the chapel door. BACK SOON, it says. GOD IS IN.`),
      when(all(MESSAGE, not(UNTOLD)), `A small hand comes out of the barrel holding a slip of paper. MESAGE FOR YOU, it says.`),
      when(UNTOLD, `Tamsin isn't in it. She's sitting on top with a stick across her knees, and she has been waiting some time.`),
    ],
    choices: [
      { id: "chapel", label: "The chapel", goto: "hub.chapel" },
      { id: "reeve", label: "The Reeve's office", goto: "hub.reeve" },
      { id: "morning", label: "Go over to Tamsin", if: UNTOLD, goto: "hub.that_morning" },
      { id: "barrel", label: "Knock on the barrel", if: all(not(UNTOLD), BEFORE), goto: "hub.barrel" },
      { id: "later", label: "Knock on the barrel", if: AFTER, goto: "hub.barrel_after" },
      { id: "back", label: "Back to the square", goto: "hub.square" },
    ],
  },

  {
    id: "hub.crossroads", region: "hub", title: "Where You Woke", backdrop: "crossroads", mood: "wonder",
    text: [
      when(all(not(FORGOT), not(ended("road"))), `Somebody has tied a rag to the signpost to mark where you were found, the way you would for a lost glove.`),
      when(ended("road"), `There's a dent in the road where you were found. Somebody has planted marigolds in it, and somebody else has put up a very small fence.`),
      when(all(FORGOT, not(ended("road"))), `There's a flat patch in the road, and a rag tied to the signpost over it. People say that was you. You look at it politely.`),
      when(not({ shard: ["cinder", "resolved"] }), `To Emberfall: shouting on the wind, and hammers that have stopped.`),
      when({ shard: ["cinder", "resolved"] }, `To Emberfall: the way is open, and there are fresh cart tracks.`),
      when(not({ shard: ["drowned", "resolved"] }), `To Saint Orrin's: bells, from under the water.`),
      when({ shard: ["drowned", "resolved"] }, `To Saint Orrin's: frogs. You hadn't noticed there weren't any.`),
      when(not({ shard: ["hollow", "resolved"] }), `To the Quiet Library: nothing whatever. That's the sound it makes.`),
      when({ shard: ["hollow", "resolved"] }, `To the Quiet Library: now and then, a page turning.`),
      when(BEFORE, `The last road climbs to a spire with one lit window.`),
      when(AFTER, `The last road climbs to the Spire. The gate is propped open, and there are swallows going in and out as if they'd always had the lease.`),
      when(unset("met_pip"), `A soot-coloured fox is sitting on top of the signpost, pretending to read it.`),
    ],
    choices: [
      { id: "cinder", label: "Take the foundry road to Emberfall", goto: "cinder.arrive" },
      { id: "drowned", label: "Take the lake road to Saint Orrin's", goto: "drowned.arrive" },
      { id: "hollow", label: "Take the quiet road to the Library", goto: "hollow.arrive" },
      { id: "last", label: "Look up the last road, to the lit window", if: BEFORE, goto: "hub.last_road" },
      { id: "spire", label: "Walk up to the Spire", if: AFTER, goto: "finale.arrive" },
      { id: "fox", label: "Ask the fox what it wants", if: unset("met_pip"), goto: "hub.pip" },
      { id: "back", label: "Walk back into town", if: flag("met_pip"), goto: "hub.square" },
    ],
  },

  {
    id: "hub.last_road", region: "hub", title: "The Lit Window", backdrop: "road", mood: "eerie", speaker: "vaelor",
    text: [
      `With every step up the last road the brand gets warmer, like a hand closing round a cup.`,
      when(not({ shards: 3 }), `"You needn't hurry," says Vaelor. "There are shards still loose in the Vale. I would rather you arrived with everything you came for." It's good advice. It's also a warning: go up now and you go without them. He'd let you come down again for something you'd forgotten. The moon might not.`),
      when({ shards: 3 }, `"All three," says Vaelor. "Come up, then. I've put a kettle on. I'm told that's what one does." The road behind you will still be there if you need it. The evening won't.`),
      when(flag("fin_went_back"), `"You went to see to something, and you've come back," he adds. "I'd said that you would. I wasn't as sure as I sounded."`),
    ],
    choices: [
      { id: "go", label: "Go up. It ends up there, one way or another.", goto: "finale.arrive" },
      {
        id: "ask", label: `"What happens at the top?"`, once: true, approach: "honest",
        text: `"I ask you a question," says Vaelor. "I asked it once before, and I didn't care for the answer. I have had some time to think about how I phrased it."`,
        do: [{ candor: 1 }],
      },
      { id: "back", label: "Turn round. There are things to finish.", goto: "hub.crossroads" },
    ],
  },

  {
    id: "hub.market", region: "hub", title: "Market Row", backdrop: "market", mood: "calm", speaker: "hespa",
    text: [
      `Onions, nails, secondhand boots, and a man who sells only lids. Hespa Thrum has the middle stall. "That one's rubbish," she says, when you pick something up. "You did ask." You hadn't. She has a feel for it.`,
      when(any(AFTER, dread(0, 50)), `Prices are chalked up, argued over, and chalked up again slightly lower.`),
      when(dread(50), `The prices have gone up twice since breakfast. A sign says ECLIPSE GOODS. This seems to mean candles, rope and jam.`),
      when({ species: ["goliath", "halforc", "stoneborn", "dragonborn"] }, `The boot seller looks at your feet and quietly starts packing up.`),
      when({ has: "ash_pelt" }, `Hespa sees the pelt in your pack and draws a cloth over the clean stock without a word.`),
      when(BENCH, `Three people on the bench stop talking as you come up. They stop together, like people who've been comparing notes.`),
    ],
    choices: [
      { id: "bench", label: "Go over to the bench that went quiet", if: BENCH, goto: "hub.strings_due" },
      {
        id: "lids", label: "Ask the lid man how business is", once: true,
        text: `"People lose the pot and keep the lid," he says. "Nobody throws out a lid. They're all waiting." He looks at you, not unkindly. "Yours'll turn up."`,
        do: [{ flag: "asked_lids" }, { xp: 5 }],
      },
      {
        id: "advice", label: "Ask Hespa what's worth the money", if: flag("asked_lids"),
        text: `"Potions," says Hespa, before you've finished. "Everybody comes in asking about swords. Nobody ever crawled back in here wanting a sword."`,
      },
      {
        id: "cake", label: "Buy Tamsin a honey cake (3 gold)", if: { gold: 3 }, once: true,
        text: `She eats half with great formality and puts the rest in her pocket. "For Later," she says. You don't know whether Later is a time or a mouse.`,
        do: [{ gold: -3 }, { approval: ["tamsin", 6] }],
      },
      { id: "bakery", label: "Look in on Bryn at the bakery", if: BRYN, goto: "hub.bryn" },
      {
        id: "busk", label: "Sing for coppers by the pump", if: not(BENCH), once: true, approach: "skill",
        check: { skill: "performance", dc: 11, tags: ["music", "charm", "illusion"], adv: { cls: "bard" } },
        success: {
          text: `You take requests. Nobody can find one you don't know, and by the end the whole street is trying, including a very old man who has to be helped to remember the second verse.`,
          do: [{ gold: 12 }, { xp: 10 }],
        },
        fail: {
          text: `You know all the words. It turns out there's more to it. The lid man gives you two coppers to stop, and then, feeling bad, a lid.`,
          do: [{ gold: 2 }, { xp: 5 }],
        },
      },
      { id: "back", label: "Back to the square", goto: "hub.square" },
    ],
  },

  {
    id: "hub.strings_due", region: "hub", title: "Comparing Notes", backdrop: "market", mood: "tense", speaker: "corrigan",
    first: [{ flag: "strings_met" }],
    text: [
      `It's the baker, Hespa Thrum and Old Corrigan, who has left his stool for this. That alone is serious.`,
      `They've worked it out. You said something different to each of them, and each of them had liked it. "Nobody's angry," says the baker, angrily. "We'd only like to know. When you're nice to us, is that you being nice? Or is that you getting something?"`,
    ],
    choices: [
      {
        id: "honest", label: `"Both. I can't always tell which."`, approach: "honest",
        check: { skill: "persuasion", dc: 11, tags: ["truth"] },
        success: {
          text: `The baker thinks about it. "My husband's the same," she says at last. They make room on the bench. You're given a bun, and charged for it, and it's the best you've felt all week.`,
          do: [{ strings: -2 }, { flag: "strings_settled" }, { gold: -1 }, { xp: 20 }], goto: "hub.market",
        },
        fail: {
          text: `"Well, find out," says Hespa. It's fair. Nobody makes room on the bench, but nobody gets up and leaves it, either.`,
          do: [{ strings: -1 }, { flag: "strings_settled" }, { xp: 10 }], goto: "hub.market",
        },
      },
      {
        id: "pull", label: "Tell each one what they were hoping to hear", approach: "pull",
        check: { skill: "deception", dc: 14, tags: ["charm", "mind", "illusion"] },
        success: {
          text: `It works. That's the terrible part. By the end they're comforting you, and Corrigan has given you his good scarf. You carry it round the corner and stand there with it for a while.`,
          do: [{ flag: "strings_deep" }, { approval: ["hespa", 5] }, { xp: 10 }], goto: "hub.market",
        },
        fail: {
          text: `You begin with the baker's pride. Halfway down the sentence you notice Corrigan mouthing along.`,
          do: [{ flag: "crowd_wary" }, { approval: ["hespa", -6] }, { approval: ["corrigan", -4] }], goto: "hub.market",
        },
      },
      {
        id: "carry", label: "Ask what they need. Carry the onions.",
        text: `It takes most of an hour, and it is mostly onions. Nobody says you're forgiven. Hespa does say, to the last sack, that some people just need giving something to do with their hands.`,
        do: [{ threat: 1 }, { strings: -2 }, { flag: "strings_settled" }, { approval: ["hespa", 5] }, { xp: 10 }], goto: "hub.market",
      },
    ],
  },

  {
    id: "hub.board", region: "hub", title: "The Board", backdrop: "town", mood: "calm", speaker: "odalys",
    text: [
      `Odalys Finch allows three notices at a time. "More than that and people panic," she says. She files them all under T, for trouble. The one at the bottom never comes down: ROADS UNSAFE. REEVE PAYS CASH.`,
      when(jobOpen("biscuit"), `LOST: ONE DOG. ANSWERS TO BISCUIT. VERY GENTLE. See Enoch Dace, end house.`),
      when(all(jobOpen("biscuit"), flag("biscuit_tag")), `The collar in your pocket weighs nothing at all.`),
      when(jobOpen("duel", "biscuit"), `WANTED: SOMEONE TO LOSE A FIGHT. Convincingly. 30 gold. Ask for Perrin at the bakery. DISCREET!!`),
      when(jobOpen("crows", "biscuit", "duel"), `CROWS ARE ROBBING THE GRAVES. Buttons, rings, a spoon. Scare off. G. Holt, Reeve.`),
      when(jobOpen("lodger"), `GHOST. No trouble. Needs telling. Mrs Bly, 14 Candle Row.`),
      when(wantedOpen(), `WANTED: BRANDED PERSON, RECENTLY WOKEN. 40 gold, any condition. There's a drawing. It's of you.`),
      when(babyOpen(), `HELP. BABY. ANY SKILL CONSIDERED. Nat Ware, above the chandler's.`),
      when(tollOpen(), `OGRE ON NESSEL BRIDGE DEMANDING MONEY. Remove. 35 gold. The Millers' Guild.`),
      when(all(...Object.keys(JOBS).map(jobDone)), `For the first time anyone can remember there's room on it. Somebody has already pinned up a poem.`),
    ],
    choices: [
      {
        id: "biscuit", label: "Take down the notice about the dog", if: jobOpen("biscuit"),
        do: [begin("biscuit", "Enoch Dace at the end house is looking for his dog. You have the collar.")], goto: "hub.job_biscuit",
      },
      {
        id: "duel", label: "Take the job losing a fight", if: jobOpen("duel", "biscuit"),
        do: [begin("duel", "Perrin at the bakery wants to beat somebody at noon, in public.")], goto: "hub.job_duel",
      },
      {
        id: "crows", label: "Take the business with the crows", if: jobOpen("crows", "biscuit", "duel"),
        do: [begin("crows", "Something in the chapel yard is taking the shiny things off the graves.")], goto: "hub.job_crows",
      },
      {
        id: "lodger", label: "Take the ghost at number fourteen", if: jobOpen("lodger"),
        do: [begin("lodger", "Mrs Bly has a ghost who comes home every night at six. It isn't his home.")], goto: "hub.job_lodger",
      },
      {
        id: "wanted", label: "Take down the drawing of yourself", if: wantedOpen(),
        do: [begin("wanted", "Somebody upstairs at the Lantern will pay forty gold for you.")], goto: "hub.job_wanted",
      },
      {
        id: "baby", label: "Take the baby. You have skills.", if: babyOpen(),
        do: [begin("baby", "Nat Ware's daughter has not slept for nineteen nights. Neither has Nat Ware.")], goto: "hub.job_baby",
      },
      {
        id: "toll", label: "Take the ogre on Nessel Bridge", if: tollOpen(),
        do: [begin("toll", "The Millers' Guild wants an ogre removed from a bridge.")], goto: "hub.job_toll",
      },
      { id: "patrol", label: "Walk the near roads for the Reeve (fights)", goto: "hub.road" },
      { id: "back", label: "Back to the square", goto: "hub.square" },
    ],
  },

  {
    id: "hub.infirmary", region: "hub", title: "The End Bed", backdrop: "chapel", mood: "calm", speaker: "fen",
    text: [
      `Six beds, a jar, and Fen Marrow, who has warm hands and no small talk. "Walked in or carried in?" says Fen. It's for the form. You find that you have to think.`,
      `Tamsin keeps a wheelbarrow by the door these days. PATIENTS, it says, in chalk. She's evasive about how often she has needed it.`,
      when({ species: ["goliath", "stoneborn", "halforc", "dragonborn", "dwarf"] }, `"You were two trips," says Fen. "I didn't ask."`),
      when(dread(60), `Four of the other beds are full. That's new.`),
    ],
    choices: [
      {
        id: "mend", label: "Lie down and let Fen finish (heal, costs time)",
        text: `Fen finishes. It takes hours and it hurts in an organised way. When you sit up the light has moved right across the floor, and you've been given a boiled sweet.`,
        do: [{ heal: "full" }, { cure: "poisoned" }, { cure: "burning" }, { threat: 3 }], goto: "hub.square",
      },
      {
        id: "wrong", label: `"What did I do wrong out there?"`, once: true,
        text: `Fen consults the chart at some length. "Bled," says Fen.`,
        do: [{ xp: 5 }],
      },
      {
        id: "jar", label: "Guess what's in the jar", once: true,
        text: `"A button," you guess. "Button," says Fen, thawing a degree. "He'd been sitting on it for eleven years. He blamed the moon."`,
        do: [{ approval: ["fen", 4] }, { xp: 5 }],
      },
      { id: "up", label: "Boots on. There's a lot to do.", goto: "hub.square" },
    ],
  },

  {
    id: "hub.wake_again", region: "hub", title: "Eight Hundred and Ninety-Nine", backdrop: "crossroads", mood: "eerie", speaker: "garrick",
    first: [{ note: "You died once. The brand pulled you back, and it cost you a language. You can't say which." }],
    enter: [
      { if: { flag: "died_once" }, do: [{ flag: "died_twice" }] }, { flag: "died_once" },
      { if: FIRST_DAY, do: [{ flag: "biscuit_tag" }, { note: "The first ash wolf wore a dog's collar. The tag said BISCUIT." }] },
    ],
    text: [
      when(AFTER, `You were dead, for a minute or two. Nobody pulled you back by anything. Fen did it, with both hands and some language. Reeve Holt is four feet down beside you with a spade, looking embarrassed. "I'd nearly finished," he says.`),
      when(all(BEFORE, unset("died_twice")), `You were dead. You're fairly sure. There was a great deal of quiet, and then a hand, a very careful one, took hold of you by the brand and pulled.`),
      when(all(BEFORE, unset("died_twice")), `You wake in the road, in your own flat patch. Reeve Holt is four feet down beside you with a spade. He looks at you. He looks at the hole. "I'd nearly finished," he says.`),
      when(all(BEFORE, unset("died_twice")), `Out of habit you count your languages. Eight hundred and ninety-nine.`),
      when(all(BEFORE, flag("died_twice")), `Dead again. You found the way back more easily this time, and you don't care for that.`),
      when(all(BEFORE, flag("died_twice")), `Holt never filled in the hole. He's put a board across it, for convenience. "Morning," he says, and folds up the blanket he'd brought.`),
      when(all(BEFORE, flag("died_twice")), `The count comes out short again. There's a gap near the lullabies, too. You can feel the edges of a tune with nothing in the middle.`),
      when(FIRST_DAY, `Tamsin is sitting on the edge with her feet in your grave and a dog's collar in her lap. "It was in the ash," she says. "It says BISCUIT."`),
    ],
    choices: [
      {
        id: "took", label: `Ask the stone: "What did you take?"`, if: BEFORE, once: true,
        text: `"A small one," says Vaelor. He sounds shaken. "It was dark, and I had to hold on to something. Nobody has spoken it for two hundred years." You think about the last person who did, and who they had left to say it to.`,
        do: [{ flag: "asked_cost" }, { xp: 10 }],
      },
      {
        id: "climb", label: "Climb out. The whole town is staring.", if: FIRST_DAY,
        text: `Holt gives you a hand up. "Most people only do the first half of that," he says. You put the collar in your pocket, since nobody else seems able to.`,
        goto: "hub.crowd",
      },
      {
        id: "pay", label: "Pay Holt for the digging (8 gold)", if: all({ gold: 8 }, not(FIRST_DAY)), once: true,
        text: `He tries to refuse. You insist. It's your grave, after all, and he's done the corners properly.`,
        do: [{ gold: -8 }, { approval: ["garrick", 8] }], goto: "hub.square",
      },
      {
        id: "fill", label: "Help him fill it in",
        text: `It's companionable, considering. After a while Holt says, "Don't do that again," and he says it to the spade.`,
        goto: "hub.square",
      },
    ],
  },
];

// ---------------------------------------------------------------- the Lantern and Last

const TALK_ONE = all(BEFORE, { shards: 1 }, unset("fire_1"));
const TALK_TWO = all(BEFORE, { shards: 2 }, flag("fire_1"), unset("fire_2"));
const TALK_THREE = all(BEFORE, { shards: 3 }, flag("fire_2"), unset("fire_3"));
const TALK_OREN = all(BEFORE, { companion: "oren" }, unset("oren_talk"));
const TALK_SABLE = all(
  BEFORE, { companion: "sable" }, unset("sable_truth"),
  any(flag("sable_suspected"), { approval: ["sable", 12] }, { candor: 4 }, { shards: 1 }),
);
const DREAM_ONE = unset("dream_1");
const DREAM_TWO = all(flag("dream_1"), { shards: 1 }, unset("dream_2"));
const DREAM_THREE = all(flag("dream_2"), { shards: 2 }, unset("dream_3"));
const DREAM_FOUR = all(flag("dream_3"), { shards: 3 }, unset("dream_4"));
const DREAMING = all(BEFORE, any(DREAM_ONE, DREAM_TWO, DREAM_THREE, DREAM_FOUR));

const inn = [
  {
    id: "hub.inn", region: "hub", title: "The Lantern and Last", backdrop: "tavern", mood: "calm", speaker: "mira",
    text: [
      when(ended("everyone"), `Low beams, wet wool, onions. Every chair is full. Mira Vance has a bowl out for you before you're through the door, as she said she would. Under the counter one hand goes looking for something, and comes back without it.`),
      when(not(ended("everyone")), `Low beams, wet wool, onions. Mira Vance is adding up a column behind the bar. She doesn't look up, and pushes a bowl across to where you're about to be.`),
      when(ended("inn"), `The door is propped open with the most dangerous object in the Vale, and she's wearing a scarf. "You're on at six," she says, and throws you a cloth.`),
      when(all(ended("inn"), flag("fin_dishes")), `In the back somebody tall is washing up, very carefully, one plate at a time.`),
      when(ended("keeper"), `Her hair has gone white. "Stairs all right?" she says. She means the ninth one. She has been asking for years.`),
      when(ended("road"), `There's an empty peg by the door, between two full ones. "I wasn't keeping it," says Mira. "Nobody happened to use it."`),
      when(any(ended("unbound"), ended("rewritten"), ended("rest"), ended("apiece")), `There's a stool at the bar with a dent in it that turns out to be yours.`),
      when(not({ companion: "sable" }), `In the corner a woman with a courier's bag is reading the room the way other people read a menu.`),
      when({ companion: "sable" }, `Sable has the corner table, her back to the wall, and a second chair pulled out ready.`),
      when(any(TALK_ONE, TALK_TWO, TALK_THREE, TALK_OREN, TALK_SABLE), `Somebody is waiting by the fire, and trying to look as if they aren't.`),
      when(all({ has: "library_card" }, flag("washed_up")), `She has seen your library card. "Undecided," she reads off it. "I'd have put 'dishes.'"`),
      when(dread(50), `Every table is taken by people who'd sooner not be at home with that moon in the window.`),
    ],
    choices: [
      {
        id: "sleep", label: "Take the bed upstairs (long rest)",
        text: `Third door, mind the step. You don't mind the step.`,
        do: [{ rest: "long" }], goto: "hub.inn_morning",
      },
      { id: "fire", label: "Sit by the fire", goto: "hub.fire" },
      { id: "sable", label: "Join the woman in the corner", if: not({ companion: "sable" }), goto: "hub.sable" },
      {
        id: "dishes", label: "Wash up. She won't ask.", once: true,
        text: `Forty bowls. Mira holds one up to the light, puts it on the shelf, and crosses a line out of the ledger. She doesn't say which line.`,
        do: [{ flag: "washed_up" }, { approval: ["mira", 8] }, { xp: 5 }],
      },
      {
        id: "ledger", label: `"What's in the ledger?"`, if: flag("washed_up"), once: true,
        text: `"Favours. What I'm owed, and what I owe." She turns a page. "The second list's the long one. I'd thank you not to spread that about."`,
        do: [{ approval: ["mira", 3] }, { xp: 5 }],
      },
      { id: "out", label: "Back out to the square", goto: "hub.square" },
    ],
  },

  {
    id: "hub.inn_morning", region: "hub", title: "Morning", backdrop: "dawn", mood: "calm",
    text: [
      when(not(NO_BRAND), `You wake up. It's still a novelty. The brand beats, your heart beats, and you lie there listening to them fail to agree.`),
      when(NO_BRAND, `You wake up. It's still a novelty. There's only the one heartbeat now, and you lie there for a while listening to it get on with things by itself.`),
      when(any(AFTER, dread(0, 50)), `Somebody is frying something downstairs, and arguing with it. The day hasn't asked you for anything yet.`),
      when(dread(50), `The moon is in the window. It doesn't set now. Downstairs people are talking quietly, in the way they do in a house with someone ill in it.`),
      when(all({ shard: ["drowned", "claimed"] }, BEFORE), `Behind your breastbone, two hundred and fourteen people would like to know what's for breakfast.`),
      when(unset("met_pip"), `There are small black footprints on the quilt. They come up as far as your face, stay there for some time, and leave by the window.`),
      when(all({ companion: "pip" }, unset("pip_talk")), `There's a weight across your feet. It's warm, it's sooty, and it's pretending to be asleep.`),
      when(DREAMING, `You were dreaming. There was a table, and somebody stood up when you came in.`),
    ],
    choices: [
      { id: "dream", label: "Shut your eyes. Catch the end of the dream.", if: DREAMING, goto: "hub.dream" },
      { id: "pip", label: "Talk to the weight on your feet", if: all({ companion: "pip" }, unset("pip_talk")), goto: "hub.pip_morning" },
      { id: "prints", label: "Follow the small black footprints", if: unset("met_pip"), goto: "hub.pip" },
      { id: "down", label: "Go down. There's bacon.", goto: "hub.inn" },
      { id: "out", label: "Straight out to the square", goto: "hub.square" },
    ],
  },

  {
    id: "hub.dream", region: "hub", title: "The Second Chair", backdrop: "throne", mood: "eerie", speaker: "vaelor",
    text: [
      when(DREAM_ONE, `A long table, a lamp, two chairs. An old man in the far one is mending a cup, and he gets up when you come in. He'd be easier to hate if he hadn't done that.`),
      when(DREAM_ONE, `"I was oathkeeper here," says Vaelor. "If you had a promise to make, you came and made it in front of me. I witnessed thousands. Weddings, mostly. I could tell you how many held. But it's late, and you've had a day."`),
      when(all(DREAM_ONE, { vow: true }), `"One came in a while ago with nobody attached to it," he says. "'{vow}' No witness and no name. I've put it on the shelf by the window, in case somebody calls for it." He doesn't look at you when he says so.`),
      when(DREAM_TWO, `The cup is mended. He has set it at your side of the table.`),
      when(DREAM_TWO, `"You settled one without asking me," says Vaelor. "I'm not angry. I was curious what you'd do. I made you able to be curious, so I could hardly complain."`),
      when(DREAM_THREE, `He's old tonight. The lamp shows more of him than he'd like.`),
      when(DREAM_THREE, `"When it's joined," he says, "nobody will say 'back by supper' and mean 'goodbye.' No child will wait at a window. I'd like you to say that to yourself before you say no to me. And then I'd like you to tell me what you'd put against it."`),
      when(DREAM_FOUR, `The table, the lamp, the two chairs. He's asleep in the far one. You hadn't known that he did.`),
      when(DREAM_FOUR, `There's a blanket folded on your chair with a note pinned to it, in the old and beautiful hand. LATE, it says. I AM SORRY. FOR THE ROAD. His own hands are blue with cold. You find that you're standing very quietly.`),
    ],
    choices: [
      {
        id: "howmany", label: `"Tell me how many held."`, if: DREAM_ONE,
        text: `"Nine hundred and six," says Vaelor, at once. He turns the cup to look for the crack. "I used to go round and visit them."`,
        do: [{ flag: "dream_1" }, { xp: 10 }], goto: "hub.inn",
      },
      {
        id: "me", label: `"What has that got to do with me?"`, if: DREAM_ONE,
        text: `"Everything," he says, with so much kindness that you wake up.`,
        do: [{ flag: "dream_1" }, { xp: 10 }], goto: "hub.inn",
      },
      {
        id: "made", label: `"What was it like, making me?"`, if: DREAM_TWO, approach: "honest",
        text: `"Six winters," says Vaelor. "The first hour you were awake, you asked me why it was cold. I went to find you a blanket. I was a long time about it. I was composing myself."`,
        do: [{ flag: "dream_2" }, { flag: "knows_maker" }, { candor: 1 }, { xp: 15 }, { note: "Vaelor made you, over six winters. The first thing you asked him was why it was cold." }], goto: "hub.inn",
      },
      {
        id: "lullabies", label: `"The lullabies. Were those from you?"`, if: DREAM_TWO,
        text: `The cup goes down on its saucer. It takes him two tries. "Making you was six winters' work," says Vaelor. "That question isn't about the work. Ask me when you come up. I'd like to be asked it in person."`,
        do: [{ flag: "dream_2" }, { flag: "knows_maker" }, { flag: "asked_lullabies" }, { xp: 15 }, { note: "Vaelor made you, over six winters. He wouldn't say who sang the lullabies. He'd like to be asked in person." }], goto: "hub.inn",
      },
      {
        id: "forced", label: `"They'd only come back because they had to."`, if: DREAM_THREE, approach: "honest",
        text: `"Do you think the child minds why?" says Vaelor. He isn't scoring a point. He wants to know. You wake with the question still going.`,
        do: [{ flag: "dream_3" }, { candor: 1 }, { xp: 15 }], goto: "hub.inn",
      },
      {
        id: "askchild", label: `"I'd ask the child."`, if: DREAM_THREE,
        text: `He laughs, once, as if it had got out. "Yes," he says. "You would. All those oaths, and I never..." He looks round for something to write with.`,
        do: [{ flag: "dream_3" }, { flag: "vaelor_laughed" }, { xp: 15 }], goto: "hub.inn",
      },
      {
        id: "nothing", label: `"I haven't got anything yet."`, if: DREAM_THREE,
        text: `"No," says Vaelor. "Nor had I. That's how it starts." He says it like someone holding a door.`,
        do: [{ flag: "dream_3" }, { xp: 15 }], goto: "hub.inn",
      },
      {
        id: "cover", label: "Put the blanket round him", if: DREAM_FOUR,
        text: `He doesn't stir. When you wake up you're freezing, and you lie there and find that you don't regret it, and that it doesn't settle anything.`,
        do: [{ flag: "dream_4" }, { flag: "vaelor_blanket" }, { xp: 15 }], goto: "hub.inn",
      },
      {
        id: "keep", label: "Take it. He meant it for you.", if: DREAM_FOUR,
        text: `You wake up warm. It's grey wool, hand-hemmed, and it's across the bed. Mira turns over a corner. "That isn't one of mine," she says.`,
        do: [{ flag: "dream_4" }, { flag: "took_blanket" }, { xp: 15 }], goto: "hub.inn",
      },
      { id: "wake", label: "Wake up", goto: "hub.inn_morning" },
    ],
  },

  {
    id: "hub.sable", region: "hub", title: "The Corner Table", backdrop: "tavern", mood: "calm", speaker: "sable",
    text: [
      `"Sit down. You've been deciding whether to for four minutes." She moves a courier's bag off the chair with one foot. "Sable. I read people for a living. You count the exits and then apologise to them."`,
      when({ cls: "fighter" }, `"Soldier's shoulders," she goes on, "and nobody to salute. That must itch."`),
      when({ cls: "barbarian" }, `"You set your cup down like an egg," she goes on. "People only do that once they've broken a lot of cups."`),
      when({ cls: "rogue" }, `"You've noticed my purse, my boot knife and the second knife," she goes on. "Nobody gets the second knife."`),
      when({ cls: "ranger" }, `"You took the seat with the wind behind it," she goes on. "We're indoors."`),
      when({ cls: "monk" }, `"You haven't fidgeted once," she goes on. "You're making the whole room nervous."`),
      when({ cls: "paladin" }, `"You'd return a lost purse," she goes on, "and then lie awake in case you'd been smug about it."`),
      when({ cls: "cleric" }, `"You looked at my cough before you looked at me," she goes on. "I haven't got a cough." A pause. "Have I got a cough?"`),
      when({ cls: "druid" }, `"You said good evening to the table," she goes on. "It's been furniture for sixty years. I expect it was touched."`),
      when({ cls: "bard" }, `"You're working out what rhymes with Sable," she goes on. "It's table. Everybody gets table."`),
      when({ cls: "wizard" }, `"You've read the menu, the licence over the door and my letters upside down," she goes on. "You liked the licence best."`),
      when({ cls: "sorcerer" }, `"The candles lean toward you," she goes on. "You've noticed. You were hoping I hadn't."`),
      when({ cls: "warlock" }, `"You listen like somebody with another conversation going on underneath," she goes on.`),
      when({ cls: "tinker" }, `"This table wobbled when I sat down," she goes on. "I've been watching your hands the whole time, so I'd like to know how."`),
      when({ cls: "oathbinder" }, `"You walk round the word 'promise' as if there's a hole in the floor there," she goes on.`),
      when({ cls: "stormcaller" }, `"My hair has been standing up since you came in," she goes on. "I'm choosing to blame you."`),
      when({ cls: "witchblade" }, `"Your blade's humming," she goes on. "Does it take requests?"`),
      when({ cls: "runesmith" }, `"You've been reading the scratches on the bar in case they mean something," she goes on. "That one's 'Dob loves Ann.'"`),
      when({ cls: "dreamwalker" }, `"You look at people as if you've seen them asleep," she goes on. "I'd keep that to yourself."`),
      when({ cls: "beastbound" }, `"The cat hates everybody," she goes on. "The cat is on your foot."`),
      when({ cls: "chronicler" }, `"You're writing this down," she goes on. "No, carry on. It's one B."`),
      when({ flaw: "needed" }, `"You've also moved that stool, picked up a glove and nearly paid for a stranger's soup," she says. "Nobody asked. I'd keep an eye on that. I know people who'd find it very useful."`),
      when({ flaw: "why" }, `"And you've looked at my bag eleven times," she says. "You won't sleep now, will you? It's socks." You know that it isn't only socks. She knows that you know.`),
      when({ flaw: "temper" }, `"And you're the patient kind," she says. "They're the ones I sit furthest from. I like to know where the edge is, and you people never know yourselves."`),
      when({ flaw: "keeps" }, `"There's a bootlace in your pocket, two buttons, and something Garrick said to you on the way in," she says. "The buttons I'd hang on to."`),
      when({ flaw: "alone" }, `"And you were going to stand," she says. "With a chair there. You'd have told me it was no trouble."`),
      when({ flaw: "praise" }, `"You did that rather well, sitting down," she says. She watches you be pleased about it. "Oh dear," says Sable, not unkindly.`),
      `"I'm between employers," she says. "You're between everything."`,
    ],
    choices: [
      {
        id: "honest", label: `"I miss things. You don't. Come with me."`, approach: "honest",
        check: { skill: "persuasion", dc: 11, tags: ["truth", "charm"] },
        success: {
          text: `"That's the first straight offer I've had in a year," says Sable. "It's disgusting. Yes."`,
          do: [{ companion: "sable" }, { approval: ["sable", 10] }, { xp: 10 }], goto: "hub.inn",
        },
        fail: {
          text: `"You just told a stranger where your blind side is," says Sable. She closes her eyes briefly. "Fine. Somebody has to stand on it."`,
          do: [{ companion: "sable" }, { approval: ["sable", 4] }, { xp: 5 }], goto: "hub.inn",
        },
      },
      {
        id: "pull", label: `"You're bored. I'm not boring."`, approach: "pull",
        check: { skill: "deception", dc: 12, tags: ["charm", "mind"] },
        success: {
          text: `She laughs out loud. "That's my line. I've used that on a bishop." She picks up her bag. "Do it to me again and I'll charge you. Let's go."`,
          do: [{ companion: "sable" }, { flag: "sable_pulled" }, { approval: ["sable", 6] }, { xp: 10 }], goto: "hub.inn",
        },
        fail: {
          text: `"Elbow off the table, less eyebrow, and never say 'bored' to a bored woman," says Sable, getting up. "I'm coming with you. That was painful, and it's fixable."`,
          do: [{ companion: "sable" }, { flag: "sable_pulled" }, { approval: ["sable", 3] }, { xp: 5 }], goto: "hub.inn",
        },
      },
      {
        id: "read", label: "Read her back", approach: "mind", once: true,
        check: { skill: "insight", dc: 13, tags: ["mind", "truth"], adv: { has: "mirror_shard" } },
        success: {
          text: `"There's a letter in that bag, and you haven't decided whether to send it," you say. The foot stops moving. "Well," says Sable, in quite a different voice. "I'd better keep an eye on you."`,
          do: [{ companion: "sable" }, { flag: "sable_suspected" }, { approval: ["sable", 6] }, { xp: 20 }], goto: "hub.inn",
        },
        fail: {
          text: `You tell her that underneath it all she's kind. She's extremely polite about it.`,
          do: [{ approval: ["sable", 2] }],
        },
      },
      { id: "back", label: "Another time", goto: "hub.inn" },
    ],
  },
];

// ---------------------------------------------------------------- by the fire

const fireside = [
  {
    id: "hub.fire", region: "hub", title: "By the Fire", backdrop: "tavern", mood: "calm",
    text: [
      `Two good chairs. The inn cat has one of them and is keeping an eye on the other. You take the stool, and hold your hands out to the logs.`,
      when(TALK_ONE, `The table beside you is breathing. There's a corner of blanket under it, and a green ribbon.`),
      when(TALK_TWO, `Mira has taken off her apron. You've never seen that. She has poured two cups of something.`),
      when(TALK_THREE, `Reeve Holt comes in, goes out, comes in again and sits down with his boots off, as if that had been the plan.`),
      when(TALK_OREN, `Brother Oren has his bad knee up on a cushion and his prayer book shut on one thumb.`),
      when(TALK_SABLE, `Sable was writing a letter and has stopped. She's looking at you instead of the page.`),
      when(not(any(TALK_ONE, TALK_TWO, TALK_THREE, TALK_OREN, TALK_SABLE)), `Nobody wants anything from you for the moment. You try to work out what you do with your hands when that happens.`),
    ],
    choices: [
      { id: "one", label: "Say hello to the table", if: TALK_ONE, goto: "hub.fire_one" },
      { id: "two", label: "Take the second cup", if: TALK_TWO, goto: "hub.fire_two" },
      { id: "three", label: "Sit with the Reeve", if: TALK_THREE, goto: "hub.fire_three" },
      { id: "oren", label: "Ask Oren about the book", if: TALK_OREN, goto: "hub.fire_oren" },
      { id: "sable", label: `Ask Sable who the letter's for`, if: TALK_SABLE, goto: "hub.sable_truth" },
      {
        id: "doze", label: "Doze until the logs fall in (short rest)",
        text: `You sleep the way the cat does, with one ear up. When the logs fall in you feel better, and the cat has the stool.`,
        do: [{ rest: "short" }],
      },
      { id: "up", label: "Get up", goto: "hub.inn" },
    ],
  },

  {
    id: "hub.fire_one", region: "hub", title: "Past Bedtime", backdrop: "tavern", mood: "wonder", speaker: "tamsin",
    text: [
      `"I'm not here," says the table.`,
      `You sit down on the floor next to it. After a while Tamsin's head comes out. "The baker says people with brands get made. Like chairs." She isn't being unkind. She likes chairs.`,
      `"So if somebody makes you," she says, "do they get to say what you're for?"`,
    ],
    choices: [
      {
        id: "made", label: `"Perhaps. Somebody went to a lot of trouble."`,
        text: `She thinks about it. "My dad made me a stool," she says. "It's for sitting. I mostly stand on it." She goes up to bed. You stay where you are for some time.`,
        do: [{ flag: "fire_1" }, { flag: "said_made" }, { approval: ["tamsin", 5] }, { xp: 10 }], goto: "hub.fire",
      },
      {
        id: "mine", label: `"I think I get to say. I haven't said yet."`, approach: "honest",
        text: `"When will you?" You don't know. "Can I be told first?" You shake on it. Her hand is very small, and there has been jam.`,
        do: [{ flag: "fire_1" }, { flag: "said_mine" }, { candor: 1 }, { approval: ["tamsin", 5] }, { xp: 10 }, { note: "You promised Tamsin she'd be the first to know what you're for." }], goto: "hub.fire",
      },
      {
        id: "unsure", label: `"I don't know. What do you think?"`, approach: "honest",
        text: `"I think you're for being found," says Tamsin, as if you're a bit slow. "I did it already. You can just get on with things." She's asleep before you've got an answer to that.`,
        do: [{ flag: "fire_1" }, { flag: "said_unsure" }, { candor: 1 }, { approval: ["tamsin", 5] }, { xp: 10 }], goto: "hub.fire",
      },
    ],
  },

  {
    id: "hub.fire_two", region: "hub", title: "Two Cups", backdrop: "tavern", mood: "sorrow", speaker: "mira",
    text: [
      `"Who do you think you are?" says Mira. It takes you a moment to realise she's asking.`,
      `She nods at the coat. "That was Tamsin's father's. I told her it was fever. It wasn't. He sells buttons in Harrow, and he's got two boys." She turns her cup a quarter turn. "Nine years I've had that in the wrong column. So. I've shown you mine."`,
    ],
    choices: [
      {
        id: "coat", label: `"Somebody in a borrowed coat."`, approach: "honest",
        text: `Mira gets the ledger, finds the page and changes one word. Then she turns it round so you can read it. One coat. Given.`,
        do: [{ flag: "fire_2" }, { flag: "knows_coat" }, { flag: "coat_given" }, { flag: "said_unsure" }, { candor: 1 }, { approval: ["mira", 10] }, { xp: 10 }], goto: "hub.fire",
      },
      {
        id: "dishes", label: `"The one who did the dishes."`, if: flag("washed_up"),
        text: `"Forty bowls," Mira agrees. "I counted. There's a husband I couldn't say as much for." She tops up your cup, and you listen to the rain not needing either of you.`,
        do: [{ flag: "fire_2" }, { flag: "knows_coat" }, { flag: "said_mine" }, { approval: ["mira", 10] }, { xp: 10 }], goto: "hub.fire",
      },
      {
        id: "built", label: `"I'm afraid I'm whatever he built."`, approach: "honest",
        text: `"My father built this place for a grain store," says Mira. You both look at it: the beams, the drying socks, the cat. "He was livid," she says.`,
        do: [{ flag: "fire_2" }, { flag: "knows_coat" }, { flag: "said_made" }, { candor: 1 }, { approval: ["mira", 8] }, { xp: 10 }], goto: "hub.fire",
      },
      {
        id: "dodge", label: "Ask how she's sleeping instead. It'll work.", approach: "pull",
        text: `It works. She talks for an hour and it does her good. She gets as far as the stairs before she stops. "You never said a word about yourself," she says. "You're good at that." It isn't praise.`,
        do: [{ flag: "fire_2" }, { flag: "knows_coat" }, { flag: "dodged_mira" }, { strings: 1 }, { approval: ["mira", 2] }], goto: "hub.fire",
      },
    ],
  },

  {
    id: "hub.fire_three", region: "hub", title: "The Notice", backdrop: "tavern", mood: "sorrow", speaker: "garrick",
    text: [
      `Holt takes a folded paper out of his coat. "Order of removal," he says. "I wrote it out the day you came. Been carrying it since." He folds it once more and pushes it under the short leg of the table. The table stops rocking.`,
      `"You'll be going up there," he says. "If it goes badly somebody will ask me who you were, and I'll have to put something down. What do I put?"`,
    ],
    choices: [
      {
        id: "why", label: `"Put that I asked why."`,
        text: `Holt writes it on the back of his hand, since the paper's busy. "That all?" he says. You tell him it was a lot of trouble at the time.`,
        do: [{ flag: "fire_3" }, { flag: "said_mine" }, { approval: ["garrick", 8] }, { xp: 10 }], goto: "hub.fire",
      },
      {
        id: "maker", label: `"Made by Vaelor. Return to sender."`,
        text: `He doesn't write that. "I'll put where you lived," says Holt. "That's what we put for everybody."`,
        do: [{ flag: "fire_3" }, { flag: "said_made" }, { approval: ["garrick", 8] }, { xp: 10 }], goto: "hub.fire",
      },
      {
        id: "unsure", label: `"Put that you never found out."`, approach: "honest",
        text: `"I've a notion," says Holt, and he doesn't share it. He sits with you until the fire is right down. It isn't in his duties.`,
        do: [{ flag: "fire_3" }, { flag: "said_unsure" }, { candor: 1 }, { approval: ["garrick", 8] }, { xp: 10 }], goto: "hub.fire",
      },
      {
        id: "blank", label: `"Leave it blank. I'll come back and fill it in."`,
        text: `"Don't say that," says Holt, quickly. "People say that." Then, after a long time: "When?" You open your mouth and hear yourself say, "By supper."`,
        do: [{ flag: "fire_3" }, { flag: "promised_return" }, { approval: ["garrick", 6] }, { xp: 10 }, { note: "You told Reeve Holt you'd be back by supper." }], goto: "hub.fire",
      },
    ],
  },

  {
    id: "hub.fire_oren", region: "hub", title: "The Hours", backdrop: "tavern", mood: "sorrow", speaker: "oren",
    text: [
      when(flag("oren_pulled"), `"People will die without you," says Oren. "That's what you told me. It was well aimed. I've used it myself, on tired nurses. I knew it as it went in." He isn't cross. It's one craftsman to another.`),
      `"My faith went out this spring," he says, "like a lamp, on a night with no wind. I still keep the hours. Four times a day I say the words to an empty room and feel a fool, and then I do it again."`,
      `He shifts the knee. "You were made by someone. Do you ever talk to him?"`,
    ],
    choices: [
      {
        id: "worse", label: `"He talks to me. It isn't better."`, approach: "honest",
        text: `Oren laughs until the knee objects. "No," he says, wiping his eyes. "No, I don't suppose it would be."`,
        do: [{ flag: "oren_talk" }, { candor: 1 }, { approval: ["oren", 8] }, { xp: 10 }], goto: "hub.fire",
      },
      {
        id: "pray", label: `"Would you pray for me anyway?"`,
        text: `"I have been," says Oren. "Twice a day, since the road. I didn't like to say. I thought you might want it done by somebody who believed it."`,
        do: [{ flag: "oren_talk" }, { flag: "oren_prays" }, { approval: ["oren", 10] }, { xp: 10 }], goto: "hub.fire",
      },
      {
        id: "sit", label: `"Can I sit in the room while you do it?"`,
        text: `"It's very dull," he warns you. It is. At the end he says amen, and so do you, and you both look up at the ceiling, to be polite.`,
        do: [{ flag: "oren_talk" }, { flag: "oren_prays" }, { flag: "sat_with_oren" }, { approval: ["oren", 10] }, { xp: 10 }], goto: "hub.fire",
      },
      {
        id: "sorry", label: `"I pulled you. I'm sorry."`, if: flag("oren_pulled"), approach: "honest",
        text: `"Ask me straight, next time," says Oren. "I'd have said yes. That's the annoying part." He goes back to his book. He's smiling at it, slightly.`,
        do: [{ flag: "oren_talk" }, { unflag: "oren_pulled" }, { strings: -1 }, { candor: 1 }, { approval: ["oren", 8] }, { xp: 10 }], goto: "hub.fire",
      },
    ],
  },

  {
    id: "hub.sable_truth", region: "hub", title: "What She Wrote", backdrop: "tavern", mood: "tense", speaker: "sable",
    first: [{ flag: "sable_truth" }, { note: "Sable has been sending reports on you to a grey seal up the last road." }],
    text: [
      `She turns the letter round so you can read it. SUBJECT ATE. SUBJECT APOLOGISED TO A GATE. SUBJECT ASKED IF I WAS ALL RIGHT.`,
      `"Grey seal, address up the last road, pays on the first of the month," says Sable. "He writes please. I was told where you'd be lying before you were lying there." She's watching your hands. "I'm telling you because I got to that third line and couldn't think what came next."`,
    ],
    choices: [
      {
        id: "thanks", label: `"That hurts. Thank you for saying it."`, approach: "honest",
        text: `"Don't thank me," says Sable. "I've had people cry and I've had people swing. I haven't got anything ready for thank you." The letter goes in the fire. She watches all of it burn.`,
        do: [{ flag: "sable_ended" }, { candor: 1 }, { approval: ["sable", 12] }, { xp: 15 }], goto: "hub.fire",
      },
      {
        id: "dictate", label: `"Pass me the pen. I'll do this one."`,
        text: `SUBJECT IS WELL, you write. SUBJECT WOULD RATHER BE ASKED DIRECTLY. It goes off by the night coach. Two evenings later the brand clears its throat. "Noted," says Vaelor, a little stiffly.`,
        do: [{ flag: "sable_dictated" }, { approval: ["sable", 10] }, { xp: 20 }], goto: "hub.fire",
      },
      {
        id: "double", label: `"Keep writing. Say what I tell you to say."`, approach: "pull",
        text: `She looks at you for a long moment. "There he is," she says. "I wondered whether you had one of those in you." She dips the pen. You can't tell if she's relieved.`,
        do: [{ flag: "sable_double" }, { strings: 1 }, { approval: ["sable", 4] }, { xp: 15 }], goto: "hub.fire",
      },
      {
        id: "walk", label: "Go and walk round the pump for an hour",
        text: `When you come back she hasn't moved, and nor has the letter. Her soup has a skin on it. You sit down. After a while she burns the page, and after another while you eat her soup.`,
        do: [{ flag: "sable_ended" }, { approval: ["sable", 6] }, { xp: 10 }], goto: "hub.fire",
      },
    ],
  },
];

// ---------------------------------------------------------------- people behind doors

const PULL_OPEN = all(flag("pulled_crowd"), unset("holt_settled"), BEFORE);
const DESK_CLEAR = all(not(PULL_OPEN), not(CLAIM));

const people = [
  {
    id: "hub.chapel", region: "hub", title: "The Hymnal Door", backdrop: "chapel", mood: "calm", speaker: "oren",
    text: [
      when(not({ companion: "oren" }), `Brother Oren is up a ladder on a bad knee, filling a lamp that nobody asked for. "Mind the hymnal," he says. "Holding that door is the most use it's been since spring."`),
      when(not({ companion: "oren" }), `He sees the brand, and comes down a rung at a time to look at it. "Ah," he says. "I've read about those. I'd been hoping it was allegory."`),
      when({ companion: "oren" }, `Wax, old rain, forty empty seats and somebody's umbrella. The lamps are full. Oren goes round and checks them anyway while you wait, with a hand on the end of each pew as he passes, like a man counting heads.`),
      when(all({ companion: "oren" }, flag("oren_prays")), `At the rail he stops and says a few words under his breath. He used to look round first, to see if anyone had noticed. He doesn't now.`),
      when(all(flag("wren_released"), flag("drowned_pulled_wren")), `There's a card on the sill from Saint Orrin's, in a careful old hand. YOU HAD NO NEED TO GUESS, it says. I HAD VERY NEARLY GOT TO IT. WREN.`),
      when(all(flag("wren_released"), unset("drowned_pulled_wren")), `There's a new candle on the sill for Saint Orrin's. It has burned right down, the way candles are supposed to.`),
    ],
    choices: [
      {
        id: "honest", label: `"I'm going somewhere bad. Come with me?"`, if: not({ companion: "oren" }), approach: "honest",
        check: { skill: "persuasion", dc: 11, tags: ["truth", "holy"] },
        success: {
          text: `"With this knee?" says Oren. He's already looking for his stick.`,
          do: [{ companion: "oren" }, { approval: ["oren", 8] }, { xp: 10 }], goto: "hub.square",
        },
        fail: {
          text: `"I'd slow you down," he says. "And I'd pray, and not mean it, and you'd be able to tell." You've got as far as the pump when you hear the stick coming after you, tapping, in a temper.`,
          do: [{ companion: "oren" }, { approval: ["oren", 4] }, { xp: 5 }], goto: "hub.square",
        },
      },
      {
        id: "pull", label: "Tell him people will die without him", if: not({ companion: "oren" }), approach: "pull",
        check: { skill: "deception", dc: 12, tags: ["charm", "mind"] },
        success: {
          text: `You watch it go in. He doesn't argue. He packs his bag with both hands, very neatly, like a man who has been handed a sentence and finds it fits.`,
          do: [{ companion: "oren" }, { flag: "oren_pulled" }, { approval: ["oren", 2] }, { xp: 10 }], goto: "hub.square",
        },
        fail: {
          text: `"That's a hook," says Oren mildly. "I've set a few myself. No, I'll come. I'd like to meet whoever taught you."`,
          do: [{ companion: "oren" }, { flag: "oren_pulled" }, { approval: ["oren", -2] }, { xp: 5 }], goto: "hub.square",
        },
      },
      {
        id: "knee", label: "Have a look at that knee first", if: not({ companion: "oren" }), once: true, approach: "skill",
        check: { skill: "medicine", dc: 11, tags: ["heal", "nature", "holy"] },
        success: {
          text: `Something shifts that hasn't shifted since spring. He stands on it. He tries it on the step. "Well, that's awkward," says Oren. "Now I've no excuse." He gets his stick, out of habit.`,
          do: [{ companion: "oren" }, { flag: "oren_knee" }, { approval: ["oren", 12] }, { xp: 15 }], goto: "hub.square",
        },
        fail: {
          text: `It makes a noise like a gate. "That's worse," says Oren. He bends it. "No. That's different. I'll take different." Nobody had asked about it in months, he says.`,
          do: [{ approval: ["oren", 6] }, { xp: 5 }],
        },
      },
      {
        id: "brand", label: "Ask what he's read about the brand", if: { companion: "oren" }, once: true, approach: "skill",
        check: { skill: "religion", dc: 11, tags: ["holy", "lore", "shadow"] },
        success: {
          text: `Between you, you get the old book open at the right page. An oath-stone isn't put in, it says. It grows, round a promise, the way a pearl does round grit. "So what you have there," says Oren slowly, "is the grit."`,
          do: [{ flag: "brand_lore" }, { xp: 15 }, { note: "An oath-stone grows round a promise, the way a pearl grows round grit." }],
        },
        fail: {
          text: `The right page has been pressed flat round somebody's primrose for about a hundred years. Neither of you has the heart. "It'll come to us," says Oren.`,
          do: [{ approval: ["oren", 3] }, { xp: 5 }],
        },
      },
      {
        id: "hymnal", label: "Give him the wet hymnal", if: all({ companion: "oren" }, { has: "wet_hymnal" }), once: true,
        text: `He peels it open at page forty and reads what's written in the margin. Then he shuts it, and swaps it for the one that's been holding the door, and puts that one back on the shelf. "There," he says. "That one's been to church."`,
        do: [{ item: "wet_hymnal", qty: -1 }, { approval: ["oren", 8] }, { xp: 10 }],
      },
      {
        id: "kettle", label: "Tell Oren about a promise you broke", if: KETTLE, once: true, approach: "honest",
        text: `You tell him about a drowned boy and a kettle, and who you told. "Did it help her?" says Oren. It did. That's what bothers you. "Yes," he says. "It would be a good deal simpler if it hadn't." He lights the candle himself, and doesn't say what you owe for it.`,
        do: [{ flag: "kettle_told" }, { candor: 1 }, { approval: ["oren", 5] }, { xp: 10 }],
      },
      {
        id: "candle", label: "Light a candle", if: any(not(KETTLE), { companion: "oren" }), once: true,
        text: `Oren asks who it's for, so that he can write it down. "I don't know," you say. "Somebody sang to me." He thinks about the spelling, and writes: Somebody.`,
        do: [{ flag: "lit_candle" }, { approval: ["oren", 5] }, { xp: 5 }],
      },
      {
        id: "sit", label: "Sit in a pew for a minute", if: all(flag("lit_candle"), not(KETTLE)),
        text: `You sit. Nothing happens, at some length, and you feel slightly better for it.`,
      },
      { id: "back", label: "Leave him to his lamps", goto: "hub.square" },
    ],
  },

  {
    id: "hub.reeve", region: "hub", title: "The Reeve's Light", backdrop: "town", mood: "tense", speaker: "garrick",
    text: [
      when(AFTER, `A desk, a cot behind the desk, and a map full of small holes. Holt has taken the pins out one at a time, and kept them in a jar, in case. He's darning a glove. He doesn't bother to hide it.`),
      when(BEFORE, `A desk, a cot behind the desk, and a map stuck with red pins. The pins are close together. Holt is darning a glove, badly, and puts it in a drawer when you come in.`),
      when(PULL_OPEN, `"You turned my own street on me with one sentence," says Holt. "I've had two nights to think about it. I still can't decide if I'm angry or if I want lessons."`),
      when(all(BEFORE, not(PULL_OPEN), not({ shards: 2 })), `"Still here," says Holt. It's possible that he's asking.`),
      when(all(not(PULL_OPEN), { shards: 2 }), `There's a second chair on your side of the desk. "It was in the way," says Holt.`),
      when(CLAIM, `There's a claim on the desk from the farms below Saint Orrin's: one road, one barn, one grandfather fetched down off a roof. Beside WHO OPENED IT Holt has left a blank. He's taking care not to look at you.`),
      when(all(jobDone("crows"), DESK_CLEAR), `A single button sits on a clean square of paper by the lamp. He doesn't mention it, so neither do you.`),
      when(all(flag("cinder_vast_jailed"), DESK_CLEAR, BEFORE), `Overseer Vast is in the cell, doing the gaol's accounts. Nobody asked him to. They'd never been done.`),
      when(all(dread(75), DESK_CLEAR), `There's no room for more pins. He's started leaning them.`),
      when(all(flag("isolde_ally"), unset("cinder_vast_jailed"), DESK_CLEAR), `A letter from Isolde Karn is open on the blotter. He's underlined two sentences and written "fair" beside one of them.`),
    ],
    choices: [
      {
        id: "sorry", label: `"It was a cheap trick. I'm sorry."`, if: PULL_OPEN, approach: "honest",
        text: `"It was a good trick," says Holt. "That's my complaint about it." He pushes the spare cup across the desk. It's cold, and he watches until you've drunk it.`,
        do: [{ flag: "holt_settled" }, { strings: -1 }, { candor: 1 }, { approval: ["garrick", 10] }, { xp: 10 }],
      },
      {
        id: "lessons", label: "Offer him the lessons", if: PULL_OPEN, approach: "pull",
        text: `You show him where to stand, and what to leave unsaid. He's appallingly good at it. "I don't like this," says Holt at the end, "and I'd like to keep it." You've made something there, and you're not sure what.`,
        do: [{ flag: "holt_settled" }, { flag: "taught_holt" }, { strings: 1 }, { approval: ["garrick", 5] }, { xp: 10 }],
      },
      {
        id: "why", label: `"Why do you want me gone?"`, if: all(BEFORE, not(PULL_OPEN), not(SUPPER)), once: true,
        text: `"I've buried one branded man," says Holt. "I'm not a quick digger." He looks at the map until you've stopped looking at him.`,
        do: [{ approval: ["garrick", 2] }, { xp: 5 }],
      },
      {
        id: "pins", label: "Study the pins", if: all(BEFORE, not(PULL_OPEN)), once: true, approach: "skill",
        check: { skill: "investigation", dc: 12, tags: ["lore", "nature", "truth"], adv: { has: "brass_compass" } },
        success: {
          text: `Each one is a wolf that used to be a dog. They aren't scattered. They make a ring, and the ring has a middle, and you woke up in it. Holt had got that far as well. He'd been wondering whether to say.`,
          do: [{ flag: "pins_read" }, { flag: "pins_seen" }, { approval: ["garrick", 5] }, { xp: 15 }, { note: "The wolves make a ring on Holt's map. You woke up in the middle of it." }],
        },
        fail: {
          text: `They look like pins. "Took me a month too," says Holt. Each one's a wolf, he tells you, that used to be somebody's dog. He's stopped writing the names on.`,
          do: [{ flag: "pins_seen" }, { approval: ["garrick", 3] }, { xp: 5 }],
        },
      },
      {
        id: "count", label: "Look at the map again", if: all(BEFORE, flag("pins_seen"), not(PULL_OPEN)),
        text: `There's one more pin than last time. Holt sees you counting. Neither of you says a number.`,
      },
      {
        id: "supper", label: `"I said I'd be back by supper."`, if: SUPPER, once: true,
        text: `"You did say that," says Holt. He gets out a plate with another plate upside down on top of it. It was hot at some point. He doesn't mention how many nights he has done this. You eat all of it.`,
        do: [{ unflag: "promised_return" }, { flag: "kept_supper" }, { candor: 1 }, { approval: ["garrick", 12] }, { xp: 15 }, { note: "You told Reeve Holt you'd be back by supper, and you came. He'd kept the plate." }],
      },
      {
        id: "geese", label: "Ask what he does all day now", if: AFTER,
        text: `"Geese," says Holt. "It's mostly geese." He looks ten years younger, and faintly insulted.`,
      },
      {
        id: "sign", label: "Write your own name in the blank", if: CLAIM, once: true, approach: "honest",
        text: `"That's going to cost you twenty gold," says Holt. You say you know. He blots it for you, carefully, and turns it to the light. "Most people start by asking who'd find out," he says.`,
        do: [{ flag: "lake_signed" }, { candor: 1 }, { gold: -20 }, { approval: ["garrick", 8] }, { xp: 10 }],
      },
      {
        id: "writ", label: "Put a hunter's writ on his desk", if: { has: "hunters_writ" }, once: true,
        text: `Holt reads the description out. "'Asks questions.' Well, they've got you there." He files it under spoiled paper and pays you the bond out of the cash tin.`,
        do: [{ item: "hunters_writ", qty: -1 }, { gold: 15 }, { approval: ["garrick", 5] }],
      },
      { id: "back", label: "Let him get on", goto: "hub.square" },
    ],
  },

  {
    id: "hub.barrel", region: "hub", title: "The Office", backdrop: "town", mood: "calm", speaker: "tamsin",
    text: [
      `Inside: a cushion, a candle end, and a slate in two columns. THINGS HE KNOWS goes down both sides. THINGS HE DOESN'T is shorter, and underlined. It all smells of apple core.`,
      when(unset("knows_maker"), `At the top of the short one it says: WHO.`),
      when(flag("knows_maker"), `At the top of the short one, WHO MADE HIM has been crossed out, gently, with a ruler. Under it is a new line. WHAT NOW.`),
      when(all(jobDone("baby"), unset("tamsin_told")), `BABIES has gone up under things you know, with a question mark.`),
      when(flag("tamsin_told"), `There's a third column now. MINDING FOR HIM, it says. It has one thing in it.`),
      when(all({ has: "tamsins_ribbon" }, not(MESSAGE)), `She checks that the ribbon's still on your wrist before she says hello.`),
      when(MESSAGE, `"You've got a message," she says. "Enoch Dace. On the bench. He says it's not an emergency, and he says it in a funny voice."`),
    ],
    choices: [
      { id: "message", label: "Go and see what Enoch wants", if: MESSAGE, goto: "hub.biscuit_after" },
      {
        id: "whistle", label: "Find out whether you can whistle", once: true, approach: "skill",
        check: { skill: "performance", dc: 12, tags: ["music", "beast"] },
        success: {
          text: `You can. It comes out as every bird in the valley, one after another, and people look up. Tamsin rubs a line off the slate. She looks as if she'd been hoping to keep it.`,
          do: [{ flag: "tried_whistling" }, { approval: ["tamsin", 3] }, { xp: 10 }],
        },
        fail: {
          text: `You can't. You understand the physics perfectly and what comes out is spit. Tamsin is overjoyed. "I'll teach you," she says. "It'll take ages."`,
          do: [{ flag: "tried_whistling" }, { flag: "whistle_lessons" }, { approval: ["tamsin", 8] }, { xp: 10 }],
        },
      },
      {
        id: "practise", label: "Whistle her something", if: flag("tried_whistling"),
        text: `Tamsin listens with her eyes shut and gives it a mark out of ten on the slate. She won't show you the slate.`,
      },
      {
        id: "scared", label: `"I'm a bit frightened, actually."`, once: true, approach: "honest",
        text: `She shuffles over. There's room in the barrel for one and a half people. After a while she undoes her ribbon and ties it round your wrist, in a knot of her own. "That's so you remember to come back," she says.`,
        do: [{ candor: 1 }, { item: "tamsins_ribbon" }, { approval: ["tamsin", 8] }],
      },
      {
        id: "buttons", label: "Ask how she is, very casually", if: flag("knows_coat"), once: true,
        text: `You're a bad liar even when you're only asking. "Is it the buttons?" says Tamsin. "I've known for years. He sent a parcel once and it had a label on." She rubs at the slate. "Don't tell Mira I know. She's been so careful."`,
        do: [{ flag: "tamsin_knows" }, { approval: ["tamsin", 5] }, { xp: 15 }, { note: "Tamsin knows about her father. Mira doesn't know she knows." }],
      },
      { id: "back", label: "Leave her to her paperwork", goto: "hub.square" },
    ],
  },

  {
    id: "hub.barrel_after", region: "hub", title: "The Office, Afterwards", backdrop: "town", mood: "wonder", speaker: "tamsin",
    text: [
      when(ended("unbound"), `Tamsin has ruled a line under both columns. "You can cut yourself now," she says. "So I've had to start a new one." It's headed THINGS THAT CAN HAPPEN TO HIM. She has got as far as stairs, geese and soup.`),
      when(ended("rewritten"), `Tamsin has a copy of your oath pinned up inside the barrel, with the door clause underlined. "It says you can go if you tell me why," she says. "So I've made a list of whys that don't count." It's a long list. She'd like you to initial it.`),
      when(ended("keeper"), `The girl in the barrel isn't Tamsin. She's about six, she's visiting from the coast, and she has taken charge of the slate. "Mum says you found her," she tells you. You say it was the other way about. "She said you'd say that," says the girl, and writes it down.`),
      when(ended("rest"), `Tamsin has rubbed WHO off the top of the slate and then written it back in, smaller. "You don't have to know," she says. "I just think we should keep it where we can see it." She has put a flower in the candle holder.`),
      when(ended("everyone"), `Tamsin is in the barrel, because you're at the barrel. The slate has been wiped clean. "I said I'd look after you," she says. You ask what she'd like to do today, and you wait, and you watch her look for the answer. "I said I'd look after you," says Tamsin.`),
      when(ended("apiece"), `The slate just says I'VE USED MINE. DON'T ASK. She won't be drawn. When she thinks you aren't looking she checks your face, quickly, the way you'd check on bread, and whatever she sees there seems to be all right.`),
      when(ended("road"), `Tamsin is taller. She looks at you for some time without saying anything, and then she hits you on the arm, quite hard, and doesn't let go of the sleeve. "I kept it open," she says. She means the office. There's fresh chalk on the sign.`),
      when(ended("inn"), `A goat looks out of the barrel. "That's Later," says Tamsin. "She's my new one. You're finished." It's meant as the highest possible praise. The slate says HE'S FINE, underlined twice, and the goat has eaten one corner of it.`),
    ],
    choices: [
      { id: "morning", label: "Ask her to tell you about that morning", if: UNTOLD_LATE, goto: "hub.that_morning" },
      {
        id: "stop", label: `"You can stop now, Tamsin."`, if: ended("everyone"), approach: "honest", once: true,
        text: `She thinks about it. You can see her thinking, a long way down, like someone waving from the bottom of a well. Then it's gone. "Are you hungry?" says Tamsin. "I said I'd look after you."`,
        do: [{ candor: 1 }],
      },
      {
        id: "entry", label: "Ask what it says about you", if: not(ended("everyone")),
        text: `ASKS QUESTIONS, it says. It has been moved from one column to the other so many times that there's a groove.`,
      },
      { id: "back", label: "Back to the square", goto: "hub.square" },
    ],
  },

  // He gave away the morning he woke. She still has it.
  {
    id: "hub.that_morning", region: "hub", title: "How It Went", backdrop: "crossroads", mood: "wonder", speaker: "tamsin",
    text: [
      `"You waved at me," says Tamsin. "Like I was just somebody." She isn't crying about it. She takes you out to the crossroads by the sleeve, and points at the ground with her stick.`,
      `"You lie there. I'll do me. I'll do you as well, if you forget your lines."`,
      when(flag("woke_new"), `"You said, 'Not dead. New, I think.' You sounded really pleased."`),
      when(flag("woke_checking"), `"You said, 'One moment, I'm checking,' and you counted your fingers. It took you two goes."`),
      when(flag("played_dead"), `"You don't say anything. You're pretending. I knew you were, your nose was moving. I sat down anyway."`),
    ],
    choices: [
      {
        id: "lie", label: "Lie down in the road",
        text: `There's gravel. Something pokes your ear. "Are you dead?" says a girl. "It's fine if you are." You laugh and spoil it, and she makes you go again from the top. She does your part better than you do.`,
        do: [{ flag: "tamsin_told" }, { approval: ["tamsin", 12] }, { xp: 15 }, { note: "Tamsin showed you the morning she found you, with a stick. She's minding it for you now." }], goto: "hub.square",
      },
      {
        id: "feel", label: `"I know it happened. I can't feel it."`, approach: "honest",
        text: `She thinks about that. "I've still got it," she says. "I'll look after it. You can come and ask." She says it the way you'd offer to hold somebody's coat.`,
        do: [{ flag: "tamsin_told" }, { candor: 1 }, { approval: ["tamsin", 12] }, { xp: 15 }, { note: "You can't remember Tamsin finding you. She's minding it for you. You can come and ask." }], goto: "hub.square",
      },
      {
        id: "gave", label: `"I gave it away. It was the best thing I had."`, approach: "honest",
        text: `"Who to?" You tell her. She works it out on her fingers. "It was a good one," she agrees, in the end. "I'd have picked it as well." Then she hands you the stick and lies down in the road, because it's your turn to be her.`,
        do: [{ flag: "tamsin_told" }, { candor: 1 }, { approval: ["tamsin", 12] }, { xp: 15 }, { note: "You told Tamsin what you'd traded her morning for. She'd have picked it as well." }], goto: "hub.square",
      },
    ],
  },

  {
    id: "hub.bryn", region: "hub", title: "Flour on the Stairs", backdrop: "market", mood: "calm", speaker: "bryn",
    text: [
      `Bryn Pell has flour to the shoulder and a burn on one thumb, and she hasn't stopped moving since four this morning. Somebody has given her a stool. There's a tray on it.`,
      when(BRYN_PULLED, `She sees you, and puts down what she's holding. "First batch out, flour on the stairs, the whole street asleep," she says. "You had it all right. I've been trying to work out why I mind."`),
      when(not(BRYN_PULLED), `"It's exactly as loud as I hoped," she tells you, over the ovens. "And nobody in here has been dead for ninety years. I keep checking."`),
    ],
    choices: [
      {
        id: "ask", label: `"I should have just asked you for it."`, if: BRYN_PULLED, approach: "honest",
        text: `"I'd have said yes," says Bryn. "I'd have said it quicker, too." She thinks about charging you for the bun, and charges you half.`,
        do: [{ flag: "bryn_settled" }, { candor: 1 }, { strings: -1 }, { approval: ["bryn", 10] }, { xp: 10 }], goto: "hub.market",
      },
      {
        id: "true", label: `"It was all true, though."`, if: BRYN_PULLED,
        text: `"I know," says Bryn. "That's why." She picks the tray up again. The bread is very good. You'd half hoped that it wouldn't be.`,
        do: [{ flag: "bryn_settled" }, { xp: 5 }], goto: "hub.market",
      },
      {
        id: "evenings", label: `"What do you do with your evenings now?"`, if: not(BRYN_PULLED), once: true,
        text: `"I went to bed," says Bryn, lowering her voice. "On Tuesday, at nine. There was a whole evening out there and I just left it." You've never seen anyone so pleased with a crime.`,
        do: [{ flag: "bryn_evenings" }, { approval: ["bryn", 4] }, { xp: 5 }],
      },
      {
        id: "again", label: "Ask how the evenings are coming along", if: all(flag("bryn_evenings"), not(BRYN_PULLED)),
        text: `"Last night I looked at a wall," says Bryn, radiant.`,
      },
      { id: "bun", label: "Take a bun and get out of her way", text: `It's still too hot to hold. You hold it.`, goto: "hub.market" },
    ],
  },

  {
    id: "hub.pip", region: "hub", title: "An Old Friend", backdrop: "road", mood: "wonder", speaker: "pip",
    first: [{ flag: "met_pip" }],
    text: [
      when(not({ visited: "hub.pip" }), `The fox lands in front of you and leaves a fox-shaped smudge in the air where it was. It's mostly soot, with two eyes put in.`),
      when(not({ visited: "hub.pip" }), `"There you are," it says. "You're late, you look terrible, and you owe me a fish." It sits on your foot. "Pip. We're best friends. You won't remember. I can see how that sounds."`),
      when({ visited: "hub.pip" }, `"Me again," says Pip, who has been sitting in your footprints for half a mile, one after another. "I'm not following you. I was always going to be here. Have you thought about the fish?" It shakes itself, and a small cloud comes off and settles on your boots.`),
      when({ species: "foxkin" }, `It looks at your ears. "And you got those from me," it says. "I'm not asking for them back."`),
      when(any({ species: ["emberkin", "ravenfolk"] }, { cls: "beastbound" }), `It has already decided that you're warm, and climbed up to your shoulder to prove it.`),
    ],
    choices: [
      {
        id: "name", label: `"What did I use to call you?"`, approach: "honest",
        text: `The soot settles. "You didn't," says Pip, after a bit. "You said you'd think of something good. Then there was a bang." It washes a paw that will never be clean. "Pip's just what I've been using."`,
        do: [{ companion: "pip" }, { flag: "pip_unnamed" }, { candor: 1 }, { approval: ["pip", 10] }, { xp: 10 }, { note: "You once told Pip you'd think of a good name. Then there was a bang. That's what Pip says." }], goto: "hub.crossroads",
      },
      {
        id: "tail", label: "Watch its tail while it talks", approach: "mind", once: true,
        check: { skill: "insight", dc: 12, tags: ["mind", "truth", "beast"], adv: { species: "foxkin" } },
        success: {
          text: `The fish is a lie. "Best friends" makes the tail twitch. But at "there you are" it had gone completely still. "Seen enough?" says Pip, and follows you, looking caught.`,
          do: [{ companion: "pip" }, { flag: "pip_half_true" }, { approval: ["pip", 5] }, { xp: 15 }], goto: "hub.crossroads",
        },
        fail: {
          text: `The tail is doing three separate things. "It does that," says Pip, watching it with you. "I've given up asking." It falls in at your heel as though something has been agreed.`,
          do: [{ companion: "pip" }, { approval: ["pip", 5] }, { xp: 5 }], goto: "hub.crossroads",
        },
      },
      {
        id: "remember", label: `"Pip! Of course I remember."`, approach: "pull",
        check: { skill: "deception", dc: 12, tags: ["charm", "illusion", "mind"] },
        success: {
          text: `"Do you?" says Pip. The whole voice changes. It had been ready for anything but that. It doesn't mention the fish again all the way back, and you'd pay a good deal to have that one sentence returned to you.`,
          do: [{ companion: "pip" }, { flag: "pip_pulled" }, { approval: ["pip", 8] }], goto: "hub.crossroads",
        },
        fail: {
          text: `"No you don't," says Pip, quite kindly. "You do a thing with your nose. You always did." It comes along anyway, and you walk for a while with one hand on your nose.`,
          do: [{ companion: "pip" }, { approval: ["pip", 3] }], goto: "hub.crossroads",
        },
      },
      { id: "no", label: `"Not today, fox."`, text: `"Fine," says Pip. "I've waited longer." It sounds like a joke for nearly the whole sentence.`, goto: "hub.crossroads" },
    ],
  },

  {
    id: "hub.pip_morning", region: "hub", title: "Weight on the Quilt", backdrop: "dawn", mood: "wonder", speaker: "pip",
    text: [
      `"I've got one for you," says Pip, who wasn't asleep. "You used to count in the dark, when you were scared. Out loud. You didn't know I was in the wall."`,
      when(flag("pip_true_name"), `The fox looks at the window. "You said my name last night. The proper one. Twice. I didn't move for an hour."`),
      when(all(flag("pip_pulled"), unset("pip_true_name")), `The fox looks at the window. "When you said you remembered me," it says. "You needn't tell me if that was real. I've decided that it was."`),
      `"I could be making this up," Pip adds. "I do, sometimes. How would you know?"`,
    ],
    choices: [
      {
        id: "count", label: `"What did I count?"`,
        text: `"Languages," says Pip. "It took ages. I was always asleep by six hundred." You have never told Pip about the languages. You're nearly certain of that.`,
        do: [{ flag: "pip_talk" }, { approval: ["pip", 6] }, { xp: 10 }, { note: "Pip says you used to count your languages aloud in the dark. You never told Pip about the languages." }], goto: "hub.inn",
      },
      {
        id: "sorry", label: `"I didn't remember. I'm sorry."`, if: flag("pip_pulled"), approach: "honest",
        text: `"I know," says Pip, into the quilt. "You did the nose." A silence. "It was nice, though. Say it again some time when it's true."`,
        do: [{ flag: "pip_talk" }, { unflag: "pip_pulled" }, { candor: 1 }, { strings: -1 }, { approval: ["pip", 10] }, { xp: 10 }], goto: "hub.inn",
      },
      {
        id: "matter", label: `"Does it matter, if you're here now?"`,
        text: `Pip gets up, turns round three times and lies down again, harder. "It does to one of us," says Pip.`,
        do: [{ flag: "pip_talk" }, { approval: ["pip", 4] }, { xp: 10 }], goto: "hub.inn",
      },
    ],
  },
];

// ---------------------------------------------------------------- the board: seven jobs

const jobs = [
  // 1. The dog on the notice is the wolf from the first fight.
  {
    id: "hub.job_biscuit", region: "hub", title: "The End House", backdrop: "town", mood: "sorrow",
    text: [
      `Enoch Dace is eighty and has the kettle on already. There's a blanket by the stove with a dog-shaped dent in it.`,
      `"He'll have gone off after a rabbit," says Enoch. "He's never caught one. I don't believe he'd know what to do." He looks at your coat pocket, and then he looks, very carefully, at the kettle.`,
    ],
    choices: [
      {
        id: "tell", label: "Put the collar on the table. Tell him.", approach: "honest",
        text: `You tell him all of it, including who was holding the weapon. Enoch doesn't interrupt. The kettle does, and neither of you gets up.`,
        do: [{ candor: 1 }], goto: "hub.biscuit_truth",
      },
      {
        id: "lie", label: "Say he ran off with a she-wolf. He looked happy.", approach: "pull",
        check: { skill: "deception", dc: 11, tags: ["charm", "illusion"] },
        success: {
          text: `You give it details: the moonlight, how she waited for him at the wall. Enoch listens with his whole face. "Happy," he says. "Well. There's a thing." He pays you out of a jar marked DOG. The collar stays in your pocket.`,
          do: [{ flag: "biscuit_lie" }, ...finish("biscuit", "You told Enoch that Biscuit ran away with a she-wolf and looked happy.", 10, 15)], goto: "hub.board",
        },
        fail: {
          text: `You get as far as the moonlight. "Now say the other one," says Enoch gently. "The true one. Take your time. I've the kettle on."`,
          goto: "hub.biscuit_truth",
        },
      },
      {
        id: "ask", label: "Sit down first. Ask what he was like.", approach: "skill",
        check: { skill: "insight", dc: 10, tags: ["beast", "truth", "heal"] },
        success: {
          text: `He was a dreadful dog. He bit the priest. He bit the next priest. Enoch talks for an hour, and by the end he has started to say "was" by himself. Then he holds out his hand for the collar.`,
          goto: "hub.biscuit_truth",
        },
        fail: {
          text: `"What was he like?" you say, and hear it, and so does Enoch. Was. He sits down slowly. You put the collar on the table, because there's nothing else to do with it now.`,
          goto: "hub.biscuit_truth",
        },
      },
    ],
  },

  {
    id: "hub.biscuit_truth", region: "hub", title: "Listening for the Tin", backdrop: "town", mood: "sorrow",
    text: [
      `Enoch turns the collar round until he finds the chewed side. "He did that his first night. Cried till I let him up on the bed." His thumb goes back and forth over the tag.`,
      `"Did he know himself, at the end?" says Enoch. "When he was that other thing?"`,
      when(not(FORGOT), `You think of the wolf in the barley with its head on one side, as if it were trying to remember a word.`),
      when(FORGOT, `You feel about for that morning and it isn't there. You gave it away. But Tamsin has told you how he stood: with his head on one side, as if he were trying to remember a word.`),
    ],
    choices: [
      {
        id: "head", label: `"I don't know. He held his head on one side."`, approach: "honest",
        text: `Enoch puts a hand over his mouth. "That's him," he says, in the end. "That's him listening for the biscuit tin." He pays you from a jar marked DOG. You try to refuse, and he says a notice is a notice.`,
        do: [{ candor: 1 }, { flag: "enoch_friend" }, ...finish("biscuit", "You told Enoch the truth. He knew the dog by the way it held its head.", 20, 15)], goto: "hub.board",
      },
      {
        id: "yes", label: `"Yes. He was looking for you."`, approach: "pull",
        text: `You don't know that. You may never have known anything less. "Good," says Enoch. "Good boy." He pays you from a jar marked DOG, and you're nearly at the gate before you wonder which of you he meant.`,
        do: [{ strings: 1 }, ...finish("biscuit", "You told Enoch that Biscuit was looking for him. You don't know that.", 15, 15)], goto: "hub.board",
      },
      {
        id: "bury", label: "Offer to help him bury it, under the apple tree",
        text: `You dig. Enoch supervises. He puts the blanket in, takes it out again, and then puts it in. When it's done he pays you from a jar marked DOG and asks if you'd care to come in and sit where it's too quiet.`,
        do: [{ threat: 1 }, { flag: "enoch_friend" }, ...finish("biscuit", "You and Enoch buried the collar under his apple tree, blanket and all.", 20, 15)], goto: "hub.board",
      },
    ],
  },

  {
    id: "hub.biscuit_after", region: "hub", title: "About the She-Wolf", backdrop: "town", mood: "calm",
    text: [
      `"You said he looked happy," says Enoch. He's on the bench by the pump with his coat done up to the chin. "Thing is, he was never happy. Not one day. He was a miserable, biting animal, and he loved me, and that was the whole of him. So I knew. About a second after you'd said it."`,
      `The coat moves. "I put his bowl out anyway, for the pair of them. And something's been eating it." He undoes a button. It is small and extremely ugly, and it bites you.`,
    ],
    choices: [
      {
        id: "sorry", label: `"I'm sorry I lied to you."`, approach: "honest",
        text: `"I'm not," says Enoch. He considers it further. "Don't do it again, though."`,
        do: [{ flag: "biscuit_closed" }, { candor: 1 }, { strings: -1 }, { xp: 15 }, { note: "Enoch knew you lied about Biscuit. He put the bowl out anyway, and something came." }], goto: "hub.square",
      },
      {
        id: "name", label: `"What have you called it?"`,
        text: `"Happy," says Enoch, and for a while neither of you can speak. He's laughing. You're not sure what you're doing.`,
        do: [{ flag: "biscuit_closed" }, { xp: 15 }, { note: "Enoch knew you lied about Biscuit. The new dog is called Happy. It bites." }], goto: "hub.square",
      },
    ],
  },

  // 2. The ghost has the right house. He is sixty years late.
  {
    id: "hub.job_lodger", region: "hub", title: "The Wrong House", backdrop: "tavern", mood: "eerie",
    text: [
      `"He comes through that wall at six," says Mrs Bly, laying two places. "Takes his hat off and says, 'I'm home, Nell.' My name's Agnes." She straightens a fork. "That's eleven weeks now. I haven't liked to say."`,
      `At six a young grey soldier walks out of the plaster with his hat in his hand, and sees you. "Oh," he says. "Have we got company?"`,
    ],
    choices: [
      {
        id: "honest", label: `"This is number 14. Which did you want?"`, approach: "honest",
        text: `He looks at the number on the door. Then, with mounting horror, he looks at eleven weeks of suppers. "Forty-one," he says. "Oh, madam. Oh, I am sorry." He insists on going at once. You go with him.`,
        do: [{ candor: 1 }], goto: "hub.lodger_walk",
      },
      {
        id: "pull", label: `"Nell's running late. She said to start."`, approach: "pull",
        check: { skill: "deception", dc: 12, tags: ["charm", "illusion", "mind"] },
        success: {
          text: `His whole outline loosens. "She'll be at her sister's," he says, and sits. Mrs Bly looks at you across the potatoes with an expression that you'll have to deal with later.`,
          do: only("lodger_lied", LODGER), goto: "hub.lodger_home",
        },
        fail: {
          text: `"She never says that," says the soldier. "She waits." He's looking at the wallpaper now, and at the curtains. "This isn't forty-one," he says, and he's out of the door before you can stand up.`,
          goto: "hub.lodger_walk",
        },
      },
      {
        id: "deeds", label: "Ask Mrs Bly for the deeds to the house", approach: "skill",
        check: { skill: "history", dc: 12, tags: ["lore", "craft"] },
        success: {
          text: `Page two: ALL NUMBERED ANEW AFTER THE FLOOD. Fourteen used to be forty-one. He's had the right house the whole time. He's only sixty years late for it. You turn the page round, so that he can read it himself.`,
          do: only("lodger_told", LODGER), goto: "hub.lodger_home",
        },
        fail: {
          text: `The deeds are mostly damp. While you peel them the soldier has been reading the number on the door. "Fourteen," he says faintly. "I've been eating this lady's potatoes." He goes, mortified, and you go after him.`,
          goto: "hub.lodger_walk",
        },
      },
      {
        id: "force", label: "Order him out. It's what you're paid for.", approach: "force",
        check: { skill: "intimidation", dc: 13, tags: ["holy", "fear", "force"] },
        success: {
          text: `He apologises to both of you and goes out into the rain, holding his hat over his head from habit. Mrs Bly pays you. She thanks you. Then she stands there with the second plate, looking for somewhere to put it.`,
          do: [{ flag: "lodger_gone" }, ...finish("lodger", "You sent the ghost away. Mrs Bly has a quiet house again.", 10, 25)], goto: "hub.board",
        },
        fail: {
          text: `It's the wrong thing to say to a soldier in what he takes for his own kitchen. He puts himself between you and Mrs Bly. All the grey in him goes dark.`,
          goto: "hub.lodger_fight",
        },
      },
    ],
  },

  {
    id: "hub.lodger_fight", region: "hub", title: "In His Own Kitchen", backdrop: "tavern", mood: "battle",
    enter: only("lodger_fought", LODGER),
    text: [
      `He's what's left when a promise outlives the man who made it, and he has been told to break it by a stranger. The plates lift off the dresser. Mrs Bly gets under the table with the good jug.`,
      `"I said I'd come home," says the soldier. There are a great many of him in the voice.`,
    ],
    combat: { enemies: ["oath_shade"], win: "hub.lodger_home", flee: "hub.board", intro: "The lamp goes blue. It's six o'clock, and it stays six o'clock." },
  },

  {
    id: "hub.lodger_walk", region: "hub", title: "Forty-One", backdrop: "town", mood: "sorrow",
    text: [
      `You walk him down Candle Row, counting. There isn't a forty-one. The row stops at thirty, and after that it's beans.`,
      `There's a stone set in the last wall: FLOOD YEAR. ALL NUMBERED ANEW. You do the sum, and wish you were slower at sums. Mrs Bly's kitchen was forty-one. He had the right house. He's sixty years late.`,
      `"Is it much further?" says the soldier.`,
    ],
    choices: [
      {
        id: "honest", label: `"You had the right house. You're just late."`, approach: "honest",
        check: { skill: "persuasion", dc: 11, tags: ["truth", "holy"] },
        success: {
          text: `He works it out from your face. "How late?" he says, and you tell him. He puts his hat on, and takes it off again. "She'd have kept it warm as long as she could," he says. You walk him back.`,
          do: only("lodger_told", LODGER), goto: "hub.lodger_home",
        },
        fail: {
          text: `He walks straight through you to get away from it. It's like swallowing January. You find him on Mrs Bly's step, facing the door, unable to knock. So you knock.`,
          do: [{ damage: "1d4", type: "cold" }, ...only("lodger_told", LODGER)], goto: "hub.lodger_home",
        },
      },
      {
        id: "pull", label: `"She moved. She left word you should wait."`, approach: "pull",
        check: { skill: "deception", dc: 12, tags: ["charm", "illusion"] },
        success: {
          text: `"She would," he says, and all the hurry goes out of him. "Did she say how long?" "Until you've eaten," you say. God help you. He offers you his arm.`,
          do: only("lodger_lied", LODGER), goto: "hub.lodger_home",
        },
        fail: {
          text: `"Did she," says the soldier. He's young, but he has been lied to by officers. He looks at the stone for a long time. "Let's go back," he says. "That lady will have gone to trouble."`,
          do: only("lodger_told", LODGER), goto: "hub.lodger_home",
        },
      },
      {
        id: "holy", label: "Say the words for a promise that's been kept", approach: "skill",
        check: { skill: "religion", dc: 12, tags: ["holy", "music", "shadow"] },
        success: {
          text: `You say them in the old way, to the beans. He listens with his head bowed. "I did, didn't I," he says. "I did come home." Then he puts on his hat, the way a man does when he's going. Mrs Bly pays you, and asks what his name was. You'd got that much, at least. Arthur.`,
          do: [{ flag: "lodger_freed" }, ...finish("lodger", "Arthur kept his promise, sixty years late, and you told him so. He put his hat on and went.", 25, 25)], goto: "hub.board",
        },
        fail: {
          text: `You've got the words right and you still sound like someone reading a label. "That's kind," he says. "Is it for me?" You walk back in silence, and he counts the doors.`,
          do: only("lodger_told", LODGER), goto: "hub.lodger_home",
        },
      },
      {
        id: "walk", label: "Walk him back slowly. Let him count.",
        text: `At fourteen he stops. Low on the doorframe somebody once cut a row of notches, and he puts his finger on the lowest one. You don't say anything. After a while he wipes his feet.`,
        do: only("lodger_told", LODGER), goto: "hub.lodger_home",
      },
    ],
  },

  {
    id: "hub.lodger_home", region: "hub", title: "Supper at Six", backdrop: "tavern", mood: "wonder",
    text: [
      when(flag("lodger_fought"), `The fight has gone out of him, and so has most of the grey. He's picking up plates. He keeps saying sorry to them individually.`),
      when(flag("lodger_told"), `Mrs Bly has kept the food warm. She hears the whole thing out with her hands in her apron.`),
      when(flag("lodger_lied"), `He eats. At any rate he looks at the potatoes with great happiness. Behind his back Mrs Bly mouths at you: you told him WHAT?`),
      `"Well," she says to him at last. "I'm not her." "No, madam." "I'm a widow, I snore, and I can't abide a hat at table."`,
      `He takes his hat off. "Six o'clock, then," says Mrs Bly, and puts out the second fork.`,
    ],
    choices: [
      {
        id: "stay", label: "Stay for potatoes",
        text: `They're very good potatoes. Nobody says much. At some point you look up and all three of you are listening to the clock, and nobody minds it.`,
        do: [{ heal: "2d6" }, ...finish("lodger", "The ghost at number 14 had the right house and the wrong century. He's expected at six.", 20, 25)], goto: "hub.board",
      },
      {
        id: "go", label: "Let yourself out quietly",
        text: `Your money is on the step, wrapped in a napkin with a potato. Through the window she's showing him where the salt lives now.`,
        do: finish("lodger", "The ghost at number 14 had the right house and the wrong century. He's expected at six.", 20, 28), goto: "hub.board",
      },
      {
        id: "confess", label: "Tell him the truth before you go", if: flag("lodger_lied"), approach: "honest",
        text: `He hears it with his fork in the air. "I did wonder," he says. "The potatoes are better." He looks at Mrs Bly, and then at the chair, and stays in it.`,
        do: [{ candor: 1 }, { strings: -1 }, ...finish("lodger", "You lied to the ghost at number 14, and then you didn't. He's expected at six.", 25, 25)], goto: "hub.board",
      },
    ],
  },

  // 3. None of the lullabies work. It was the stairs.
  {
    id: "hub.job_baby", region: "hub", title: "Any Skill Considered", backdrop: "town", mood: "calm",
    text: [
      `Nat Ware opens the door with a baby on his shoulder and a spoon behind one ear. "Nineteen nights," he says, in the voice of a man under questioning.`,
      when(not({ shard: ["cinder", "resolved"] }), `"Marta's on the night line at Emberfall, and they've shut the gates with her inside. She sings to her. I can't get it right."`),
      when(all({ shard: ["cinder", "resolved"] }, unset("foundry_burned")), `"Marta's back from Emberfall. She's flat out asleep upstairs, and she's earned it. The baby doesn't see it that way."`),
      when(all({ shard: ["cinder", "resolved"] }, flag("foundry_burned")), `"Marta got out of Emberfall. She doesn't sing just now. I've been trying to do it for her."`),
      `The baby looks at you, draws a breath, and states her case.`,
    ],
    choices: [
      {
        id: "sing", label: "Sing. You know every lullaby there is.", approach: "skill",
        check: { skill: "performance", dc: 12, tags: ["music", "charm"] },
        success: {
          text: `You sing for two hours, beautifully, in forty languages. She hates it. Then in a gap between songs you mutter that you've no idea what you're doing, and she stops, and leans in to hear more.`,
          do: [{ flag: "baby_sung" }], goto: "hub.baby_night",
        },
        fail: {
          text: `You start with the ones about sleep. It emerges that she has heard of sleep. By the thirtieth song she has your collar in both fists and is shouting directly into your chest, and then she stops.`,
          goto: "hub.baby_night",
        },
      },
      {
        id: "father", label: "Work on the father first. Talk him to sleep.", approach: "pull",
        check: { skill: "persuasion", dc: 12, tags: ["charm", "mind", "illusion"] },
        success: {
          text: `You ask about his day in a low, dull voice, and keep asking. It's a trick, and he'd thank you for it. He's gone before the end of Tuesday. You catch the baby as he tips.`,
          do: [{ flag: "nat_slept" }], goto: "hub.baby_night",
        },
        fail: {
          text: `"Are you doing a voice?" says Nat. "She does that." He means the baby. He hands her to you to see how you like it.`,
          goto: "hub.baby_night",
        },
      },
      {
        id: "hold", label: "Just hold her",
        text: `She's furious and very warm and weighs about as much as a cat. She puts her head down on your chest to get a better run at it. Then she goes quiet.`,
        goto: "hub.baby_night",
      },
    ],
  },

  {
    id: "hub.baby_night", region: "hub", title: "It Was the Stairs", backdrop: "town", mood: "wonder",
    text: [
      `She has her ear on the brand. It beats a little behind your heart, and between them they make a small uneven rhythm, like someone with a limp climbing a flight of steps.`,
      when(unset("nat_slept"), `"That's Marta," whispers Nat. "That's her bad hip, coming up to bed. All this time I've been doing the song. It was the stairs."`),
      when(flag("nat_slept"), `Nat opens one eye. "Marta?" he says. He listens. "That's her bad hip, on the stairs. I've been doing the song. It was the stairs." He's asleep again.`),
      `It's two in the morning. If you move, she'll wake.`,
    ],
    choices: [
      {
        id: "stay", label: "Don't move. Stay till it's light.",
        text: `By dawn your arm has gone dead, and you've found out what the brand is for. One thing that it can be for, at any rate. Nobody planned it.`,
        do: [{ threat: 1 }, { flag: "brand_lullaby" }, ...finish("baby", "The baby wanted her mother's limp on the stairs. The brand keeps the same time. You held still until morning.", 20, 15)], goto: "hub.board",
      },
      {
        id: "teach", label: "Teach Nat to walk the rhythm", approach: "skill",
        check: { skill: "performance", dc: 11, tags: ["music", "craft", "speed"] },
        success: {
          text: `Long, short, drag. Long, short, drag. On the ninth lap of the kitchen table he gets it, and she goes over in his arms like a dropped coat. He keeps on limping. He's afraid to stop. He's grinning all over his face.`,
          do: [{ flag: "taught_nat" }, ...finish("baby", "You taught Nat Ware to limp like his wife. The baby sleeps.", 25, 20)], goto: "hub.board",
        },
        fail: {
          text: `He's got no more rhythm than a landslide. The baby watches him go round with real interest, though, and by five she's worn out from laughing. It isn't what you meant to happen, and it works.`,
          do: finish("baby", "Nat Ware can't keep time. The baby laughed until she slept.", 20, 15), goto: "hub.board",
        },
      },
      {
        id: "vaelor", label: "Ask the voice in the stone to keep it steady",
        text: `"Like this?" says Vaelor, very low. The brand slows for her. He keeps it up until morning, and he never once misses. Neither of you mentions it afterwards.`,
        do: [{ flag: "vaelor_baby" }, ...finish("baby", "Vaelor kept time for a stranger's baby until dawn. He was good at it.", 20, 15)], goto: "hub.board",
      },
    ],
  },

  // 4. Both sides have hired you.
  {
    id: "hub.job_duel", region: "hub", title: "Two Clients", backdrop: "market", mood: "calm",
    text: [
      `Perrin is nineteen, floury to the elbows, and has named her sword. "Gran won't let me go to the Wardens because I can't fight," she says. "So at noon you attack the shop, I beat you, and she's sorry. Thirty gold. Fall near the flour, it's softer."`,
      `On your way out the grandmother gets you by the sleeve. "Thirty gold," says old Berit. "Beat her. Nicely. I buried her mother in that uniform."`,
    ],
    choices: [
      {
        id: "both", label: "Agree with both of them. Decide at noon.", approach: "pull",
        text: `You tell each of them that you understand completely. It's the truth. It's the worst thing about you, some days.`,
        do: [{ strings: 1 }, { flag: "duel_both" }], goto: "hub.duel_ring",
      },
      {
        id: "hands", label: "Look at Berit's hands", approach: "mind",
        check: { skill: "insight", dc: 11, tags: ["mind", "truth", "strength"] },
        success: {
          text: `The callus along the first finger isn't from a rolling pin. She sees you looking, and shuts the hand. "Thirty-one years," she says. "I was very good. That's how I know what it costs."`,
          do: [{ flag: "duel_berit" }], goto: "hub.duel_ring",
        },
        fail: {
          text: `They're strong, scarred and covered in dough. You say something about bread. "Noon," says Berit, not listening.`,
          goto: "hub.duel_ring",
        },
      },
      {
        id: "honest", label: `"I'll be there. I won't promise how it ends."`, approach: "honest",
        text: `You say it twice, once in the shop and once on the step. Neither of them likes it. Neither of them asks who else you've said it to, either, and that's interesting.`,
        do: [{ candor: 1 }], goto: "hub.duel_ring",
      },
    ],
  },

  {
    id: "hub.duel_ring", region: "hub", title: "Noon, Near the Flour", backdrop: "market", mood: "tense",
    text: [
      `Half the street has turned up to be surprised. Perrin salutes with the wrong hand, corrects it, and comes for you.`,
      `She isn't bad. She's quick, she's brave, and she leaves her left side open like a door she's forgotten about. Up in the window Berit has one palm flat against the glass.`,
      when(flag("duel_berit"), `You see Berit's other hand. It's moving. It's doing the parry Perrin should be doing.`),
    ],
    choices: [
      {
        id: "lose", label: "Lose. Make it unforgettable.",
        approach: "skill", check: { skill: "performance", dc: 12, tags: ["illusion", "charm", "music"], adv: { cls: "bard" } },
        success: {
          text: `You take a full minute to die. You reel. You forgive people. You ask to see the sea. A man in the third row has to be led away. Perrin stands over you with her sword up and her face shining.`,
          do: only("duel_lost", DUEL), goto: "hub.duel_after",
        },
        fail: {
          text: `You mean to stagger back artistically, and you tread on a bun. It's the best fall anyone there has ever seen, and it's completely real.`,
          do: [{ damage: "1d4", type: "blunt" }, ...only("duel_lost", DUEL)], goto: "hub.duel_after",
        },
      },
      {
        id: "win", label: "Win. Gently, through the open door.", approach: "force",
        check: { skill: "athletics", dc: 11, tags: ["strength", "force", "speed"] },
        success: {
          text: `In on the left, one hand on her wrist, and the sword is yours. It takes about as long as saying it. The street goes quiet. You hadn't thought about the quiet.`,
          do: only("duel_won", DUEL), goto: "hub.duel_after",
        },
        fail: {
          text: `She nearly has you, twice, and it takes everything you've got to put her on her back in the flour. You're the only one there who knows how close it was. You see her not knowing it.`,
          do: only("duel_won", DUEL), goto: "hub.duel_after",
        },
      },
      {
        id: "teach", label: "Stop. Show her how to shut that door.",
        text: `"Again," you say, "and this time bring the elbow in." She stares at you. She brings the elbow in. The crowd isn't sure what it's watching now, but nobody leaves.`,
        do: only("duel_taught", DUEL), goto: "hub.duel_after",
      },
      {
        id: "tell", label: "Lower your sword and tell the whole street", approach: "honest",
        check: { skill: "persuasion", dc: 12, tags: ["truth"] },
        success: {
          text: `"I've been hired twice," you say, loudly enough for the window. "Thirty to lose and thirty to win. I think you two should talk." Up behind the glass the palm comes slowly down.`,
          do: only("duel_told", DUEL), goto: "hub.duel_after",
        },
        fail: {
          text: `You begin to explain. Perrin, mid-swing, doesn't stop in time. You finish the explanation from the ground, holding your ear, and it carries more weight than it would have standing up.`,
          do: [{ damage: "1d4", type: "slash" }, ...only("duel_told", DUEL)], goto: "hub.duel_after",
        },
      },
    ],
  },

  {
    id: "hub.duel_after", region: "hub", title: "The Left Side", backdrop: "market", mood: "wonder",
    text: [
      when(flag("duel_lost"), `"Get up," Berit tells you, from the shop door. "That was the worst dying I've ever seen, and I was at Harrow Field." Then, to Perrin: "You dropped your left." "You said I couldn't fight!" "I said I couldn't watch," says Berit.`),
      when(flag("duel_won"), `Perrin sits in the flour and doesn't cry, very hard. Berit comes out of the shop with a sword of her own, a plain one, much used. Nobody had known about it. "Up," she says. "If you're going, you're going with a left side."`),
      when(flag("duel_taught"), `By one o'clock it has stopped being a duel. By two Berit has come out, taken the sword off you and said, "Not like that, they'll have her arm off." You're sent to mind the shop. You sell eleven buns.`),
      when(flag("duel_told"), `They shout for some time. It turns out each of them has been having this argument for a year, alone, in a different room, and doing the other one's voice. Neither had got the voice right.`),
      `Later there are two purses on the counter, thirty gold in each, and nobody looking at them.`,
    ],
    choices: [
      {
        id: "none", label: "Leave both. Take a bun.",
        text: `It's a good bun. Perrin leaves for the Wardens on Thursday. Berit walks her as far as the crossroads, and corrects her stance the whole way.`,
        do: [{ heal: "2d4" }, { flag: "perrin_friend" }, ...finish("duel", "Perrin wanted to win and Berit wanted her to lose. She's going to the Wardens with a left side.", 25)], goto: "hub.board",
      },
      {
        id: "one", label: "Take one purse. You did do a job.",
        text: `Thirty gold, and flour in both ears for a week. Perrin leaves for the Wardens on Thursday. She salutes you with the right hand.`,
        do: finish("duel", "Perrin wanted to win and Berit wanted her to lose. She's going to the Wardens with a left side.", 15, 30), goto: "hub.board",
      },
      {
        id: "two", label: "Take both. Technically, you were hired twice.", if: flag("duel_both"), approach: "pull",
        text: `Nobody stops you. That night there's a bag of buns outside your door with a card. IN CASE YOU WERE SHORT, it says, in two different hands. They know. They've sent buns.`,
        do: [{ strings: 1 }, { flag: "duel_greedy" }, ...finish("duel", "You were paid twice for one fight. They sent buns.", 15, 40)], goto: "hub.board",
      },
    ],
  },

  // 5. The price on your head has been paid by someone who wants you left alone.
  {
    id: "hub.job_wanted", region: "hub", title: "A Good Likeness", backdrop: "tavern", mood: "tense", speaker: "hunter",
    text: [
      `It's a good drawing. They've given you kinder eyes than you'd have given yourself.`,
      `Captain Ruse Adder has the back room at the Lantern, with a lamp turned low, a bowl of soup, and a crossbow laid beside the bread like a second spoon. "About the notice?" says the captain, not looking up. "Do sit. Have you seen him?"`,
    ],
    choices: [
      {
        id: "honest", label: `Sit down. Open your coat. "Found him."`, approach: "honest",
        check: { skill: "persuasion", dc: 11, tags: ["truth", "charm"] },
        success: {
          text: `The spoon goes down very slowly. "You talk," says Captain Adder. "Nobody said you'd talk." The crossbow stays where it is.`,
          goto: "hub.wanted_truth",
        },
        fail: {
          text: `Adder's hand is on the crossbow before you've finished the second button. It's a reflex, and the captain looks sorry about it, and it goes off.`,
          goto: "hub.wanted_fight",
        },
      },
      {
        id: "sneak", label: "Read the letter under the bread", approach: "sneak",
        check: { skill: "sleight", dc: 12, tags: ["stealth", "illusion", "mind"] },
        success: {
          text: `You get it between one spoonful and the next. It has your name on it, and a line ruled through your name. "Ah," says Adder, watching you read. "I'd been wondering how to bring that up."`,
          goto: "hub.wanted_truth",
        },
        fail: {
          text: `Your sleeve goes in the soup. You both look at it. Then you both go for the crossbow.`,
          goto: "hub.wanted_fight",
        },
      },
      {
        id: "pull", label: "Sell the captain a false trail to the coast", approach: "pull",
        check: { skill: "deception", dc: 13, tags: ["charm", "illusion"] },
        success: {
          text: `Adder pays in full, up front, and thanks you. Then, at the door: "You favour that side. Just where a brand would be. Do wish your friend a safe journey." The captain goes back to the soup. You spend the money feeling waited for.`,
          do: [{ flag: "adder_knows" }, ...finish("wanted", "You sold Captain Adder a false trail. The captain bought it, and believed none of it.", 15, 40)], goto: "hub.board",
        },
        fail: {
          text: `"The coast," says Adder. "In that coat?" The captain sighs and pushes out the other chair with one boot. "Sit down. You're the worst liar I've met this year, and I've been to a wedding."`,
          goto: "hub.wanted_truth",
        },
      },
      {
        id: "force", label: "Kick the table over. Crossbow first.", approach: "force",
        text: `Soup goes everywhere. So does the bolt. "I hadn't finished that," says Captain Adder, drawing a sword.`,
        do: [{ cond: "blessed", turns: 3 }], goto: "hub.wanted_fight",
      },
    ],
  },

  {
    id: "hub.wanted_fight", region: "hub", title: "Soup", backdrop: "tavern", mood: "battle", speaker: "hunter",
    text: [
      `Captain Adder is quick, tidy, and has clearly done this in smaller rooms. There's a method to it: the brand first, then the person round it.`,
      `Downstairs somebody bangs on the ceiling with a broom. "Mind my lamp," calls Mira.`,
    ],
    combat: { enemies: ["brand_hunter"], win: "hub.wanted_truth", flee: "hub.inn", intro: `"Nothing personal," says the captain, and appears to mean it.` },
  },

  {
    id: "hub.wanted_truth", region: "hub", title: "Paid in Full", backdrop: "tavern", mood: "eerie", speaker: "hunter",
    text: [
      `When you're both sitting down, Adder slides the letter across. Your name is at the top with a line ruled through it. The hand is old and beautiful. PAID IN FULL. LET HIM WALK. HE WILL BE COLD. PLEASE SEE THAT HE EATS.`,
      `"Forty times the bounty," says the captain, "to have somebody left alone. I've brought in two like you. Neither of them talked, that I noticed." The soup has stopped steaming. "I've been thinking about how I'd have noticed."`,
    ],
    choices: [
      {
        id: "ask", label: "Ask the brand about it. Out loud.", approach: "honest",
        text: `"You were face down in a road," says Vaelor, eventually. "What would you have had me do?" Adder can hear it too, and has gone the colour of the bread. The captain leaves in the morning, and leaves you the bounty.`,
        do: [{ candor: 1 }, { flag: "vaelor_paid" }, ...finish("wanted", "Vaelor bought the bounty on you, so that you'd be left alone. He asked them to see that you ate.", 20, 30)], goto: "hub.board",
      },
      {
        id: "names", label: `"What were their names? The other two."`,
        text: `Adder does know them. Ilse Marsden. Tobit Crane. The captain has never said them aloud to anybody, and says them twice, to be sure you've got them. You have. You're good at keeping things. The bounty is on the table when you look round.`,
        do: [{ flag: "knows_two" }, { approval: ["hunter", 10] }, { note: "Ilse Marsden and Tobit Crane had brands. Captain Adder brought them in. You said you'd remember." }, ...finish("wanted", "Vaelor bought the bounty on you. The two before you had names, and now you know them.", 20, 30)], goto: "hub.board",
      },
      {
        id: "quit", label: `"Find another line of work, Captain."`, approach: "force",
        check: { skill: "intimidation", dc: 11, tags: ["fear", "truth", "force"] },
        success: {
          text: `Adder looks at the crossbow for a while, and unstrings it. "Do you know what I was before?" says the captain. "I was a piano tuner." You're left with the bounty and a very good crossbow string.`,
          do: [{ flag: "adder_quit" }, ...finish("wanted", "Vaelor bought the bounty on you. Captain Adder has gone back to tuning pianos.", 25, 30)], goto: "hub.board",
        },
        fail: {
          text: `"And do what?" says Adder. It's a real question. You haven't got an answer, and you say so. The captain nods, pays you the bounty and goes. You'd have liked to be more help.`,
          do: finish("wanted", "Vaelor bought the bounty on you, so that you'd be left alone. Captain Adder is considering things.", 15, 30), goto: "hub.board",
        },
      },
    ],
  },

  // 6. The Guild hired the ogre in the first place.
  {
    id: "hub.job_toll", region: "hub", title: "Nessel Bridge", backdrop: "road", mood: "calm",
    text: [
      `The ogre has a stool, a cash box, and a sign that he's plainly proud of: TOLL 2 COPPER. SORRY. He stands up to greet you. It takes a while.`,
      `"Is it about the notice?" he says. "They spelled Grum wrong. It's only the four letters." Behind him the bridge has been freshly pointed and every stone is level. Somebody loves this bridge.`,
    ],
    choices: [
      {
        id: "honest", label: `"The Guild sent me. What's your side of it?"`, approach: "honest",
        text: `He looks round to see who you mean. "My side," says Grum, trying it out. Nobody has asked him before. He fetches the box.`,
        do: [{ candor: 1 }], goto: "hub.toll_books",
      },
      {
        id: "sneak", label: "Come back at dusk for the cash box", approach: "sneak",
        check: { skill: "stealth", dc: 12, tags: ["stealth", "speed", "illusion"] },
        success: {
          text: `You have it open under the arch before he's finished his soup. Eleven coppers, and a great deal of paper. You read the paper. Then you carry the box back up and sit down next to him with it.`,
          do: [{ flag: "toll_snuck" }], goto: "hub.toll_books",
        },
        fail: {
          text: `A hand like a barn door closes round the box, and incidentally round you. He isn't angry. He's nine feet tall and disappointed. "You could have asked," says Grum, and opens it for you.`,
          goto: "hub.toll_books",
        },
      },
      {
        id: "force", label: "Put him in the river. That's the job.", approach: "force",
        text: `"Oh," says Grum. He moves the sign to where it won't get broken. "All right, then."`,
        goto: "hub.toll_fight",
      },
      { id: "leave", label: "Pay the two coppers and think about it", text: `He gives you a receipt. It's a beautiful receipt.`, goto: "hub.board" },
    ],
  },

  {
    id: "hub.toll_fight", region: "hub", title: "Exact Change", backdrop: "road", mood: "battle",
    text: [
      `He fights like somebody moving furniture: slowly, thoughtfully, and with a care for the corners. He won't step back on to the new mortar. It's still wet, and he keeps looking to make sure that you don't either.`,
      `It gives you an opening. You wish it were a different sort of opening.`,
    ],
    combat: { enemies: ["toll_ogre"], win: "hub.toll_books", flee: "hub.board", intro: `"Mind the parapet," says Grum.` },
  },

  {
    id: "hub.toll_books", region: "hub", title: "Nine Years of Receipts", backdrop: "road", mood: "wonder",
    text: [
      when({ visited: "hub.toll_fight" }, `Grum sits in the shallows holding his head, and passes you up the box so that it won't get wet.`),
      `It's full of receipts, in enormous careful writing. Lime. Sand. One hat. The Guild hired his uncle to mend the bridge, and then Grum. Then it stopped paying, and then it forgot, and then somebody noticed the toll.`,
      `"I didn't like to leave it," says Grum. You ask when it'll be finished. He looks at you, and at the river going by underneath. "It's a bridge," he says.`,
    ],
    choices: [
      {
        id: "honest", label: "Put the box on the Guild's table. Wait.", approach: "honest",
        check: { skill: "persuasion", dc: 12, tags: ["truth", "lore", "craft"] },
        success: {
          text: `You read the receipts out, one at a time, with dates. At "one hat" a miller starts to cry. They pay Grum for all nine years and they pay you, chiefly to stop. There's a new sign on the bridge now. It says WELCOME. SORRY.`,
          do: [{ flag: "grum_paid" }, { approval: ["garrick", 3] }, ...finish("toll", "The Guild had hired the ogre and forgotten. It's been reminded, with receipts.", 25, 35)], goto: "hub.board",
        },
        fail: {
          text: `They form a committee. It's a small win, but you've met committees now. They pay Grum for the hat. You split your own fee with him on the parapet, and he gives you a receipt for it.`,
          do: [{ flag: "grum_friend" }, ...finish("toll", "The Guild had hired the ogre and forgotten. A committee is looking into it.", 20, 18)], goto: "hub.board",
        },
      },
      {
        id: "pull", label: "Tell the Guild the ogre has a lawyer", approach: "pull",
        check: { skill: "deception", dc: 12, tags: ["charm", "fear", "illusion"] },
        success: {
          text: `They go white. They pay everything by Friday. "What's a lawyer?" says Grum. You give it some thought. "It's when somebody else is frightening for you," you say. He'd like to send this person a card.`,
          do: [{ flag: "grum_paid" }, ...finish("toll", "The Guild believes the ogre has a lawyer. It has paid nine years of wages.", 20, 40)], goto: "hub.board",
        },
        fail: {
          text: `The Guild has a lawyer too. He's delighted; he'd been lonely. He reads the receipts properly, winces, and quietly tells the Guild to pay before anyone sees them. You get less than you'd hoped, and an invitation to lunch.`,
          do: [{ flag: "grum_paid" }, ...finish("toll", "The Guild's own lawyer read the receipts and winced. Grum is being paid.", 15, 20)], goto: "hub.board",
        },
      },
      {
        id: "stool", label: "Help him move the stool six feet left", approach: "sneak",
        text: `There's now no ogre on Nessel Bridge. There's an ogre next to Nessel Bridge. You report this to the Guild in exactly those words, and collect.`,
        do: [{ flag: "grum_friend" }, ...finish("toll", "There is no ogre on Nessel Bridge. He's next to it.", 20, 30)], goto: "hub.board",
      },
      {
        id: "mortar", label: "Mix him a mortar that sets under water", if: { tag: "craft" }, once: true, approach: "skill",
        text: `He puts his thumb in it. He looks at his thumb for a long time. "Does everyone know about this?" says Grum. "Nobody told me." You're there until the light goes.`,
        do: [{ flag: "grum_mortar" }, { xp: 10 }],
      },
    ],
  },

  // 7. The crows are paying their respects.
  {
    id: "hub.job_crows", region: "hub", title: "Respects", backdrop: "chapel", mood: "eerie", speaker: "garrick",
    text: [
      `They work in shifts. One crow falls over in front of the sexton, dying horribly. Another takes a brass button off Captain Merrow's stone, checks it for shine, and leaves over the wall.`,
      `Reeve Holt is at the gate with his hat on. "It's disrespectful," he says. He sounds like a man who'd be happier if you scared them off from here, and didn't go and look where they were going.`,
    ],
    choices: [
      {
        id: "trade", label: "Offer a crow something shinier. Follow it.", approach: "skill",
        check: { skill: "animal", dc: 11, tags: ["beast", "nature", "charm"], adv: any({ species: "ravenfolk" }, { cls: ["beastbound", "ranger", "druid"] }) },
        success: {
          text: `You hold up a loose button from the coat. The dying crow stops dying. It takes the button, gives you a look you can only call professional, and flies off low and slow, so that you can keep up.`,
          goto: "hub.crows_grave",
        },
        fail: {
          text: `The crow takes the button and then goes back for the thread. Then it calls its friends, who would also like a button.`,
          goto: "hub.crows_fight",
        },
      },
      {
        id: "sneak", label: "Go over the wall after the next one", approach: "sneak",
        check: { skill: "stealth", dc: 11, tags: ["stealth", "speed", "shadow"] },
        success: { text: `You drop into deep nettles without a sound. You make one afterwards. The crow, politely, doesn't turn round.`, goto: "hub.crows_grave" },
        fail: { text: `You bring down about a yard of wall. Forty crows turn round. They look like a jury that has just heard about you.`, goto: "hub.crows_fight" },
      },
      {
        id: "honest", label: `"Reeve, what's on the other side of the wall?"`, approach: "honest",
        text: `"Nettles," says Holt. He's the only man in Ashveil who lies worse than you. You wait. He takes his hat off, looks into it, and leads the way.`,
        do: [{ candor: 1 }, { flag: "holt_told" }], goto: "hub.crows_grave",
      },
      {
        id: "force", label: "Make a great deal of noise at them", approach: "force",
        text: `You run at them shouting. It's a sound plan with one flaw in it, and the flaw is that there are forty of them.`,
        goto: "hub.crows_fight",
      },
    ],
  },

  {
    id: "hub.crows_fight", region: "hub", title: "A Parliament", backdrop: "chapel", mood: "battle",
    text: [
      `The air fills up with elbows. They aren't after your eyes. They're after your buttons, your buckle, and anything on you that might look nice on somebody else.`,
      `Several of them won't leave the wall. They've put themselves along the top of it, wing to wing, between you and the nettles.`,
    ],
    combat: { enemies: ["crow_swarm"], win: "hub.crows_grave", flee: "hub.square", intro: "Forty birds and one opinion." },
  },

  {
    id: "hub.crows_grave", region: "hub", title: "The Best Kept Grave in Ashveil", backdrop: "forest", mood: "sorrow", speaker: "garrick",
    text: [
      `Behind the wall there's a grave with no name on it. Buttons, rings and a spoon have been laid all round the edge in order of size. The crows make room for you.`,
      `Holt comes up and stands next to you. "Eleven years back," he says. "A man with a brand. We gave him soup, and he fed half of it to them." A crow adjusts the spoon. "Then the hunters came by, and asked me which barn. And I told them which barn."`,
    ],
    choices: [
      {
        id: "gone", label: `"That's why you want me gone."`, approach: "honest",
        text: `"They'll come back and ask me again," says Holt. "I'd sooner not find out what I say." He puts a button down, at the small end. The crows let him. He pays you, and neither of you calls it a fee.`,
        do: [{ candor: 1 }, { flag: "knows_holt" }, { approval: ["garrick", 12] }, ...finish("crows", "The crows were decorating a branded man's grave. Holt gave him up to the hunters, eleven years ago.", 25, 20)], goto: "hub.square",
      },
      {
        id: "name", label: `"What was his name?"`,
        text: `"He never said." Holt turns his hat round by the brim. "And I never asked. I've thought about that more than I have about the barn." The next morning there's a new stone. HE FED THE CROWS, it says.`,
        do: [{ flag: "knows_holt" }, { flag: "crow_stone" }, { approval: ["garrick", 10] }, ...finish("crows", "The crows were decorating a branded man's grave. It has a stone now. HE FED THE CROWS.", 25, 20)], goto: "hub.square",
      },
      {
        id: "gift", label: "Leave him something of yours",
        text: `You've very little that's yours. You leave the spoon you walked out of the inn with this morning, next to the other one. A crow walks over, drops something at your feet, and waits to see if you like it. It's a brass compass, eleven years green. You like it.`,
        do: [{ flag: "knows_holt" }, { item: "brass_compass" }, { approval: ["garrick", 6] }, ...finish("crows", "The crows were decorating a branded man's grave. You left a spoon. They gave you his compass.", 20)], goto: "hub.square",
      },
    ],
  },
];

// ---------------------------------------------------------------- the near roads

const roads = [
  {
    id: "hub.road", region: "hub", title: "The Near Roads", backdrop: "road", mood: "tense",
    text: [
      `Reeve Holt pays eight gold for a quiet road, in cash, and doesn't ask how quiet. You walk out past the last lantern, stop, and listen for which way the trouble is.`,
      `Howling, up by the burned wood. It's always up by the burned wood.`,
      when(unset("bandits_settled"), `Closer in there's a campfire, and a smell of very thin stew.`),
      when(all({ level: 3 }, flag("bandits_settled")), `On the ridge, two people in good coats are looking at a drawing, and then at you.`),
      when(unset("witch_done"), `Somebody is singing in the hedge. Inside it, you'd swear.`),
      when(all(flag("met_pip"), not({ companion: "pip" })), `And there are small black pawprints in your own tracks, one to each.`),
    ],
    choices: [
      { id: "wolves", label: "Go toward the howling", goto: "hub.road_wolves" },
      { id: "bandits", label: "Go toward the campfire", if: unset("bandits_settled"), goto: "hub.road_bandits" },
      { id: "hunters", label: "Go up and meet the good coats", if: all({ level: 3 }, flag("bandits_settled")), goto: "hub.road_hunters" },
      { id: "witch", label: "Go toward the singing", if: unset("witch_done"), goto: "hub.road_witch" },
      { id: "fox", label: "Turn round and look at the fox", if: all(flag("met_pip"), not({ companion: "pip" })), goto: "hub.pip" },
      { id: "back", label: "Back to the lanterns", goto: "hub.square" },
    ],
  },

  {
    id: "hub.road_wolves", region: "hub", title: "The Burned Wood", backdrop: "forest", mood: "battle",
    text: [
      `Two of them, grey on grey between the black trunks. They hunt warm things. They come toward you with their heads low, like dogs who know they've done something and can't think what.`,
      `You look for collars before you look at the teeth. You always do that now.`,
    ],
    combat: { enemies: ["ash_wolf", "ash_wolf"], win: "hub.road_clear", flee: "hub.road", intro: "Neither of them has one. It's easier. It isn't easy." },
  },

  {
    id: "hub.road_bandits", region: "hub", title: "Your Money Or", backdrop: "road", mood: "calm",
    text: [
      `Two men and a pot. One of them jumps up. "Your money or," he says, and looks at the other. "Your life," the other one says. "Or your life," he agrees. The mask is knitted. He keeps scratching under it.`,
      `Their hands are all burns, the neat straight kind you get from foundry bars. They've been out of wages since the trouble at Emberfall. The stew is mostly water. "We're new," the first one admits.`,
    ],
    choices: [
      {
        id: "burns", label: `"Sit down. Let me see those hands."`, approach: "honest",
        check: { skill: "medicine", dc: 11, tags: ["heal", "holy", "nature"] },
        success: {
          text: `You use their stew water and half your sleeve. By the third finger the big one's crying, from relief more than anything. They leave you the mask. It was his mum's idea, he says, and she'd want it to go to someone who feels the cold.`,
          do: [{ flag: "bandits_settled" }, { flag: "bandits_helped" }, { xp: 20 }], goto: "hub.road_clear",
        },
        fail: {
          text: `You aren't gentle enough, and there's some language. Still, nobody else has looked at them in three weeks. They pack up the pot. "We'd have let you off with half," says the first one, meaning it warmly.`,
          do: [{ flag: "bandits_settled" }, { xp: 10 }], goto: "hub.road_clear",
        },
      },
      {
        id: "archers", label: "Wave to the Reeve's archers in the trees", approach: "pull",
        check: { skill: "deception", dc: 12, tags: ["illusion", "fear", "charm"] },
        success: {
          text: `There are no archers. They run anyway, one holding the other's sleeve. They've left the pot. You eat the stew, since it's there, and with every spoonful you find out how little was in it.`,
          do: [{ flag: "bandits_settled" }, { flag: "bandits_scared" }, { xp: 10 }], goto: "hub.road_clear",
        },
        fail: {
          text: `They look at the trees. A pigeon looks back. "Right," says the first one sadly, and picks up his stick.`,
          goto: "hub.road_bandits_fight",
        },
      },
      {
        id: "pay", label: "Give them 10 gold and say nothing about it", if: { gold: 10 },
        text: `They look at it lying there. "Is this us robbing you?" says the second one. You say he can call it that if it helps. He thinks for a bit. "It doesn't," he says, and takes it, and goes home.`,
        do: [{ gold: -10 }, { flag: "bandits_settled" }, { flag: "bandits_helped" }, { xp: 20 }], goto: "hub.road_clear",
      },
      { id: "fight", label: "Draw first. A robbery's a robbery.", approach: "force", goto: "hub.road_bandits_fight" },
      { id: "away", label: "Wish them luck and back away slowly", goto: "hub.road" },
    ],
  },

  {
    id: "hub.road_bandits_fight", region: "hub", title: "Three Weeks' Experience", backdrop: "road", mood: "battle",
    enter: [{ flag: "bandits_settled" }, { flag: "bandits_fought" }],
    text: [
      `They fight back to back, because somebody must have told them to, and it means that neither of them can see you properly. The pot goes over. They both stop to look at it. So do you.`,
      `Then the big one sniffs, squares up, and comes at you with a thing that used to be part of a loom.`,
    ],
    combat: { enemies: ["road_bandit", "road_bandit"], win: "hub.road_clear", flee: "hub.road", intro: `"Sorry about this," says the mask.` },
  },

  {
    id: "hub.road_hunters", region: "hub", title: "Good Coats", backdrop: "road", mood: "battle",
    text: [
      `The one with the crossbow compares you with the drawing, the way you'd check a parcel against a docket. "He's taller in this," she says. "They always are," says her friend, unfolding a net.`,
      `The Reeve's four men are on the other nine roads. It's you, the ridge and the wind.`,
    ],
    combat: { enemies: ["brand_hunter", "road_bandit"], win: "hub.road_clear", flee: "hub.road", intro: `"Try not to damage the middle," she says. "That's the bit they pay for."` },
  },

  {
    id: "hub.road_witch", region: "hub", title: "In the Hedge", backdrop: "forest", mood: "eerie",
    text: [
      `There's a woman sitting in the hedge as if it's an armchair. "I collect things people know and don't use," she says. "You rattle."`,
      `She'd like a lullaby, and she'll pay for it in potions. The catch, since you're about to ask, is that you won't have it afterwards. "Nobody has sung that one for a hundred years," says the hedge witch. "It's only taking up room."`,
    ],
    choices: [
      {
        id: "sell", label: "Give her one. Somebody ought to be singing it.",
        text: `She hums it through once, to check it. What a lovely tune, you think. You've never heard it before.`,
        do: [{ flag: "witch_done" }, { flag: "sold_lullaby" }, { item: "healing_potion", qty: 3 }, { xp: 10 }, { note: "You sold a lullaby to a hedge witch. You don't know which one. It was lovely." }], goto: "hub.road",
      },
      {
        id: "teach", label: "Teach it to her instead. Then you both have it.", approach: "honest",
        check: { skill: "performance", dc: 12, tags: ["music", "truth"] },
        success: {
          text: `It takes until moonrise, and when she's got it she's furious. "That isn't how trade works," says the hedge witch. "Now there are two." She pays you anyway. You can hear her practising from half a mile off.`,
          do: [{ flag: "witch_done" }, { flag: "taught_witch" }, { item: "healing_potion", qty: 2 }, { xp: 20 }], goto: "hub.road",
        },
        fail: {
          text: `She has no ear at all. It's like teaching a gate. After an hour she gives you a potion to stop, and you give her the words written down, and you part as people who tried.`,
          do: [{ flag: "witch_done" }, { item: "healing_potion" }, { xp: 10 }], goto: "hub.road",
        },
      },
      {
        id: "pull", label: "Sell her the one that everybody knows", approach: "pull",
        check: { skill: "deception", dc: 13, tags: ["charm", "illusion", "music"] },
        success: {
          text: `She hums a line of it and stops. "My mother sang this," she says. She knows perfectly well what you've done. She looks at you for a while, and pays, and keeps it.`,
          do: [{ flag: "witch_done" }, { flag: "witch_kept" }, { item: "healing_potion", qty: 2 }, { xp: 10 }, { note: "You sold a hedge witch a lullaby she already had. She'd forgotten that she had it." }], goto: "hub.road",
        },
        fail: {
          text: `"Everybody's got that one," says the hedge witch. The hedge closes. It closes with you slightly in it.`,
          do: [{ flag: "witch_done" }, { damage: "1d6", type: "pierce" }], goto: "hub.road",
        },
      },
      {
        id: "hedge", label: "Admire the hedge. Professionally.", if: any({ cls: ["druid", "ranger", "witchblade"] }, { species: "thornling" }),
        text: `You talk hawthorn for twenty minutes. She's been having trouble with the south side, and you see why. No tune changes hands. She gives you two of something for the road, as one colleague to another.`,
        do: [{ flag: "witch_done" }, { item: "antidote" }, { item: "healing_potion" }, { xp: 15 }], goto: "hub.road",
      },
      { id: "on", label: "Keep all your songs. Walk on.", goto: "hub.road" },
    ],
  },

  {
    id: "hub.road_clear", region: "hub", title: "Quiet, For Now", backdrop: "crossroads", mood: "triumph",
    enter: [{ gold: 8 }, { threat: 2 }], // the clock pays for it, so the roads cannot be farmed for ever
    text: [
      `One of Holt's four men counts eight gold into your hand and chalks the road up on a board by the gate. QUIET, he writes. He looks at the sky for a moment, and adds: FOR NOW.`,
      when(any(AFTER, dread(0, 50)), `"Some of us had a sweepstake on you," he says. "I'm out, as of this morning. I'm glad about it."`),
      when(dread(50), `"Nobody comes out this far any more," he says. "Just you, sir, and the moon."`),
      `It took most of the day.`,
    ],
    choices: [
      { id: "again", label: "Walk another road", goto: "hub.road" },
      { id: "back", label: "Back to the square", goto: "hub.square" },
    ],
  },
];

export default [...opening, ...town, ...inn, ...fireside, ...people, ...jobs, ...roads];
