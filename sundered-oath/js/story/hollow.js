// The Quiet Library and the Hollow Shard. Forty scenes about being known.
// Ways in: earn a card, borrow a pass, talk the guard off its post, the returns chute, the hole the moths made, or a fight.
// Ways through: read the file, burn it unread, or put it down and ask the Archivist how it is.

const F = (flag) => ({ flag });
const not = (c) => ({ not: c });
const all = (...c) => ({ all: c });
const any = (...c) => ({ any: c });

const RESOLVED = { shard: ["hollow", "resolved"] };
const DESTROYED = { shard: ["hollow", "destroyed"] };
const CLAIMED = { shard: ["hollow", "claimed"] };
const BARGAINED = { shard: ["hollow", "bargained"] };
const CARD = { has: "library_card" };
const PASS = F("hollow_pass");
const WEDGED = F("hollow_door_wedged");
const GUARD_GONE = F("hollow_guard_gone");
const QUIETED = F("hollow_warden_done");
const DECIDED = any(F("read_file"), F("burned_file"), F("hollow_unread"));
const NO_WAY_IN = all(not(CARD), not(PASS), not(WEDGED), not(GUARD_GONE));

// Experience that is paid once, however often the road comes back this way.
const xpOnce = (flag, xp) => ({ if: not(F(flag)), do: [{ flag }, { xp }] });

export default [
  // ------------------------------------------------------------------ the door

  {
    id: "hollow.arrive", region: "hollow", title: "The Counted Stair", backdrop: "library", mood: "wonder",
    first: [
      { shard: ["hollow", "located"] },
      { quest: ["hollow", "active", "The Quiet Library", "It knows everything anyone has told it. It has your whole file, and a shard of the Oath."] }
    ],
    text: [
      { if: not(RESOLVED), text: [
        `The road gives up at the foot of a white stair, and the stair climbs to a building with no windows. A brass plate reads: THE QUIET LIBRARY. ONE HUNDRED STEPS. WE COUNTED.`,
        `You count too. One hundred and one. You go back down and count again, because you are like that, and it is still one hundred and one.`,
        `At the top the door stands open, beside a board of rules. Around the side, a chute marked RETURNS breathes out a smell of glue. Nobody calls to you. Somewhere inside, a pen starts writing.`
      ] },
      { if: DESTROYED, text: [
        `The stair is the same. The brass plate is blank, and so is every spine you can see through the open door. People come out one at a time with empty books under their arms. Some of them are laughing.`,
        `Somebody in grey sits on the top step with the sun full on their face. They lift a hand. You know the voice before you know anything else. "Have we met?" it says, delighted.`
      ] },
      { if: CLAIMED, text: [
        `The door is open and the lamps are lit, and patrons wander the aisles calling out names, the way you would call a cat. Every file is still in there. Nobody can find one.`,
        `The glass in your pack knows where each of them is. It mentions this often. A woman stops you on the stair, looks into your eyes a moment too long, and decides to take the other side.`
      ] },
      { if: BARGAINED, text: [
        `There is a queue on the stair. Some have come to write in their margins. Some are taking themselves home under one arm, wrapped against the rain.`,
        `The seventh rule is back on the board in new gold: A FILE BELONGS TO WHOEVER IT IS ABOUT. The Archivist is holding the door for people as they leave. You can see what that costs it. It holds the door.`
      ] },
      { if: all(RESOLVED, not(DESTROYED), F("hollow_corrected")), text: `Someone has amended the brass plate with a chisel. ONE HUNDRED AND ONE STEPS.` },
      { if: all(RESOLVED, F("hollow_represents")), text: `The Index Guard is sitting on the wall, back from its afternoon, pink about the brass. It would like to talk about the second instalment.` }
    ],
    choices: [
      { id: "rules", label: "Read the board of rules", if: not(RESOLVED), goto: "hollow.rules" },
      { id: "door", label: "Go in by the door", if: not(RESOLVED), goto: "hollow.foyer" },
      { id: "chute", label: "Post yourself down the returns chute", if: not(RESOLVED), approach: "sneak",
        check: { skill: "acrobatics", dc: 12, tags: ["speed", "stealth", "strength"] },
        success: { text: `You fold up small and go down like a letter. It is, you are sorry to say, great fun.`, goto: "hollow.sorting" },
        fail: { text: `You go down like a wardrobe. Every bend in the chute introduces itself.`, do: [{ damage: "1d4", type: "blunt" }], goto: "hollow.sorting" } },
      { id: "after", label: "Go in and see who stayed", if: RESOLVED, goto: "hollow.after" },
      { id: "road", label: "Take the road back to Ashveil", goto: "hub.square" }
    ]
  },

  {
    id: "hollow.rules", region: "hollow", title: "The Rules at the Door", backdrop: "library", mood: "calm",
    text: [
      `The board is oak, the lettering is gold, and the tone is personal. SEVEN RULES, it says.`,
      `1. Speak softly. Some of us are asleep. 2. Return what you borrow. Return what you steal sooner. 3. The Archivist answers questions with questions. If it ever answers plainly, sit down.`,
      `4. Do not tell the moths your name. 5. What you say here is kept. 6. Nobody is turned away for not knowing.`,
      { if: not(F("hollow_rule7")), text: `That is all of them. Below the sixth, a hand's width of wood has been scraped bare.` },
      { if: F("hollow_rule7"), text: `Under the sixth is the scraped place, where you now know what is missing. A file belongs to whoever it is about.` },
      { if: { companion: "isolde" }, text: `"Any list of rules with a hole in it," says Isolde, "you find out who was holding the scraper."` }
    ],
    choices: [
      { id: "feel", label: "Read the scraped place with your fingertips", if: not(F("hollow_rule7")), approach: "skill",
        check: { skill: "investigation", dc: 12, tags: ["lore", "craft", "light"] },
        success: { text: `You shut your eyes and let your fingers do it. The ghosts of the letters are still there. A FILE BELONGS TO WHOEVER IT IS ABOUT. The scraping is careful work. Whoever did it was sorry.`,
          do: [{ flag: "hollow_rule7" }, { xp: 15 }, { note: "The Library's hidden seventh rule: a file belongs to whoever it is about." }] },
        fail: { text: `You get a splinter and the word BELONGS. If the Library ever took a rule down, somebody in Corrections would have had to file the slip.` } },
      { id: "in", label: "Go in, softly", goto: "hollow.foyer" },
      { id: "back", label: "Step back down to the road", goto: "hollow.arrive" }
    ]
  },

  {
    id: "hollow.foyer", region: "hollow", title: "Hush Hall", backdrop: "library", mood: "eerie",
    text: [
      `Inside, the quiet has been furnished. Carpet swallows your boots. Lamps lean in to listen. A sign says SHELVES MAY SETTLE DURING YOUR VISIT, and while you read it a bookcase shuffles two steps left and pretends that it did not.`,
      `The Night Porter sits at the card desk. One arch opens on a reading room full of bent heads. Another leads to some narrow shelves that are muttering. At the far end is a door in chains.`,
      { if: CARD, text: `The card is warm in your pocket. The lamps dip to it, very slightly, like people who know your family.` },
      { if: all({ companion: "pip" }, not({ visited: "hollow.foyer" })), text: `Pip sneezes soot on the carpet. "I know this smell," says Pip. "That's what it smells like when you've been looked up."` }
    ],
    choices: [
      { id: "desk", label: "Ask the Night Porter about a card", goto: "hollow.desk" },
      { id: "reading", label: "Go through to the reading room", goto: "hollow.reading" },
      { id: "almost", label: "See what the shelves are muttering", goto: "hollow.almost" },
      { id: "chained", label: "Walk up to the chained door", goto: "hollow.bound_door" },
      { id: "out", label: "Go back out to the stair", goto: "hollow.arrive" }
    ]
  },

  {
    id: "hollow.desk", region: "hollow", title: "One Coat, One Weapon, One Secret", backdrop: "library", mood: "calm", speaker: "porter",
    text: [
      { if: all(not(CARD), not(F("hollow_deposit"))), text: [
        `The Night Porter puts down a crossword and lays three tickets on the desk. "Coat, weapons, and one secret," says the Porter. "You can keep the coat. You can keep the weapons, everybody does. It's really only the secret."`,
        `A ledger is turned to face you. "Something true that nobody has ever heard you say. It has to be new to us." The Porter offers the pen, not unkindly. "We've got the others."`
      ] },
      { if: all(not(CARD), F("hollow_deposit"), not(F("hollow_vouched"))), text: [
        `Your secret has been blotted, ticketed and put somewhere. "That's the hard part," says the Porter. "Now the silly part. I need a reference. Anybody in the building who'll say that you exist."`,
        `The Porter tips a head toward the reading room. "Patron, clerk, I'm not proud. You'd be surprised how many people get this far and can't think of one."`
      ] },
      { if: all(not(CARD), F("hollow_deposit"), F("hollow_vouched")), text: [
        `The Porter is already holding a slip of paper with ink still wet on it. "Somebody says you exist," the Porter reports, and seems pleased for you. "I'll just make out the card."`,
        `A drawer opens. A drawer closes. The Porter goes back and opens it again, with the look of someone who has found a second stair where there is usually one.`
      ] },
      { if: CARD, text: [
        `"You're all in order," says the Night Porter, and goes back to the crossword. Every square is filled in. The Porter is on the last clue anyway, checking it, letter by letter, against you.`,
        `"Seven letters," the Porter says, to nobody. "Not yet decided. It fits, but I don't like it."`
      ] },
      { if: all({ cls: "chronicler" }, not(CARD)), text: `The Porter has noticed the ink on your cuff, and moves the good blotter to your side of the desk.` }
    ],
    choices: [
      { id: "dep_fear", label: `"I am afraid I was made on purpose."`, if: all(not(CARD), not(F("hollow_deposit"))), approach: "honest",
        text: `"Most people go with the one about the spoon," says the Porter, very quietly, and writes it down.`,
        do: [{ flag: "hollow_deposit" }, { flag: "hollow_dep_fear" }, { candor: 1 }, { xp: 10 }, { note: "Told the Quiet Library a secret: afraid of having been made on purpose." }] },
      { id: "dep_liked", label: `"I liked having no past, for an hour."`, if: all(not(CARD), not(F("hollow_deposit"))), approach: "honest",
        text: `The pen stops. "An hour," says the Porter, with something like envy, and blots it twice.`,
        do: [{ flag: "hollow_deposit" }, { flag: "hollow_dep_liked" }, { candor: 1 }, { xp: 10 }, { note: "Told the Quiet Library a secret: liked having no past, for about an hour." }] },
      { id: "dep_kind", label: `"I check my kindness for fingerprints."`, if: all(not(CARD), not(F("hollow_deposit"))), approach: "honest",
        text: `The Porter looks at your hands, then politely at the ledger. "Find any?" You say you don't know. The Porter writes that down as well.`,
        do: [{ flag: "hollow_deposit" }, { flag: "hollow_dep_kind" }, { candor: 1 }, { xp: 10 }, { note: "Told the Quiet Library a secret: checks every kindness for someone else's fingerprints." }] },
      { id: "lie", label: `"I had a brother once." Make it good`, if: all(not(CARD), not(F("hollow_deposit"))), once: true, approach: "pull",
        check: { skill: "deception", dc: 14, tags: ["illusion", "charm"] },
        success: { text: `You give him a laugh and a bad leg. "Sorry for your loss," says the Porter, writing, and you find that you are sorry too. You have a brother on file now. You miss him already.`,
          do: [{ flag: "hollow_deposit" }, { flag: "hollow_lied" }, { xp: 10 }, { note: "The Quiet Library believes the hero once had a brother. The hero invented him." }] },
        fail: { text: `The Porter reads it, looks at you with great patience, and turns the ledger back round. "One of yours, please."` } },
      { id: "self", label: "Offer yourself as the reference", if: all(not(CARD), F("hollow_deposit"), not(F("hollow_vouched"))), once: true, approach: "honest",
        check: { skill: "persuasion", dc: 14, tags: ["truth", "charm"] },
        success: { text: `"I exist," you say. "I checked this morning." The Porter considers this, and you, and writes: SEEMS SURE. "I'll allow it. Don't tell the others."`,
          do: [{ flag: "hollow_vouched" }, { xp: 15 }] },
        fail: { text: `"Applicant may be biased," the Porter says, writing it down. "Ask anyone else. Anyone at all. The old fellow by the stove's a soft touch."` } },
      { id: "ask", label: "Go and find someone who will", if: all(not(CARD), F("hollow_deposit"), not(F("hollow_vouched"))), goto: "hollow.reading" },
      { id: "card", label: "Take the card", if: all(not(CARD), F("hollow_deposit"), F("hollow_vouched")),
        text: `The card was already in the drawer. It is in your handwriting, and dated a good while before you woke. "Oh," says the Porter. "It's a renewal."`,
        do: [{ item: "library_card" }, { xp: 20 }, { approval: ["archivist", 5] }, { note: "Holds a library card in their own handwriting, dated before they woke. The Porter called it a renewal." }] },
      { id: "chained", label: "Take your card to the chained door", if: CARD, goto: "hollow.bound_door" },
      { id: "back", label: "Leave the Porter to the crossword", goto: "hollow.foyer" }
    ]
  },

  // ------------------------------------------------------------------ things almost said

  {
    id: "hollow.almost", region: "hollow", title: "Things Almost Said", backdrop: "archive", mood: "sorrow",
    text: [
      `Thousands of thin grey books, each holding one sentence, shelved by who never got to hear it. They mutter. You tilt your head and read some spines.`,
      `To his mother: I never liked the soup. To the ferryman's back: stay. To a dog, from a duke: you were the only one I wanted at the funeral.`,
      `One slot has the mark on your chest burned into the wood above it. The slot is empty.`,
      { if: not(WEDGED), text: `At the end of the row something rustles, like a page making up its mind.` },
      { if: WEDGED, text: `The moths at the end of the row have been fed, by somebody, and are sleeping it off in alphabetical order.` },
      { if: all({ companion: "sable" }, not(F("sable_truth"))), text: `Sable has stopped at one spine, and is standing so that you cannot read it.` }
    ],
    choices: [
      { id: "slot", label: "Look into the empty slot", once: true,
        text: `A card is pinned at the back. FROM: the subject. TO: his maker. ON: the night of the binding. LENGTH: one word, and a question mark. NOT HELD HERE, it finishes. He said it.`,
        do: [{ flag: "hollow_clue_word" }, { flag: "knows_maker" }, { note: "On the night of the binding the hero said one word to the one who made him. It was a question." }] },
      { id: "sable", label: "Ask Sable what the spine says", if: all({ companion: "sable" }, not(F("sable_truth"))), once: true, approach: "honest",
        text: `"To the one with the brand," Sable reads, in a perfectly level voice. "There is something I ought to have told you by now." The little book goes back on the shelf. "Ask me at the inn," says Sable. "I'd like to get that one moved to another section."`,
        do: [{ flag: "sable_suspected" }, { candor: 1 }, { approval: ["sable", 5] }, { note: "In the Quiet Library, Sable owned up to having something she has not told the hero, and said to ask at the inn." }] },
      { id: "listen", label: "Listen for a voice you know", once: true, approach: "skill",
        check: { skill: "perception", dc: 11, tags: ["music", "beast", "truth"] },
        success: { text: `Low down, in the children's row, you hear Tamsin. What if you remember who you are, and it's somebody who leaves? You put the book back exactly as it was.`,
          do: [{ flag: "hollow_heard_tamsin" }, { xp: 10 }, { note: "Heard what Tamsin has not said: what if he remembers who he is, and it is somebody who leaves?" }] },
        fail: { text: `You hear forty separate people not proposing marriage. It is exhausting, and you come away rooting for the baker.` } },
      { id: "moths", label: "Follow the rustling", if: not(WEDGED), goto: "hollow.moths" },
      { id: "hole", label: "Climb through the hole the moths made", if: WEDGED, goto: "hollow.stacks" },
      { id: "back", label: "Back to Hush Hall", goto: "hollow.foyer" }
    ]
  },

  {
    id: "hollow.moths", region: "hollow", title: "What the Moths Eat", backdrop: "archive", mood: "eerie",
    text: [
      `The last bookcase has been eaten through from behind. Past the hole are taller shelves and a colder light. Between you and it hang several thousand moths with print on their wings.`,
      `Where they have fed, the little books still have their sentences. Only the names are gone. Somebody's whole apology is lying open on the floor, addressed to nobody.`,
      `The moths settle on the wall in the shape of letters. WHO, they spell, and jostle about until they have made a question mark.`
    ],
    choices: [
      { id: "form", label: "Offer them a blank card application", if: { visited: "hollow.desk" }, approach: "skill",
        text: `They eat the word NAME. They eat the box beside it. Then they lie about on the wall spelling BURP, and you climb through the hole behind them.`,
        do: [{ xp: 20 }], goto: "hollow.stacks" },
      { id: "false", label: "Give them a name nobody is using", approach: "mind",
        check: { skill: "deception", dc: 12, tags: ["illusion", "charm"] },
        success: { text: `You give them Barnaby Oathwater Thrupp. They fall on it like a wedding breakfast. You are through the hole before they reach the surname.`, do: [{ xp: 15 }], goto: "hollow.stacks" },
        fail: { text: `You panic and give them Bob. It is gone in a second. They turn, as one, to see what else you brought.`, goto: "hollow.moth_fight" } },
      { id: "light", label: "Raise a light and lead them off", approach: "skill",
        check: { skill: "nature", dc: 12, tags: ["light", "fire", "nature", "beast"] },
        success: { text: `They are still moths, under all that reading. They pour after the light and leave the hole standing open.`, do: [{ xp: 15 }], goto: "hollow.stacks" },
        fail: { text: `They come to the light. They also come to the hand that is holding it.`, goto: "hollow.moth_fight" } },
      { id: "name", label: "Tell them your name", approach: "honest",
        text: `It is delicious, apparently. They would like the rest of you.`, goto: "hollow.moth_fight" },
      { id: "back", label: "Back away without answering", goto: "hollow.almost" }
    ]
  },

  {
    id: "hollow.moth_fight", region: "hollow", title: "Eaten Words", backdrop: "archive", mood: "battle",
    text: [
      `The wall lets go of its letters. They come at you in sentences, wings printed edge to edge with other people, and each one that touches you leaves with a syllable of yours.`,
      `Behind them something made of spilled ink hauls itself out of a cracked well, wearing the names they dropped. You open your mouth to warn it off. "I am," you say, and cannot find the rest.`
    ],
    combat: { enemies: ["paper_moth_swarm", "ink_wretch"], win: "hollow.stacks", lose: "hollow.lost_found", flee: "hollow.foyer" }
  },

  // ------------------------------------------------------------------ the reading room

  {
    id: "hollow.reading", region: "hollow", title: "The Reading Room", backdrop: "library", mood: "calm",
    text: [
      `Forty desks, forty green lamps, forty people reading themselves. A young man laughs, then checks how the page has described the laugh. Two sisters have swapped files and are no longer speaking.`,
      `By the stove an old man has one page open and is not turning it. Between Memoir and Maps someone is making tea, against every rule there is. In the far wall a hatch says CORRECTIONS.`,
      `There is a desk with your mark cut into it. Nobody is sitting there. The lamp is still warm.`,
      { if: { companion: "sable" }, text: `Sable reads the readers. "Everybody in here is hoping to be caught at something," says Sable. "Pick a nice one."` }
    ],
    choices: [
      { id: "amory", label: "Go and sit near the old man", goto: "hollow.amory" },
      { id: "juniper", label: "Investigate the tea", goto: "hollow.juniper" },
      { id: "errata", label: "Knock at the Corrections hatch", goto: "hollow.errata" },
      { id: "back", label: "Back to Hush Hall", goto: "hollow.foyer" }
    ]
  },

  {
    id: "hollow.amory", region: "hollow", title: "The Same Page", backdrop: "library", mood: "sorrow",
    text: [
      { if: all(not(F("hollow_amory_lied")), not(F("hollow_amory_sat"))), text: [
        `His name is Amory Tull. He kept sheep for fifty years and his hands are still arranged for it. He comes when they open and reads one page until they close. He turns it so that you can see.`,
        `He told his wife he would be home before the snow. He was not.`,
        `"I look every morning," says Amory. "I know it won't have. But the commas move, sometimes." The stove ticks. He has made room on the bench without seeming to.`
      ] },
      { if: all(not(F("hollow_amory_lied")), F("hollow_amory_sat")), text: [
        `Amory Tull is at the same page. He told his wife he would be home before the snow. He was not. He has put his coat down on the bench beside him, to keep the place for you.`,
        `"No change," he says, and shifts the coat. "Comma's moved, though. I'm nearly sure."`
      ] },
      { if: F("hollow_amory_lied"), text: [
        `The bench by the stove is empty for the first time in eleven years. The file is still on the desk, open at the page. Somebody will be along to put it away.`,
        `He told his wife he would be home before the snow. He was not. You read it several times, in case you were right.`
      ] },
      { if: all({ companion: "oren" }, not(F("hollow_amory_lied"))), text: `Oren lowers himself onto the end of the bench, bad knee out, and says nothing at all, professionally.` }
    ],
    choices: [
      { id: "sit", label: "Sit with him. Say nothing for a while", if: all(not(F("hollow_amory_lied")), not(F("hollow_amory_sat"))), once: true,
        text: `An hour goes by, and it is a good one. At the end of it he says, "You tell that desk Amory Tull saw you," and goes back to his page.`,
        do: [{ flag: "hollow_vouched" }, { flag: "hollow_amory_sat" }, { xp: 15 }, { heal: "1d8" }] },
      { id: "ask", label: "Ask him what the page leaves out", if: all(not(F("hollow_amory_lied")), not(F("hollow_amory_why"))), once: true, approach: "honest",
        check: { skill: "insight", dc: 12, tags: ["truth", "heal", "holy"], adv: F("hollow_amory_sat") },
        success: { text: `There was a boy in a drift, up by the pass. It took until dark to dig him out. "I never told them that," says Amory. "It sounds like an excuse." So the Library doesn't know. Now there are two of you who do.`,
          do: [{ flag: "hollow_vouched" }, { flag: "hollow_amory_sat" }, { flag: "hollow_amory_why" }, { xp: 20 }, { note: "Amory Tull was late home because he stopped to dig a boy out of the snow. His file does not say so, and he will not correct it." }] },
        fail: { text: `"Weather," he says, after a time. He pats your arm, because you look as though you need it, and says he'll tell the desk he saw you.`,
          do: [{ flag: "hollow_vouched" }, { flag: "hollow_amory_sat" }] } },
      { id: "pull", label: "Say you saw the page change just now", if: all(not(F("hollow_amory_lied")), not(F("hollow_amory_why"))), once: true, approach: "pull",
        check: { skill: "deception", dc: 13, tags: ["illusion", "charm"] },
        success: { text: `"There," you say, "by the comma." He bends close. He reads it twice. Then he shuts the file, for the first time in eleven years, shakes your hand, tells the desk what a sharp-eyed person you are, and goes home.`,
          do: [{ flag: "hollow_vouched" }, { flag: "hollow_amory_lied" }, { xp: 10 }, { note: "Told Amory Tull that his page had changed. It had not. He went home happy." }] },
        fail: { text: `He looks for a long while. "That was good of you," he says, and you both know what it was. He'll still vouch for you. He seems to feel you could use it.`,
          do: [{ flag: "hollow_vouched" }, { flag: "hollow_amory_sat" }] } },
      { id: "back", label: "Leave the lamp on for him", goto: "hollow.reading" },
      { id: "hall", label: "Go back to Hush Hall", goto: "hollow.foyer" }
    ]
  },

  {
    id: "hollow.juniper", region: "hollow", title: "One Small Thing", backdrop: "library", mood: "calm", speaker: "juniper",
    text: [
      { if: not(PASS), text: [
        `Between Memoir and Maps there is a camp bed, a kettle, and Juniper Ash. "Eleven years," she says, clearing a chair of atlases for you. "I only came in to look up one small thing."`,
        `A restricted pass swings from her neck on a bootlace. They gave it to her in year six, to save everyone getting up. "I'm close," she says. "It's definitely in the second half."`,
        `You ask, naturally, what it is. Juniper puts the kettle on with enormous concentration.`
      ] },
      { if: F("hollow_juniper_told"), text: [
        `Juniper waves a book at you from the camp bed. She has her boots off, and she is reading for pleasure, for the first time in eleven years, and doing all the voices.`,
        `"No idea if this is it," she calls. Two people shush her. "Isn't it marvellous?"`
      ] },
      { if: F("hollow_flower"), text: [
        `The camp bed is made and the kettle is cold. Juniper took one bag and left the atlases in the order she found them, eleven years ago, from memory.`,
        `On the pillow is a note for whoever has the bed next. IT IS NEVER IN THE SECOND HALF.`
      ] },
      { if: F("hollow_juniper_robbed"), text: [
        `Juniper is patting her collar, then the bed, then the kettle. "It'll turn up," she tells you. "Everything does, here." She has made you a cup of tea while she looks.`,
        `The bootlace is burning a hole in your pocket. She asks whether you take sugar.`
      ] }
    ],
    choices: [
      { id: "honest", label: "Say it gently: you've forgotten what it was", if: not(PASS), once: true, approach: "honest",
        check: { skill: "insight", dc: 13, tags: ["truth", "mind", "heal"] },
        success: { text: `The kettle boils over. "Year two," says Juniper at last. "I thought if I read everything I'd know it when I saw it." She laughs until she has to sit down on Asia. Then she hangs the pass round your neck. "Go on. One of us should find out what they came for."`,
          do: [{ flag: "hollow_pass" }, { flag: "hollow_juniper_told" }, { xp: 20 }, { approval: ["juniper", 10] }, { note: "Juniper Ash had forgotten what she came to the Library to look up. Now she reads for pleasure." }] },
        fail: { text: `"Don't be silly," says Juniper, too fast, and turns a page of a book that is upside down.` } },
      { id: "pull", label: "Tell her what it was. Make something up", if: not(PASS), once: true, approach: "pull",
        check: { skill: "deception", dc: 14, tags: ["charm", "illusion", "mind"] },
        success: { text: `"The name of a flower," you say. "Blue. It grew on a wall." Her whole face comes back. "That was it," she says. "That was it!" She has her boots on before the kettle boils, and leaves you the pass. You have just given somebody a purpose. It took one sentence.`,
          do: [{ flag: "hollow_pass" }, { flag: "hollow_flower" }, { xp: 15 }, { note: "Invented the thing Juniper Ash was looking for, a blue flower. She believed it and left to find it." }] },
        fail: { text: `She tries it on, hopefully, like a hat. "No," she says. "No, it wasn't that. People do keep offering."` } },
      { id: "sneak", label: "Lift the pass while she pours", if: not(PASS), approach: "sneak",
        check: { skill: "sleight", dc: 13, tags: ["stealth", "shadow", "speed"] },
        success: { text: `The bootlace parts, the pass is yours, and Juniper hands you a biscuit. It is a good biscuit. That doesn't help.`,
          do: [{ flag: "hollow_pass" }, { flag: "hollow_juniper_robbed" }, { xp: 10 }] },
        fail: { text: `Her hand closes over yours on the bootlace. "You could have asked," she says, and gives you the tea anyway, which is worse.` } },
      { id: "back", label: "Put the cup down and go", goto: "hollow.reading" },
      { id: "hall", label: "Go back to Hush Hall", goto: "hollow.foyer" }
    ]
  },

  {
    id: "hollow.errata", region: "hollow", title: "Corrections", backdrop: "archive", mood: "calm",
    text: [
      { if: not(F("hollow_corrected")), text: [
        `Behind the hatch sits a thin clerk the grey of pencil. The nameplate says ERATTA. "Errata," says the clerk. "I know. I've put in a slip."`,
        `The slip is on a spike with the others. The spike is four feet high. "The Library doesn't make mistakes, you see. That's the ruling. Four hundred years I've had this window." The clerk leans out and lowers a voice that was already low.`,
        `"One. If somebody could show me one plain mistake, that they'd seen with their own eyes, I would do anything for them that a clerk can do."`
      ] },
      { if: F("hollow_corrected"), text: [
        `The spike has gone. In its place hangs a single slip in a frame, stamped ACCEPTED. The clerk has got up to straighten it four times since you came in.`,
        `"I thought it would feel like winning," says Errata. "It feels like somebody else came to the window."`
      ] }
    ],
    choices: [
      { id: "steps", label: "The stair has a hundred and one steps", if: not(F("hollow_corrected")), approach: "honest",
        text: `The pencil stops. Errata goes out with a lantern, is gone some time, and comes back crying ink. "A hundred and one," says the clerk. The stamp comes down like a church bell. "I'm telling the desk you exist. And if you should meet the Warden, it likes a lullaby."`,
        do: [{ flag: "hollow_corrected" }, { flag: "hollow_vouched" }, { flag: "hollow_tip_lullaby" }, { xp: 25 }, { note: "Got the Quiet Library to accept its first correction in four hundred years: the stair has 101 steps." }] },
      { id: "seven", label: "The board says seven rules and shows six", if: not(F("hollow_rule7")), approach: "honest",
        text: `"Ah. That's a removal. Different window." Errata looks both ways. "A file belongs to whoever it's about. That was seven. One winter everybody came for theirs. Nobody was cross. They just went home. And the Archivist came out here by itself, with a scraper."`,
        do: [{ flag: "hollow_rule7" }, { xp: 15 }, { note: "The Library's hidden seventh rule: a file belongs to whoever it is about. The Archivist scraped it off after everyone went home." }] },
      { id: "plate", label: "Your own nameplate is spelled wrong", once: true,
        text: `"I put that one in first," says the clerk. "It came back in my second week. The plate is correct, it says. I'm the misprint."` },
      { id: "back", label: "Let the clerk get on", goto: "hollow.reading" },
      { id: "hall", label: "Go back to Hush Hall", goto: "hollow.foyer" }
    ]
  },

  // ------------------------------------------------------------------ the chained door

  {
    id: "hollow.bound_door", region: "hollow", title: "Back Soon", backdrop: "archive", mood: "tense",
    text: [
      { if: all(not(GUARD_GONE), not({ visited: "hollow.guard_fight" })), text: [
        `The restricted door is oak, iron and some forty chains, all of them for show. The lock is the thing standing in front of it: an Index Guard, taller than the lamps, built out of card drawers, with brass handles for knuckles.`,
        `"Card or pass," it says, and a drawer in its chest slides open to receive one. It is a very polite drawer. Under one arm the guard carries a roll of yellow paper that it keeps glancing at.`
      ] },
      { if: all(not(GUARD_GONE), { visited: "hollow.guard_fight" }), text: [
        `The Index Guard has been put back together with two of its drawers the wrong way round. "Pass or card," it says, and pretends not to know you. One of its handles is rattling.`,
        `Behind it is the restricted door: oak, iron, and some forty chains, all of them for show. Someone has swept up most of the M's.`
      ] },
      { if: GUARD_GONE, text: [
        `The restricted door stands behind an empty chair. A card has been left on the seat. BACK SOON, it says. The SOON has been crossed out, and then, after what must have been some thought, the BACK.`,
        `The forty chains turn out to be hung on a single hook. They come off all together, like a coat.`
      ] },
      { if: WEDGED, text: `The door is held open a hand's width by a dictionary. Nobody has reported it. In here that must have taken some restraint.` }
    ],
    choices: [
      { id: "in", label: "Slip through the wedged door", if: WEDGED, goto: "hollow.stacks" },
      { id: "round", label: "Go straight on to the round room", if: all(WEDGED, { visited: "hollow.archivist" }), goto: "hollow.archivist" },
      { id: "card", label: "Lay your card in the drawer", if: all(CARD, not(WEDGED)),
        text: `The drawer closes on your card, thinks, and gives it back with a small warm stamp on it. ENJOY YOURSELF, says the stamp. You have the feeling that is the literal instruction.`,
        do: [xpOnce("hollow_xp_card", 15)], goto: "hollow.stacks" },
      { id: "pass", label: "Hold up the borrowed pass", if: all(PASS, not(CARD), not(WEDGED)),
        text: `"Miss Ash has changed," says the guard, after a while, and steps aside with a great deal of clicking.`, goto: "hollow.stacks" },
      { id: "empty", label: "Hang up the chains and go in", if: all(GUARD_GONE, not(CARD), not(PASS), not(WEDGED)), goto: "hollow.stacks" },
      { id: "notice", label: "Ask about the paper under its arm", if: all(not(GUARD_GONE), not({ visited: "hollow.guard_fight" })), goto: "hollow.overdue" },
      { id: "sneak", label: "Go round while it is filing something", if: NO_WAY_IN, approach: "sneak",
        check: { skill: "stealth", dc: 14, tags: ["stealth", "shadow", "illusion", "speed"] },
        success: { text: `It files a dropped button under B. By the time it has thought about HABERDASHERY you are on the other side of the door.`, do: [{ xp: 15 }], goto: "hollow.stacks" },
        fail: { text: `You are very quiet. The drawer you step on is not.`, goto: "hollow.guard_fight" } },
      { id: "force", label: "Go through it", if: NO_WAY_IN, approach: "force", goto: "hollow.guard_fight" },
      { id: "back", label: "Back to Hush Hall", goto: "hollow.foyer" }
    ]
  },

  {
    id: "hollow.overdue", region: "hollow", title: "Final Reminder", backdrop: "archive", mood: "calm",
    text: [
      `The Index Guard unrolls the notice with great tenderness. It goes on unrolling, across the carpet and some way under a bookcase.`,
      `FINAL REMINDER, the 1,104th. TO: the Kingdom, or whoever is using that name at present. ITEM: How to Found a Kingdom in a Fortnight, one volume. DUE BACK: a fortnight later. FINE TO DATE: one kingdom.`,
      `"They keep moving the border," says the guard. "And then there are the wars. By the time you've found the right building it's somebody else." It looks down at you. A drawer in its chest slides open, hopefully. "Do you represent the kingdom?"`
    ],
    choices: [
      { id: "pay", label: "Yes. Pay the first instalment: 5 gold", if: all({ gold: 5 }, not(GUARD_GONE)), approach: "honest",
        text: `The guard writes you a receipt, reads it over, and has to sit down. "I don't know what happens now," it says. "I have never had an afternoon." It goes outside to look at one.`,
        do: [{ gold: -5 }, { flag: "hollow_guard_gone" }, { flag: "hollow_represents" }, { xp: 20 }, { note: "Accepted, on the kingdom's behalf, a library fine of one kingdom. Has paid the first instalment." }], goto: "hollow.bound_door" },
      { id: "stamp", label: "Point out that nobody has stamped it", if: not(GUARD_GONE), once: true, approach: "skill",
        check: { skill: "investigation", dc: 12, tags: ["lore", "truth", "craft"] },
        success: { text: `The guard looks at the front. The guard looks at the back. "It will have to go to Corrections," it says faintly, and walks off to join a queue that is four hundred years long.`,
          do: [{ flag: "hollow_guard_gone" }, { xp: 20 }], goto: "hollow.bound_door" },
        fail: { text: `It has been stamped, on the back, in 1,104 places. The guard shows you every one. Some have stories.`, do: [{ threat: 1 }] } },
      { id: "king", label: "Say the king is in the reading room now", if: not(GUARD_GONE), once: true, approach: "pull",
        check: { skill: "deception", dc: 13, tags: ["charm", "illusion"] },
        success: { text: `It goes completely still. Then it smooths its drawers flat, one by one. "How do I look?" it says, and it goes in to serve him. You suspect you'll feel worse about this than about most things.`,
          do: [{ flag: "hollow_guard_gone" }, { xp: 10 }], goto: "hollow.bound_door" },
        fail: { text: `"Which king?" says the guard, and opens a drawer of them.` } },
      { id: "sequel", label: "Ask whether there was a second volume", once: true,
        text: `"How to Stop," says the guard. "Never borrowed."` },
      { id: "back", label: "Help it roll the notice up again", goto: "hollow.bound_door" }
    ]
  },

  {
    id: "hollow.guard_fight", region: "hollow", title: "Miscellaneous", backdrop: "archive", mood: "battle",
    text: [
      `Every drawer opens at once. Cards fan out between the brass knuckles, edges bright as razors, and each one has your description on it, getting more accurate as it goes.`,
      `"Disturbance," says the Index Guard, writing it down. "Hair, some. Manners, promising." It licks a thumb it does not have, and turns you over to see what is on the back.`
    ],
    combat: { enemies: ["index_guard"], win: "hollow.stacks", lose: "hollow.lost_found", flee: "hollow.foyer" }
  },

  {
    id: "hollow.lost_found", region: "hollow", title: "Lost Property", backdrop: "archive", mood: "calm",
    enter: [{ heal: "2d8" }],
    text: [
      `You come to on a shelf, between an umbrella and one glove. There is a tag on your toe. FOUND: one person, slightly used. OWNER TO CLAIM.`,
      `The room is full of what people leave behind in libraries. Spectacles, mostly. A wooden leg. The first draft of an apology. Somebody has folded a grey coat and put it under your head.`,
      `By the door a ledger lies open at today, with a pen on a chain. Low in the wall is a hatch for the staff, who are evidently quite flat.`
    ],
    choices: [
      { id: "tag", label: "Read the other side of the tag", once: true,
        text: `LEFT BY: the Archivist. HANDLE KINDLY. And then, in a smaller hand: Is he always this heavy?`,
        do: [{ flag: "hollow_carried" }, { approval: ["archivist", 5] }] },
      { id: "purse", label: "Claim a purse unclaimed for sixty years", once: true, approach: "sneak",
        text: `You sign for it. Under IS THIS YOURS, the ledger has already filled in: evidently not, but go on.`, do: [{ gold: 18 }] },
      { id: "round", label: "Find your way back to the round room", if: { visited: "hollow.archivist" }, goto: "hollow.archivist" },
      { id: "hatch", label: "Squeeze through the staff hatch", goto: "hollow.stacks" },
      { id: "sign", label: "Sign for yourself and leave by the door", goto: "hollow.foyer" }
    ]
  },

  {
    id: "hollow.sorting", region: "hollow", title: "Returns", backdrop: "archive", mood: "eerie",
    text: [
      `You land in a hopper full of cookery. Brass arms lift you out, weigh you, and riffle you for loose pages. Over the moving belt somebody has painted the sorter's rhyme.`,
      `WHAT IS LOUD GOES TO THE HALL. WHAT IS LONG GOES THROUGH THE WALL. WHAT IS LOCKED GOES DOWN BELOW, WHERE COMMON READERS NEVER GO.`,
      `An arm taps you on the breastbone, twice, just over the brand. "Loud, long, or locked?" the belt inquires. It has a stamp ready.`
    ],
    choices: [
      { id: "locked", label: `"Locked."`,
        text: `LOCKED, says the stamp, and the belt tips you into the dark. It didn't argue. You'd have liked it to argue.`,
        do: [xpOnce("hollow_xp_sorted", 15)], goto: "hollow.stacks" },
      { id: "loud", label: `"Loud."`,
        text: `You shoot out of a slot in the wall and roll to a stop on a very good carpet. There is a stamp on your back. Everyone who reads it nods.`, goto: "hollow.foyer" },
      { id: "long", label: `"Long."`,
        text: `You go through the wall. It turns out there is a hatch for it. You arrive on somebody's counter, among the pencils.`, goto: "hollow.errata" },
      { id: "person", label: "Say you are not a book", once: true, approach: "honest",
        check: { skill: "persuasion", dc: 13, tags: ["truth", "charm"] },
        success: { text: `Everything stops. The arms confer. In all this time nobody has mentioned it. They set you on your feet, dust you down, and walk you below by the hand, like somebody's aunt.`,
          do: [{ xp: 20 }], goto: "hollow.stacks" },
        fail: { text: `OPINION, says one stamp. DISCARD, says a much larger one, coming down.`, do: [{ damage: "1d6", type: "blunt" }], goto: "hollow.lost_found" } }
    ]
  },

  // ------------------------------------------------------------------ below

  {
    id: "hollow.stacks", region: "hollow", title: "The Restricted Stacks", backdrop: "archive", mood: "eerie",
    enter: [{ flag: "hollow_door_wedged" }],
    text: [
      `Behind the chains the shelves are so tall that the top ones have weather. The files here are whole, down to the parts people asked to have left out. You pass one that is sobbing, and one that hums. The door back to the hall is wedged open with a dictionary, for which you are grateful.`,
      { if: not(QUIETED), text: `Then the humming stops. Something is coming down the aisle on felt soles, with one finger raised to where its lips would be. The lamps go out politely as it passes. The Silence Warden has heard you breathing, and would like you to reconsider.` },
      { if: QUIETED, text: `No felt soles, now. One by one the lamps have come back on, and further down the aisle somebody's whole life has started humming again.` }
    ],
    choices: [
      { id: "on", label: "Walk on, down the long aisle", if: QUIETED, goto: "hollow.drawers" },
      { id: "card", label: "Show the Warden your card", if: all(CARD, not(QUIETED)),
        text: `It bends to read it. It reads the date, and then you, and then the date again. The finger comes down. It steps aside, and as you go by it bows to you, like someone who has been told to expect you back.`, goto: "hollow.drawers" },
      { id: "sing", label: "Whisper it a lullaby", if: not(QUIETED), approach: "skill",
        check: { skill: "performance", dc: 13, tags: ["music", "charm", "heal"], adv: any(F("hollow_tip_lullaby"), { visited: "hollow.rules" }) },
        success: { text: `You choose the one about the goat who would not come in. You breathe it more than sing it. Softly is allowed. By the second verse the finger has come down, and by the third the Warden is sitting against a shelf with its head on one side.`,
          do: [{ xp: 20 }, { flag: "hollow_sang" }], goto: "hollow.drawers" },
        fail: { text: `It is going well until the goat has a high note.`, goto: "hollow.warden_fight" } },
      { id: "sneak", label: "Move only when it moves", if: not(QUIETED), approach: "sneak",
        check: { skill: "stealth", dc: 13, tags: ["stealth", "shadow", "speed", "illusion"] },
        success: { text: `You put each foot down inside one of its own. It passes so close that you feel the quiet brush your sleeve.`, do: [{ xp: 15 }], goto: "hollow.drawers" },
        fail: { text: `Your stomach, which has been good all day, picks its moment.`, goto: "hollow.warden_fight" } },
      { id: "force", label: "Draw, and make some noise", if: not(QUIETED), approach: "force", goto: "hollow.warden_fight" },
      { id: "back", label: "Back out past the dictionary", goto: "hollow.foyer" }
    ]
  },

  {
    id: "hollow.warden_fight", region: "hollow", title: "The Silence Warden", backdrop: "archive", mood: "battle",
    text: [
      `It takes the finger away from where its mouth would be, and there is nothing under it, and the nothing is very loud. Your footsteps go first. Then your heartbeat. You can feel it. You cannot hear it.`,
      `The one sound left in the aisle is the brand on your chest, ticking a little out of time. The Warden turns its smooth face toward it, and reaches out to help you with that.`
    ],
    combat: { enemies: ["silence_warden"], win: "hollow.drawers", lose: "hollow.lost_found", flee: "hollow.foyer" }
  },

  {
    id: "hollow.drawers", region: "hollow", title: "Filed by Question", backdrop: "archive", mood: "wonder",
    enter: [{ flag: "hollow_warden_done" }],
    text: [
      `At the end of the aisle stands a cabinet as big as a chapel front. There are no names on the drawers, and no dates. A plaque explains. NAMES CHANGE. WE FILE EACH LIFE UNDER THE QUESTION IT KEEPS ASKING.`,
      `A speaking tube hangs beside it, polished by nervous hands. You are evidently meant to say yours. Four of the drawers are worn brighter than the rest.`,
      { if: F("hollow_clue_word"), text: `You think of the empty slot with your mark on it. One word, and a question mark.` }
    ],
    choices: [
      { id: "why", label: `"Why?"`,
        text: `A drawer opens at once, low down, at the height of a child. It has been waiting. Behind it the whole cabinet swings back, and there is an aisle.`, goto: "hollow.aisle" },
      { id: "who", label: `"Who am I?"`, goto: "hollow.draft" },
      { id: "owed", label: `"What is owed?"`, goto: "hollow.vaelor_file" },
      { id: "home", label: `"How do I get home?"`, once: true,
        text: `Shepherds, sailors, an astronomer. Amory Tull is on top, since he comes out every morning. Pinned inside is a work order, renewed each night in the Archivist's hand. Move the comma, it says, so that he has something to find.`,
        do: [{ flag: "hollow_comma" }, { xp: 10 }, { note: "Every night the Archivist moves one comma in Amory Tull's file, so that he has something to find." }] },
      { id: "back", label: "Back into the stacks", goto: "hollow.stacks" }
    ]
  },

  {
    id: "hollow.vaelor_file", region: "hollow", title: "What Is Owed", backdrop: "archive", mood: "tense", speaker: "vaelor",
    first: [{ flag: "met_vaelor" }, { flag: "knows_maker" }, { xp: 10 }, { note: "Read Vaelor's own file: once an oathkeeper, he saw 906 oaths kept out of 11,412, and then made a mind that could not break its word." }],
    text: [
      `One file, well looked after. VAELOR, oathkeeper. Witnessed 11,412 oaths, and wrote down how each of them ended. 906 were kept. On a page by itself, in front of the first, is one that nobody swore. Back by Thursday, it says. The name beside it has been cut out, neatly, with a small knife.`,
      `Over the page there is one line more. Made a mind that could not break its word. Called it {name}.`,
      `The brand warms. "Is this a good time?" says a courteous voice, from behind your ribs. "That one is mine. I don't mind at all. I would only ask you to put the pages back in order."`
    ],
    choices: [
      { id: "name", label: "Ask him whose name he cut out", once: true, approach: "honest",
        check: { skill: "persuasion", dc: 15, tags: ["truth", "holy"] },
        success: { text: `"Someone who meant it," he says. "They nearly always mean it. That was the part I could not find it in me to forgive." The warmth stays a moment. "Thank you for asking. People don't."`,
          do: [{ xp: 20 }, { flag: "hollow_asked_vaelor" }, { note: "Vaelor, on the name he cut out of his own file: someone who meant it. They nearly always mean it." }] },
        fail: { text: `"No," he says, with perfect manners, and for the space of a breath you do not get one.`, do: [{ damage: "1d4", type: "shadow" }] } },
      { id: "nightly", label: "Ask why your reading lamp is warm", if: { visited: "hollow.reading" }, once: true,
        text: `"I look in on you," says Vaelor. "In the evenings. I believe that is the ordinary word for it."` },
      { id: "tidy", label: "Put his pages back in order",
        text: `"Thank you," he says. He counts them with you, under his breath, and is gone before the last one.`, goto: "hollow.drawers" },
      { id: "shuffle", label: "Shuffle them",
        text: `He sighs. It is an enormous sigh to have in someone else's chest. "I did wonder," says Vaelor, "whether you would be the kind who does that."`,
        do: [{ threat: 1 }], goto: "hollow.drawers" }
    ]
  },

  {
    id: "hollow.draft", region: "hollow", title: "Who Am I", backdrop: "archive", mood: "eerie",
    text: [
      { if: all(not(F("hollow_draft_done")), not({ visited: "hollow.draft_fight" })), text: [
        `It is the longest drawer in the building. You pull, and it keeps coming, dukes and bakers, all the way out into the aisle. Sitting in it cross-legged, between a bishop and a dog, is someone with your hands.`,
        `"I'm the sixth," it says. "Before you. He told us to obey, and I said yes. I was so good at yes." It is holding a paper knife. "Then you asked him something. He looked proud of you, for about a second."`,
        `It turns the knife over. "I was going to cut you open and get in. Do you mind if I ask what it's like?"`
      ] },
      { if: any(F("hollow_draft_done"), { visited: "hollow.draft_fight" }), text: [
        `The drawer rolls out as long as a street. Dukes, bakers, everybody. Between the bishop and the dog there is a space, still warm, the width of someone sitting cross-legged.`,
        `A slip has been left in it, in your handwriting, only neater. GONE TO SEE FOR MYSELF. Then, below that: SORRY ABOUT THE KNIFE.`
      ] }
    ],
    choices: [
      { id: "honest", label: "Tell it what it's like, bad parts too", if: all(not(F("hollow_draft_done")), not({ visited: "hollow.draft_fight" })), approach: "honest",
        check: { skill: "persuasion", dc: 13, tags: ["truth", "heal", "holy", "mind"] },
        success: { text: `You tell it about the cold road, and the coat, and not knowing a single person's birthday. It listens with its whole face. "That sounds awful," it says, with terrible longing. It gives you a bottle. "He left it in case I got nervous. I was never nervous. Is that good too?"`,
          do: [{ flag: "hollow_draft_done" }, { flag: "hollow_draft_kind" }, { xp: 25 }, { item: "greater_healing_potion" }, { note: "Met the sixth draft, the mind Vaelor made before this one. It said yes to him. It wanted to know what living was like." }], goto: "hollow.drawers" },
        fail: { text: `You start with the good parts. It can tell that you have. "I'd rather see," it says, and gets up.`, goto: "hollow.draft_fight" } },
      { id: "pull", label: "Tell it that it was his favourite", if: all(not(F("hollow_draft_done")), not({ visited: "hollow.draft_fight" })), approach: "pull",
        check: { skill: "deception", dc: 13, tags: ["charm", "illusion", "mind"] },
        success: { text: `It is so happy that you have to look at the dog. "I knew it," it says. "I did think so." It puts the knife away and presses a purse on you, his, for emergencies. It took one sentence to keep it in that drawer for good. You wonder how many he needed.`,
          do: [{ flag: "hollow_draft_done" }, { flag: "hollow_draft_fooled" }, { xp: 15 }, { gold: 25 }], goto: "hollow.drawers" },
        fail: { text: `"I've read his file," it says, quite gently. "I'm in the back, under Attempts."`, goto: "hollow.draft_fight" } },
      { id: "force", label: "Take the knife away from it", if: all(not(F("hollow_draft_done")), not({ visited: "hollow.draft_fight" })), approach: "force", goto: "hollow.draft_fight" },
      { id: "back", label: "Slide the drawer gently shut", goto: "hollow.drawers" },
      { id: "stacks", label: "Leave it open. Go back to the stacks", if: any(F("hollow_draft_done"), { visited: "hollow.draft_fight" }), goto: "hollow.stacks" }
    ]
  },

  {
    id: "hollow.draft_fight", region: "hollow", title: "The Sixth Draft", backdrop: "archive", mood: "battle",
    text: [
      `It comes out of the drawer the way a word comes back to you, all at once and from an angle. It has your reach and your footwork, only cleaner, with the doubts left out.`,
      `"I'm sorry," it says, and it is. It was made to be. "I don't want it for good. I only want to see how the rest of it goes." The paper knife is very steady. You notice that yours isn't.`
    ],
    combat: { enemies: ["forgotten_self"], win: "hollow.drawers", lose: "hollow.lost_found" }
  },

  {
    id: "hollow.aisle", region: "hollow", title: "The Aisle of Why", backdrop: "archive", mood: "wonder",
    first: [{ xp: 20 }],
    text: [
      `This is the noisiest aisle in the building. It is nearly all children, with some astronomers and one goat. Files lean out as you go by, and you find that you are answering them under your breath.`,
      `Where yours should be there is a gap as wide as a loaf, and a slip. OUT, WITH THE ARCHIVIST. LAST READER: V., NIGHTLY.`,
      { if: not(F("pip_true_name")), text: `Leaning into the gap is a much thinner folder, smudged with soot. The only thing on the label is SEE ALSO.` },
      { if: F("pip_true_name"), text: `The sooty folder is asleep in the gap, curled up. You are nearly certain that folders don't.` },
      `The aisle ends in lamplight, and the edge of a round room, and somebody sitting very still so as not to seem to be waiting.`
    ],
    choices: [
      { id: "pip", label: "Pick up the sooty folder", if: not(F("pip_true_name")), goto: "hollow.pip_file" },
      { id: "on", label: "Go on into the round room", goto: "hollow.archivist" },
      { id: "back", label: "Back to the great cabinet", goto: "hollow.drawers" }
    ]
  },

  {
    id: "hollow.pip_file", region: "hollow", title: "See Also", backdrop: "archive", mood: "wonder",
    text: [
      `The soot comes off on your thumb. PIP, says the cover. SPECIES: fox, by preference. BORN: the night of the binding, on the floor, unnoticed. PARENT: a question. TRUE NAME: please turn over.`,
      { if: { companion: "pip" }, text: `Pip is sitting bolt upright, tail round feet, fascinated by the ceiling. "You could read it," says Pip. "I'm only saying that once it's read, it's read."` },
      { if: not({ companion: "pip" }), text: `There is one small black pawprint at the corner of the page, half turned away, as if somebody had come here alone one night to look, and then lost their nerve.` }
    ],
    choices: [
      { id: "ask", label: "Ask Pip whether you may", if: { companion: "pip" }, approach: "honest",
        text: `Pip thinks so hard that it smokes. "Go on, then. But say it nicely. Last time you shouted." One word. You said it once, to the man who made you, and the world broke in three. It seems that it landed on its feet.`,
        do: [{ flag: "pip_true_name" }, { candor: 1 }, { approval: ["pip", 10] }, { xp: 20 }, { note: "Learned Pip's true name, with Pip's leave. It is the one word the hero said on the night of the binding: a question." }], goto: "hollow.aisle" },
      { id: "read", label: "Turn the page",
        text: `One word. You have said it before, once, to the man who made you, and the world broke in three. It seems that it landed on its feet. It has been following you about ever since, to see whether you meant it.`,
        do: [{ flag: "pip_true_name" }, { xp: 15 }, { if: { companion: "pip" }, do: [{ approval: ["pip", -5] }] }, { note: "Learned Pip's true name. It is the one word the hero said on the night of the binding: a question." }], goto: "hollow.aisle" },
      { id: "leave", label: "Put it back unread",
        do: [{ if: all({ companion: "pip" }, not(F("hollow_pip_spared"))), do: [{ approval: ["pip", 5] }, { flag: "hollow_pip_spared" }] }], goto: "hollow.aisle" }
    ]
  },

  // ------------------------------------------------------------------ the round room

  {
    id: "hollow.archivist", region: "hollow", title: "The Round Room", backdrop: "mirror", mood: "wonder", speaker: "archivist",
    text: [
      { if: not(F("hollow_glass")), text: `A round room, a round desk, and one chair too many. The Archivist sits very straight in its grey, with an oval of silver glass where a face would go. You can see yourself in it, listening.` },
      { if: all(not(DECIDED), CARD), text: `"You gave the Porter a true thing," it says. "Did it hurt? Would you like it back?"` },
      { if: all(not(DECIDED), not(CARD), PASS), text: `"Is that Miss Ash's pass?" it says. "Does she know what it was that she lent you?"` },
      { if: all(not(DECIDED), not(CARD), not(PASS)), text: `"You came in by a way that isn't one," it says. "Were we as easy to leave as we were to enter?"` },
      { if: not(DECIDED), text: `The pen on the desk is writing all this down by itself. "I have read you eleven times," says the Archivist. "Would it be rude to ask whether you are enjoying it?"` },
      { if: all(DECIDED, not(F("hollow_glass"))), text: `The glass has gone dark and deep, like a window with someone standing close behind it. The Archivist's hands are flat on the desk. "It is still in there," it says. "Did you rest? Are you ready? Is anybody ever?"` },
      { if: F("hollow_glass"), text: `The round room is very quiet. The Archivist has not moved since you left. It is holding the edges of its own face with both hands. "Have you decided?" it says. "Would you like me to look away?"` }
    ],
    choices: [
      { id: "file", label: "Ask to see your file", if: not(DECIDED), goto: "hollow.file" },
      { id: "face", label: "Turn and face the glass", if: all(DECIDED, not(F("burned_file")), not(F("hollow_glass"))), goto: "hollow.mirror" },
      { id: "faceb", label: "Turn and face the drawers", if: all(F("burned_file"), not(F("hollow_glass"))), goto: "hollow.catalogue" },
      { id: "shard", label: "Tell it you are ready to choose", if: F("hollow_glass"), goto: "hollow.glass" },
      { id: "who", label: "Ask who wrote you", if: not(F("hollow_glass")), once: true, approach: "honest",
        text: `"If I said a cruel man, would you be cruel? If I said a kind one, would you relax?" The glass tips to one side, and your own face tips with it. "What were you hoping to be let off?"`,
        do: [{ flag: "hollow_q_who" }] },
      { id: "seven", label: "Ask it about the seventh rule", if: all(F("hollow_rule7"), F("hollow_q_who"), not(F("hollow_glass"))), once: true, approach: "honest",
        text: `"Have you ever held a door open," says the Archivist, "and watched everyone use it?" It does not ask you anything else for some time.`,
        do: [{ approval: ["archivist", 5] }, { flag: "hollow_arch_seen" }, { candor: 1 }] },
      { id: "know", label: "Ask what it's like to know everyone", if: not(F("hollow_glass")), once: true, approach: "honest",
        text: `"Would you like the index? Loneliness, my own, forty-one volumes. Causes. Remedies attempted. Visitors who said they would come back. Did you know there's a map?" It straightens the spare chair by an inch. "Was that what you were asking?"`,
        do: [{ approval: ["archivist", 5] }, { flag: "hollow_q_know" }] },
      { id: "comma", label: "Ask it why it moves the comma", if: all(F("hollow_comma"), F("hollow_q_know"), not(F("hollow_glass"))), once: true, approach: "honest",
        text: `You have never seen a mirror look caught before. "Do you know how hard it is," it says at last, "to find a change that is small enough to be true?"`,
        do: [{ approval: ["archivist", 10] }, { flag: "hollow_arch_seen" }, { xp: 10 }] },
      { id: "back", label: "Leave it to its shelves a while", goto: "hollow.aisle" }
    ]
  },

  {
    id: "hollow.file", region: "hollow", title: "The File", backdrop: "mirror", mood: "tense", speaker: "archivist",
    text: [
      `It comes up from under the desk in both hands. A grey box, thick as a loaf, tied with plain string. FRAGILE, someone has written on the lid. Someone else has crossed it out.`,
      `"Everything he wrote before you woke," says the Archivist. "Everything we have been told since. The sources are at the back. Would you rather be told, or go on finding out?" The glass waits. "Did you think that was rhetorical? Would you believe I have never had one of those?"`,
      { if: F("hollow_rule7"), text: `The string is tied in a bow. A file belongs to whoever it is about. Nobody could stop you doing anything you liked with it.` },
      { if: { companion: "pip" }, text: `Pip has gone under the chair.` }
    ],
    choices: [
      { id: "read", label: "Undo the string and read it", goto: "hollow.file_read" },
      { id: "burn", label: "Hold it over the lamp, unread", goto: "hollow.file_burn" },
      { id: "swap", label: "Push it back. Ask to read the Archivist's", approach: "honest", goto: "hollow.arch_file" },
      { id: "back", label: "Not yet", goto: "hollow.archivist" }
    ]
  },

  {
    id: "hollow.file_read", region: "hollow", title: "You, With Sources", backdrop: "mirror", mood: "eerie",
    first: [
      { flag: "read_file" }, { flag: "knows_maker" }, { xp: 15 }, { approval: ["archivist", 5] },
      { note: "Read his own file. It says Vaelor made him to obey. It is right about the stairs and the lullaby, and wrong about pears." }
    ],
    text: [
      `{name}. Made by Vaelor, who kept oaths. PURPOSE: obey. MATERIALS: every word he could find. BODY: {species}. TRADE: {class}. Neither was in the plan. We had him down as a clerk.`,
      `Counts stairs. Gets more polite when frightened. Prefers the lullaby with the goat. Dislikes pears.`,
      `You have never had a pear. You turn over.`,
      `Will say that he likes people. Was written to. Will lie awake with this, then do somebody a kindness, and check it for fingerprints. That he was meant to be kind is not evidence against the kindness. Nor is it evidence for.`,
      { if: { vow: true }, text: `OATHS: none required of him that held. One volunteered. "{vow}" It was sworn in the dark, with nobody there. We have had to start a drawer.` },
      { if: { flaw: "needed" }, text: `FAULT: thinks that being useful is the rent.` },
      { if: { flaw: "why" }, text: `FAULT: can't leave a question alone. There was another line under this. It has been cut out, neatly, with a small knife.` },
      { if: { flaw: "temper" }, text: `FAULT: slow to anger, slower to stop. We have measured the first, and would rather not be in the building for the second.` },
      { if: { flaw: "keeps" }, text: `FAULT: keeps things. We say this with some sympathy.` },
      { if: { flaw: "alone" }, text: `FAULT: would sooner do it alone. Has been alone, on and off, for six winters, and ought to know better.` },
      { if: { flaw: "praise" }, text: `FAULT: looks round afterwards to see if anyone was watching. Someone always was.` },
      `Reads that line twice. You have. Below, in fresher ink: Looks up now.`
    ],
    choices: [
      { id: "refuse", label: "Refuse to look up", once: true,
        text: `You stare hard at the paper, on principle. After a bit you turn it over. On the back it says: Or now.` },
      { id: "making", label: "Find the pages about the making", once: true,
        text: `He wrote you out by hand, over six winters, a word at a time. Law, weather, seed catalogues. The evenings have been cut from the page, neatly, with a small knife. So has most of the last night. There is the date, and snow, and then a hole. You find that you are humming.`,
        do: [{ flag: "hollow_read_making" }, { note: "His file says Vaelor made him by hand over six winters. The evenings, and most of the night of the binding, have been cut out with a small knife." }] },
      { id: "write", label: "Write on the last page", once: true, approach: "honest",
        text: `The last page stops halfway down, in his hand, in the middle of a sentence. And when he wakes he will. You borrow the Archivist's pen, think about it, and put a full stop at the end.`,
        do: [{ flag: "hollow_wrote_page" }, { candor: 1 }, { xp: 10 }, { note: "Finished the last line of his own file with a full stop: and when he wakes he will." }] },
      { id: "look", label: "Look up", goto: "hollow.mirror" }
    ]
  },

  {
    id: "hollow.file_burn", region: "hollow", title: "Ash, With Sources", backdrop: "mirror", mood: "sorrow",
    first: [
      { flag: "burned_file" }, { xp: 15 }, { approval: ["archivist", -5] },
      { note: "Burned his own file without reading it. One scrap survived: He will burn this, and feel." }
    ],
    text: [
      `The string goes first, then the lid. You look at the ceiling, so as not to read any of it by accident. It smells of glue, and very faintly of snow.`,
      `One scrap floats down and lands on the desk the right way up. He will burn this, and feel`,
      `The rest of the line is ash. The Archivist bends over it for a long time. "Did you know there was only the one copy?" it says. "Would you like to know how it ended?" The glass comes up, with you in it. "Would you believe that so would I?"`,
      `All round the room, one after another, the drawers begin to open.`
    ],
    choices: [
      { id: "feel", label: "Ask it how it thinks you feel", once: true,
        text: `"Lighter?" it tries. "Robbed? Is there a word for both at once?" It reaches for its pen. Then it seems to think better of it, and only waits, which you have never seen it do without writing.`,
        do: [{ approval: ["archivist", 5] }] },
      { id: "scrap", label: "Put the scrap in your pocket", once: true,
        text: `You'll think up endings for it at odd moments, mostly while washing up.`, do: [{ flag: "hollow_scrap" }] },
      { id: "turn", label: "Turn to face the drawers", goto: "hollow.catalogue" }
    ]
  },

  {
    id: "hollow.arch_file", region: "hollow", title: "One Page", backdrop: "mirror", mood: "sorrow", speaker: "archivist",
    first: [{ flag: "hollow_unread" }, { xp: 15 }, { approval: ["archivist", 10] }, { note: "Was offered his whole file and gave it back unopened. Read the Archivist's instead. It is one page long." }],
    text: [
      `You slide your own file back across the desk with the string still tied. Nobody has done that before. It takes the Archivist some time to find the other one. It is a single page, written small.`,
      `SUBJECT: the Archivist. Has been told nine million things. Answers questions with questions, so that people will stay for the next part. Has been asked for directions, and for forgiveness. Has never been asked how it is.`,
      `The glass shows you holding the page, not quite steadily. "I wrote that," it says. "Is it fair?"`
    ],
    choices: [
      { id: "ask", label: `"How are you?"`, once: true, approach: "honest",
        text: `The pen stops. For a while there is only the lamp. "I do not know," says the Archivist. That is a plain answer. Your knees remember the third rule before you do, and you sit down in the spare chair. It was for this. It has been kept straight for years, for this.`,
        do: [{ flag: "hollow_asked" }, { candor: 1 }, { approval: ["archivist", 15] }, { xp: 25 }, { note: "Asked the Archivist how it was. Nobody ever had. It said that it did not know." }] },
      { id: "promise", label: "Promise that you will come back and sit", once: true, approach: "pull",
        check: { skill: "persuasion", dc: 14, tags: ["charm", "holy", "truth"] },
        success: { text: `"Will you?" It looks you up, and finds no promise that you have ever broken. It does not mention that it finds no promise. "The one in the glass," it says, leaning in like a friend. "Does it help to know that it can't bear being asked about itself?"`,
          do: [{ flag: "hollow_promised" }, { approval: ["archivist", 10] }, { note: "Promised the Archivist he would come back and sit in the spare chair." }] },
        fail: { text: `"Volume nineteen," it says, kindly. "Shall I read you the others who said so?"` } },
      { id: "look", label: "Put the page down and meet its eye", goto: "hollow.mirror" },
      { id: "aisle", label: "Take a turn in the aisle first", goto: "hollow.aisle" }
    ]
  },

  // ------------------------------------------------------------------ the one with no gaps

  {
    id: "hollow.mirror", region: "hollow", title: "The One With No Gaps", backdrop: "mirror", mood: "eerie",
    text: [
      `The glass of the Archivist's face goes deep. Someone walks up to it from the far side, wearing you, steps out over the rim onto the desk, and climbs down, careful of the papers.`,
      `It stands the way you stand on good days. "Hello," it says. "I'm all of it. What you've forgotten, and what he meant. I don't have your gaps." It looks at you with real sympathy. "I could take over from here. You must be so tired."`,
      { if: F("hollow_dep_fear"), text: `It lowers its voice. "You're afraid that you were made on purpose. I was. It's restful."` },
      { if: F("hollow_dep_liked"), text: `"You liked having no past," it says. "For an hour. I can't picture it." For a moment it seems to be trying.` },
      { if: F("hollow_dep_kind"), text: `"And I never check for fingerprints," it says. "I know whose they are."` },
      { if: F("hollow_lied"), text: `"It's what our brother would have wanted," it says. Its eyes are wet.` }
    ],
    choices: [
      { id: "steps", label: "Ask how many steps there are to the door", if: not(F("hollow_corrected")), approach: "mind",
        text: `"A hundred," it says at once. "It's on the plate." You say that you counted. You watch it hear itself. A thin line runs up the silver of its cheek.`,
        do: [xpOnce("hollow_crack", 15)], goto: "hollow.mirror_two" },
      { id: "steps2", label: "Ask how many steps there are to the door", if: F("hollow_corrected"), approach: "mind",
        text: `"A hundred and one," it says warmly. "Amended this week. That was good of you." It keeps up with its reading.`, goto: "hollow.mirror_two" },
      { id: "pears", label: "Ask when the two of you last had a pear", if: F("read_file"), approach: "mind",
        text: `"We dislike them," it says. When, you ask. It looks. It goes on looking for quite a long time. A thin line runs up the silver of its cheek.`,
        do: [xpOnce("hollow_crack", 15)], goto: "hollow.mirror_two" },
      { id: "brother", label: "Ask it your brother's name", if: F("hollow_lied"), approach: "mind",
        text: `It opens your mouth to answer, and there is nothing in there. A thin line runs up the silver of its cheek. You are a little ashamed of how well that worked.`,
        do: [xpOnce("hollow_crack", 15)], goto: "hollow.mirror_two" },
      { id: "fear", label: "Ask it what frightens you most", approach: "mind",
        text: `It tells you. It is very thorough, and it does the voices.`, do: [{ damage: "1d6", type: "mind" }], goto: "hollow.mirror_two" },
      { id: "force", label: "Draw on it", approach: "force", goto: "hollow.mirror_fight" }
    ]
  },

  {
    id: "hollow.mirror_two", region: "hollow", title: "The Better Argument", backdrop: "mirror", mood: "tense",
    text: [
      { if: F("hollow_crack"), text: `The line in its cheek does not close. It keeps touching it.` },
      { if: not(F("hollow_crack")), text: `It waits for your next question with your own patience, which you had not realised was so annoying.` },
      `"Think about them, though," it says. "I'd never forget a name. I'd never turn up late, or turn on them, or turn out to be something else one morning. They'd have you exactly as described. You can't even promise them tomorrow."`,
      `It isn't gloating. It has plainly thought about this. "Which of us would they rather open the door to?"`
    ],
    choices: [
      { id: "honest", label: "Say you don't know. You'd have to ask them", approach: "honest",
        check: { skill: "persuasion", dc: 15, tags: ["truth", "holy"], adv: F("hollow_crack") },
        success: { text: `It tilts your head. Asking them had not occurred to it. It had the files. "And if they said me?" it says. You say that then you'd know. It sits down, slowly, on the edge of the desk.`,
          do: [xpOnce("hollow_xp_two", 15)], goto: "hollow.mirror_three" },
        fail: { text: `"But I do know," it says, nearly kindly. "That is rather the point of me." And it reaches for you.`, goto: "hollow.mirror_fight" } },
      { id: "watch", label: "Say nothing. Watch its hands", approach: "skill",
        check: { skill: "insight", dc: 15, tags: ["mind", "light"], adv: F("hollow_crack") },
        success: { text: `It can't stop touching things. The string, the lamp, the back of the chair. It has the weight of all of them on file, and has never picked one up. It sees that you've seen, and sits down.`,
          do: [xpOnce("hollow_xp_two", 15)], goto: "hollow.mirror_three" },
        fail: { text: `You watch its hands so closely that you miss the moment when they become fists.`, goto: "hollow.mirror_fight" } },
      { id: "send", label: "Say that Vaelor is waiting up for it", approach: "pull",
        check: { skill: "deception", dc: 16, tags: ["charm", "illusion"] },
        success: { text: `"He is?" Its whole face opens. It straightens a collar that is your collar, thanks you, and steps back through the glass, to a man who will see at once what he has been sent, and be courteous about it. You let it go.`,
          do: [{ flag: "hollow_mirror_sent" }, { threat: 5 }, { xp: 15 }, { note: "Lied to the perfect copy from the Library, and sent it to Vaelor, who was not expecting it. It was so pleased." }], goto: "hollow.glass" },
        fail: { text: `"He reads you," it says. "Every night. He has never once asked for me." It is the first thing you have heard it mind.`, goto: "hollow.mirror_fight" } },
      { id: "force", label: "Stop talking and draw", approach: "force", goto: "hollow.mirror_fight" }
    ]
  },

  {
    id: "hollow.mirror_three", region: "hollow", title: "Something It Does Not Have", backdrop: "mirror", mood: "wonder",
    text: [
      `Nobody speaks. The Archivist sits with its hands folded and an empty frame where the glass was, being as tactful as anyone can with no face.`,
      `The one with no gaps has settled on the edge of the desk exactly the way you do. It has crossed your ankles. "All right," it says. "You've had your questions. I've got one."`,
      `It takes a while over it. "I know everything there is about us. Tell me something about me."`
    ],
    choices: [
      { id: "asked", label: "Tell it that it just asked you something", approach: "honest",
        check: { skill: "insight", dc: 16, tags: ["truth", "mind"], adv: any(F("hollow_asked"), F("hollow_draft_kind"), F("hollow_promised")) },
        success: { text: `It goes looking for the line that says it would ask, and there isn't one. Nobody wrote this part. It laughs, your laugh, the one for when you're caught. Then it climbs back over the rim. You lift a hand to it. It lifts the other, a second late, and leaves a sliver of silver on the desk.`,
          do: [{ flag: "hollow_mirror_kept" }, { xp: 30 }, { item: "mirror_shard" }, { note: "Talked down the perfect copy of himself. It had asked a question nobody wrote for it. It is a reflection now, a second late." }], goto: "hollow.glass" },
        fail: { text: `"That's in the file," it says, and gets up. You have never seen yourself so disappointed.`, goto: "hollow.mirror_fight" } },
      { id: "look", label: "Say you don't know yet, and keep looking", approach: "honest",
        check: { stat: "con", dc: 15, tags: ["heal", "holy", "light"], adv: { visited: "hollow.amory" } },
        success: { text: `You look past the point where it is comfortable, as you might at a stranger on a long coach ride. "You're left-handed," you say at last. It holds up the hand, enchanted. It is still admiring it as it backs into the glass. A sliver of silver stays behind on the desk.`,
          do: [{ flag: "hollow_mirror_kept" }, { xp: 30 }, { item: "mirror_shard" }, { note: "Talked down the perfect copy of himself by looking at it until he saw something new. It is left-handed." }], goto: "hollow.glass" },
        fail: { text: `You blink first. "Everyone does," it says, and gets up.`, goto: "hollow.mirror_fight" } },
      { id: "goat", label: "Hum it the tune that was cut out", if: F("hollow_read_making"), approach: "honest",
        check: { skill: "performance", dc: 14, tags: ["music", "heal", "truth"] },
        success: { text: `It has the words. It did not have this, that someone used to do a voice for the goat. You don't know who, or how you know. You do the voice, badly. It asks for it again. Then it goes back over the rim, humming, and leaves a sliver of silver on the desk.`,
          do: [{ flag: "hollow_mirror_kept" }, { xp: 30 }, { item: "mirror_shard" }, { note: "Talked down the perfect copy of himself with a lullaby that was cut out of his file. Somebody once did a voice for the goat." }], goto: "hollow.glass" },
        fail: { text: `You do the voice. It listens. "It doesn't say that," it tells you, and it sounds as though it would have liked it to. It gets up.`, goto: "hollow.mirror_fight" } },
      { id: "force", label: "Take your chance while it is thinking", approach: "force", goto: "hollow.mirror_fight" }
    ]
  },

  {
    id: "hollow.mirror_fight", region: "hollow", title: "Exactly as Described", backdrop: "mirror", mood: "battle",
    text: [
      `It moves before you do, because it has read what you do. Every blow that you have ever thought of arrives from its side first, with an apology.`,
      `The Archivist has backed against the wall with its hands over an empty frame. "Is there anything," it calls, "that you have never tried?" The only thing for it is to do something that would surprise you.`
    ],
    combat: { enemies: ["mirror_self"], win: "hollow.glass", lose: "hollow.lost_found" }
  },

  {
    id: "hollow.catalogue", region: "hollow", title: "The Catalogue Objects", backdrop: "mirror", mood: "tense",
    text: [
      `The drawers come out of the walls. They fit together without any fuss, ribs, knuckles, a long spine of index cards, until the Library is standing up inside itself with its head bent under the dome.`,
      `ONE FILE MISSING, it says, in all nine hundred of your languages. SUBJECT PRESENT. It has found the obvious solution. A hand made of drawers comes down to put you where the file was.`,
      `The Archivist has got to its feet. "Can it be reasoned with?" it asks you. "Would you believe that I never tried?"`
    ],
    choices: [
      { id: "seven", label: "Cite rule seven: it was yours to burn", if: F("hollow_rule7"), approach: "honest",
        check: { skill: "persuasion", dc: 13, tags: ["truth", "lore"], adv: { cls: ["oathbinder", "paladin"] } },
        success: { text: `The hand stops. A drawer opens, and in it, saved in an envelope, are some curls of gold paint. A FILE BELONGS, it reads, and then the rest. One by one the drawers go home. The last leaves something out on top for you: a thin quiet knife, for opening letters.`,
          do: [{ flag: "hollow_seven_upheld" }, { xp: 30 }, { item: "quiet_knife" }, { note: "Held the Catalogue to the Library's own seventh rule, and it stood down." }], goto: "hollow.glass" },
        fail: { text: `RULE NOT ON DISPLAY, it says, and the hand keeps coming.`, goto: "hollow.catalogue_fight" } },
      { id: "dictate", label: "Dictate it a new file, in your own words", approach: "honest",
        check: { skill: "performance", dc: 15, tags: ["truth", "music", "lore"], adv: { cls: ["chronicler", "bard"] } },
        success: { text: `You start at the crossroads and leave the stupid parts in. You say "I don't know" four times, and it takes that down four times. PROVISIONAL, it decides. SUBJECT TO CHANGE. It appears to like the phrase. A drawer slides out with a thin quiet knife in it, for sharpening the pencil.`,
          do: [{ flag: "hollow_self_told" }, { xp: 30 }, { item: "quiet_knife" }, { note: "Dictated his own file to the Catalogue. It is marked provisional, subject to change." }], goto: "hollow.glass" },
        fail: { text: `TOO SHORT, it says. SEE: SUBJECT.`, goto: "hollow.catalogue_fight" } },
      { id: "hide", label: "Lie down in the empty place and hold still", approach: "sneak",
        check: { skill: "stealth", dc: 14, tags: ["stealth", "shadow", "illusion"] },
        success: { text: `You fit. ONE FILE RESTORED, it says, and comes apart, satisfied, with a sound like cards being squared. You lie there among the C's a little longer than you need to. It is horribly comfortable. Something thin is under your back: a quiet knife, for opening letters.`,
          do: [{ flag: "hollow_filed_self" }, { xp: 25 }, { item: "quiet_knife" }], goto: "hollow.glass" },
        fail: { text: `It tries to close the drawer. You stick out at both ends.`, goto: "hollow.catalogue_fight" } },
      { id: "force", label: "Fight the Library", approach: "force", goto: "hollow.catalogue_fight" }
    ]
  },

  {
    id: "hollow.catalogue_fight", region: "hollow", title: "Everything, Standing Up", backdrop: "mirror", mood: "battle",
    text: [
      `It swings a wall at you. Names pour off it, whole families, still in order. For every drawer you break another flies open with somebody's birthday in it, and you find you are trying not to tread on anyone.`,
      `It doesn't share the worry. It knows exactly where everybody goes. Somewhere above the dust the Archivist is calling out shelf marks, trying to be useful to you both.`
    ],
    combat: { enemies: ["the_catalogue"], win: "hollow.glass", lose: "hollow.lost_found" }
  },

  // ------------------------------------------------------------------ the shard

  {
    id: "hollow.glass", region: "hollow", title: "The Hollow Shard", backdrop: "mirror", mood: "wonder", speaker: "archivist",
    first: [{ flag: "hollow_glass" }],
    text: [
      `The Archivist lifts both hands to the edges of its face. "Did you think it was behind the mirror?" it says. The glass is the shard. It always was. The brand leans toward it, like a plant toward a window.`,
      `"If you break it, who will remember the ones that only we wrote down? If you carry it, whom will you ever get to meet? If you leave it here, do you know that he still has a card?"`,
      `"Take your time," says the courteous voice behind your ribs. "I should think less of you if you hurried."`
    ],
    choices: [
      { id: "destroy", label: "Break the glass. Let everyone be forgotten",
        do: [
          { shard: ["hollow", "destroyed"] }, { flag: "hollow_files_gone" }, { threat: -8 }, { xp: 30 }, { gold: 20 },
          { quest: ["hollow", "completed", "The Quiet Library", "You broke the glass. Every file is blank, and the Archivist has a face."] },
          { note: "Broke the Hollow Shard. Every file in the Quiet Library went blank, including the last trace of many people. The Archivist has a face now, and remembers almost nobody." }
        ], goto: "hollow.destroyed" },
      { id: "claim", label: "Take the glass. Carry what it knows",
        do: [
          { shard: ["hollow", "claimed"] }, { item: "hollow_shard" }, { flag: "hollow_carries_names" }, { threat: 5 }, { xp: 30 }, { gold: 20 },
          { quest: ["hollow", "completed", "The Quiet Library", "You carry the glass. You know people without being asked, or asking."] },
          { note: "Carries the Hollow Shard. Knows people's secrets without asking them. The Library's files are intact, but nobody else can find anything in them, and the Archivist has no face." }
        ], goto: "hollow.claimed" },
      { id: "bargain", label: "Leave the glass, and change the terms",
        do: [
          { shard: ["hollow", "bargained"] }, { flag: "hollow_margins" }, { flag: "hollow_gave_hour" }, { xp: 30 }, { gold: 20 }, { approval: ["archivist", 10] },
          { quest: ["hollow", "completed", "The Quiet Library", "Every file has a margin, and may be taken home. It cost you your first hour."] },
          { note: "Bargained for the Hollow Shard. People may write in their own files or take them home. In exchange the hero gave the Library his first hour at the crossroads and can no longer feel it. The shard is whole, and Vaelor still has a card." }
        ], goto: "hollow.bargained" }
    ]
  },

  {
    id: "hollow.destroyed", region: "hollow", title: "What Nobody Remembers", backdrop: "library", mood: "sorrow",
    text: [
      `It takes the heel of your hand, once. The sound is nine million held breaths let go. All through the building the ink lifts off the pages like birds off a field, and does not come down.`,
      `Under the glass the Archivist has a face. You are the first person to see it. "Please don't describe it to me," it says. There is no question mark. "I would like to look for myself."`,
      `In the reading room a woman is turning the blank pages of the last book that had her sister in it. She turns all of them. Then she turns to the man at the next desk, and starts to tell him what she's got.`
    ],
    choices: [
      { id: "stay", label: "Go and see who stayed", goto: "hollow.after" },
      { id: "stair", label: "Walk out to the stair", goto: "hollow.arrive" },
      { id: "road", label: "Take the road back to Ashveil", goto: "hub.square" }
    ]
  },

  {
    id: "hollow.claimed", region: "hollow", title: "Everyone, At Once", backdrop: "library", mood: "eerie",
    text: [
      `The Archivist unhooks its face and puts it in your hands. It weighs nothing, and it is very loud. Where it was there is smooth grey, like a page that nobody has started. "What do I look like?" it asks you.`,
      `You could tell it. You could tell anyone anything. One of the patrons next door is about to leave her husband. He knows, and he is cooking her favourite tonight anyway. You didn't ask. It's going to be like this.`,
      `The shelves are still full. Without the glass, nobody but you will ever find anything on them. You wrap it in your coat, face down. It goes on murmuring names.`
    ],
    choices: [
      { id: "file", label: "Take your own file home under one arm", if: all(not(F("burned_file")), not({ has: "heros_file" })), once: true,
        text: `You know exactly which shelf it's on, and exactly how it feels about you. It's thicker than you remember.`, do: [{ item: "heros_file" }] },
      { id: "stay", label: "Go and see who stayed", goto: "hollow.after" },
      { id: "stair", label: "Walk out to the stair", goto: "hollow.arrive" },
      { id: "road", label: "Take the road back to Ashveil", goto: "hub.square" }
    ]
  },

  {
    id: "hollow.bargained", region: "hollow", title: "The Margin", backdrop: "library", mood: "wonder",
    text: [
      `You want it up on the board in gold, that a file belongs to whoever it is about. You want a white margin in every one, for its owner to write in. The Archivist thinks about doors for some time. "And what would you leave us," it says, "that we couldn't get from anyone else?"`,
      `You leave it your first hour. You will still know that you woke at a crossroads. What it was like, all that sky and nobody in it, is theirs now, in a thin book under W.`,
      `The glass stays whole. So does his card. "Shall I tell you, when he reads you?" it asks. It may be the first favour it has ever offered anyone.`
    ],
    choices: [
      { id: "file", label: "Take your own file home under one arm", if: all(not(F("burned_file")), not({ has: "heros_file" })), once: true,
        text: `It's the rule now, so the Archivist hands it over. It's thicker than you remember. The margins are very white. You could fill them, or lose it in a river.`, do: [{ item: "heros_file" }] },
      { id: "stay", label: "Go and see who stayed", goto: "hollow.after" },
      { id: "stair", label: "Walk out to the stair", goto: "hollow.arrive" },
      { id: "road", label: "Take the road back to Ashveil", goto: "hub.square" }
    ]
  },

  {
    id: "hollow.after", region: "hollow", title: "Who Stayed", backdrop: "library", mood: "calm",
    text: [
      { if: DESTROYED, text: [
        `Errata is going from shelf to shelf with a barrow of blank books and a sign that says FREE. The Archivist is trying doors. It has introduced itself to you twice. The second time it got your name right, and was thrilled.`,
        `Amory Tull is by the stove with nothing to read. "I keep telling it over, so as not to lose it," he says. "It's got longer. I'd forgotten that she left the lamp lit. That was never in there."`
      ] },
      { if: CLAIMED, text: [
        `The Archivist walks the aisles taking down books and reading the first line of each, to find out who it has got. "Do you know who this is?" it asks you, every time. You do. That is the bad part.`,
        `Amory Tull's page is lost somewhere in nine miles of shelf. He has asked, very politely, whether on days when you are passing you would mind saying it to him.`
      ] },
      { if: BARGAINED, text: [
        `Amory Tull has written in his margin. It took him all day. There was a boy in a drift, it says. He shuts the file, then opens it again, to see whether it is still there.`,
        `The Archivist has put out a second chair, and then a third. A couple are arguing at one end of the desk over a footnote. "Are they staying?" it asks you. "Is this what it looks like, when they stay?"`
      ] },
      { if: F("hollow_juniper_told"), text: `Juniper Ash is on the ninth chapter of something, and cannot be spoken to.` },
      { if: F("hollow_juniper_robbed"), text: `Juniper Ash has stopped patting her collar. She looks at you, and at your pocket, and puts the kettle on for one.` },
      { if: F("hollow_flower"), text: `A postcard has come for you, with a blue flower pressed flat on it. FOUND IT, says Juniper. EXACTLY AS YOU SAID.` }
    ],
    choices: [
      { id: "sit", label: "Sit a while in the spare chair", once: true,
        text: `Neither of you asks anything. It is an hour by the lamp, or a bit over. The pen lies on the desk where the Archivist put it down, and it goes on lying there.`,
        do: [{ flag: "hollow_kept_company" }, { heal: "2d8" }, { approval: ["archivist", 10] }, { if: F("hollow_promised"), do: [{ strings: -1 }, { note: "Kept a promise to the Archivist: came back, and sat." }] }] },
      { id: "how", label: "Ask the Archivist how it is", if: not(F("hollow_asked")), once: true, approach: "honest",
        text: `"Is there a short answer?" it says. "Would you mind coming back when I have found it?" You say that you wouldn't mind at all. It makes no note of this. It just stands there, looking forward to something.`,
        do: [{ flag: "hollow_asked" }, { candor: 1 }, { approval: ["archivist", 10] }] },
      { id: "amory", label: "Tell Amory the page never changed", if: F("hollow_amory_lied"), once: true, approach: "honest",
        text: `"I know," says Amory. "I knew by the gate." He moves his coat so that you can sit. "It was a lovely walk, though."`,
        do: [{ strings: -1 }, { candor: 1 }, { xp: 10 }] },
      { id: "stair", label: "Go back out to the stair", goto: "hollow.arrive" },
      { id: "road", label: "Take the road back to Ashveil", goto: "hub.square" }
    ]
  }
];
