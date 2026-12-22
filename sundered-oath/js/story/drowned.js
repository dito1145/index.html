// Saint Orrin's: a chapel town under a lake, the village that will not stop visiting, and the Drowned Shard.
// Pure data. Format is set out in CONTRACT.md ("Scene", "Condition AST", "Effects").
//
// Shape of the region
//   Above:  arrive, jetty, roll, bryn, edda, knot, bream, oldroad, rowing, sluice, wheel
//   Below:  green, row, hall, vote, school, stair, vespers, wren, three_days, crypt
//   Shard:  belfry, then one of dismissal (cost: a memory), names (cost: a night), tide (boss); then voice, shard
//   Ends:   end_break, end_keep, end_terms; then after_village, after_lake, and the aftermath version of arrive

const resolved = { shard: ["drowned", "resolved"] };
const open = { not: resolved };
const broke = { shard: ["drowned", "destroyed"] };
const kept = { shard: ["drowned", "claimed"] };
const terms = { shard: ["drowned", "bargained"] };
const dry = { flag: "lake_drained" };
const wet = { not: dry };
const both = (...c) => ({ all: c });
const either = (...c) => ({ any: c });
const no = (c) => ({ not: c });
// Experience for finding a way down, paid only the first time the town is reached.
const firstWay = (n) => ({ if: no({ flag: "drowned_way" }), do: [{ xp: n }] });

export default [

  // ---------------------------------------------------------------- above

  {
    id: "drowned.arrive", region: "drowned", title: "Upper Orrin", backdrop: "lake", mood: "sorrow",
    first: [
      { quest: ["drowned", "active", "The Vigil at Saint Orrin's", "Something under the lake is answering your brand. A bell rings down there, and everyone on the shore pretends that is ordinary."] }
    ],
    text: [
      // before
      { if: both(open, wet), text: `The signpost says UPPER ORRIN. Underneath, somebody has painted out LOWER ORRIN. Somebody else has painted it back. From the thickness of the paint, this has been going on for years.` },
      { if: both(open, wet), text: `Past it lies the lake, and a row of stone houses facing the water the way people face a hearth. Every house has a boat. No boat has a net.` },
      { if: both(open, wet), text: `Out in the middle, a long way down, a green light is burning. A bell rings under the water. Nobody looks up. A woman pegging out washing counts the strokes with her lips, and your brand counts them too.` },
      // drained, shard still hanging
      { if: both(open, dry), text: `The lake is gone. Where it was there is a valley of black mud with a town standing in it, roofs on, doors shut, a green light in the belfry.` },
      { if: both(open, dry), text: `The families stand along the old waterline in their good coats. A few have crossed it. The rest are holding their boats by the ropes, up on the dry grass, as if the boats might need calming.` },
      // aftermath: destroyed
      { if: both(broke, wet), text: `The signpost says UPPER ORRIN. Underneath, LOWER ORRIN has been painted out, and nobody has painted it back.` },
      { if: both(broke, wet), text: `The lake is a lake. Ducks have found it, which they never did before. It is dusk, the boats are upside down on the grass, and through the windows you can see people at supper, sitting a little stiffly, like guests.` },
      { if: both(broke, dry), text: `There is a town in the valley and no water on it. Along the chapel wall the earth has been turned in two hundred and fourteen places, and in sixteen more beside the gate. Every one has a name on it.` },
      { if: both(broke, dry), text: `Nobody lives down there. The families go down on Sundays to open the windows. Then, and this is the new part, they walk home again.` },
      // aftermath: claimed
      { if: both(kept, wet), text: `At dusk the boats go out, as they always have. The families ship their oars over the chapel and say the names, low, all at once. Then they wait. The water gives them back the sound of dripping.` },
      { if: both(kept, dry), text: `The valley holds a town with its doors open and nobody behind them. The families have looked in every room. They found beds made, a lesson chalked on a board, and a kettle polished thin.` },
      { if: kept, text: `The shard leans toward the voices like a dog at a gate. Behind your breastbone, two hundred and fourteen people have stopped talking so as to listen.` },
      // aftermath: bargained
      { if: terms, text: `LOWER ORRIN is back on the signpost in fresh paint, with a line beneath it: ONE NIGHT A YEAR. PLEASE WIPE FEET.` },
      { if: both(terms, wet), text: `The boats are drying on the grass. Far down, the green light still burns, with fewer lamps around it than there were. You can hear a chisel. From a house behind you comes the smell of somebody burning an onion, badly out of practice at evenings.` },
      { if: both(terms, dry), text: `The town stands in its valley in the open air, with lamps in some of the windows and the curtains drawn in more. The living keep to the agreed night. The dead keep to their side, though Miss Fenn has written to the Water Board.` },
      // aftermath, any: what you paid
      { if: both(resolved, { flag: "drowned_gave_morning" }), text: `A child asks where you come from. A crossroads, you say. You say it as you would read out an address.` }
    ],
    choices: [
      { id: "jetty", label: "Go down to the jetty, where the people are", if: both(open, wet), goto: "drowned.jetty" },
      { id: "road", label: "Follow the old road to where it goes under", if: both(open, wet, no({ flag: "drowned_way" })), goto: "drowned.oldroad" },
      { id: "sluice", label: "Climb to the sluice house on the dam", if: both(open, wet), goto: "drowned.sluice" },
      { id: "down", label: "Go back down to Saint Orrin's", if: both(open, wet, { flag: "drowned_way" }), text: `The water has got used to you. It closes over your head with hardly any remark.`, goto: "drowned.green" },
      { id: "mud", label: "Walk down through the mud to the town", if: both(open, dry), goto: "drowned.mud" },
      { id: "village", label: "Walk through the village", if: resolved, goto: "drowned.after_village" },
      { id: "shore", label: "Walk down to the old waterline", if: resolved, goto: "drowned.after_lake" },
      { id: "leave", label: "Take the road back to Ashveil", goto: "hub.square" }
    ]
  },

  {
    id: "drowned.jetty", region: "drowned", title: "The Jetty", backdrop: "lake", mood: "calm",
    text: [
      `Thirty-one people live in Upper Orrin, and at this hour they are all busy with lamps. They carry two hundred and fourteen names between them. That comes to about seven each. The baby asleep by the oar rack has four.`,
      `A stooped man is checking a ledger the size of a door. A girl of sixteen is coiling rope as if it had insulted her. At the far end a very old woman picks at a knot with a bent fork.`,
      `A shed offers RELICS, SPOONS, HONEST WEIGHT.`
    ],
    choices: [
      { id: "roll", label: "Ask the man about his ledger", goto: "drowned.roll" },
      { id: "bryn", label: "Offer the girl a hand with the rope", goto: "drowned.bryn" },
      { id: "edda", label: "Sit down beside the old woman", goto: "drowned.edda" },
      { id: "bream", label: "Look into the shed", goto: "drowned.bream" },
      { id: "back", label: "Walk back up to the signpost", goto: "drowned.arrive" }
    ]
  },

  {
    id: "drowned.roll", region: "drowned", title: "The Roll", backdrop: "lake", mood: "calm",
    text: [
      `Joss Pell is Keeper of the Roll. His mother was, and her father, and the book has given all of them the same stoop.`,
      `"Every name, every night, said over the place," he says. "My gran missed one with the fever. They heard the bell till morning." Some of the names have been inked over so often that they stand up off the page.`,
      `"Our people left on the first day's carts. We had the sense to go, so we got the lives." He says it like the price of flour. "This is what it costs."`,
      { if: { flag: "drowned_on_roll" }, text: `Your own name is on the last page, still drying.` }
    ],
    choices: [
      {
        id: "forwhom", label: "Ask him who the rowing is for", once: true, approach: "honest",
        check: { skill: "persuasion", dc: 12, tags: ["truth", "charm"], adv: { flag: "drowned_corin_met" } },
        success: {
          text: `He starts to answer and stops. "There's a man on page nine," he says. "Aldous Crake. No kin left, so I do him. I know his boot size. I've said him eleven thousand times, and I never once wondered if he'd like the night off."`,
          do: [{ flag: "drowned_joss_doubt" }, { xp: 15 }]
        },
        fail: { text: `"That's a question people ask," says Joss Pell, "on their way to somewhere else."` }
      },
      {
        id: "sign", label: "Ask him to write your name in the Roll", if: no({ flag: "drowned_on_roll" }),
        do: [{ flag: "drowned_on_roll" }, { note: "Your name is written in the Roll of Saint Orrin's, among the drowned. The ink does not come out." }],
        text: `He asks how you spell it. "The lake lets down anyone it's been told about," he says, and blots the page. "It doesn't come out again. The ink, I mean." You notice that he did not only mean the ink.`,
        goto: "drowned.rowing"
      },
      { id: "row", label: "Go out with the boats at dusk", goto: "drowned.rowing" },
      { id: "back", label: "Leave him to his lamps", goto: "drowned.jetty" }
    ]
  },

  {
    id: "drowned.bryn", region: "drowned", title: "Nine Names", backdrop: "lake", mood: "calm",
    text: [
      `Bryn Pell carries nine names. Two are hers by blood. The other seven came from an aunt who moved to the coast and is not spoken of.`,
      `"There's a bakery in Ashveil keeping a place for me," she says. "I've written to say soon. Eleven times. I wasn't there, you know. For any of it. Nor was Dad."`,
      { if: no({ has: "chapel_bell_clapper" }), text: `She kicks the family anchor, a pear-shaped lump of bronze on a chain. "And that's never been an anchor. It hums when the bell goes. Everybody's heard it. Nobody's said."` },
      { if: { has: "chapel_bell_clapper" }, text: `The anchor chain lies on the boards with nothing on the end of it. She has coiled it anyway.` }
    ],
    choices: [
      {
        id: "truth", label: "Tell her it is a bell clapper, and what that means", if: no({ has: "chapel_bell_clapper" }), once: true, approach: "honest",
        check: { skill: "persuasion", dc: 12, tags: ["truth", "music", "craft", "lore"], adv: { flag: "drowned_bell_truth" } },
        success: {
          text: `"So if you hang it back, it could ring them out," says Bryn. "And they'd go." You say you think so. You say you don't know. She unshackles it and puts it in your arms. "Nobody up here has ever said that to me. I don't know. It's lovely. Say it again."`,
          do: [{ item: "chapel_bell_clapper", qty: 1 }, { xp: 20 }]
        },
        fail: { text: `She wants to. Then her father calls her, in the voice he uses for reading the Roll, and she puts her foot down on the chain and keeps it there.` }
      },
      {
        id: "ovens", label: "Talk about the bakery until she hands it over", if: no({ has: "chapel_bell_clapper" }), once: true, approach: "pull",
        check: { skill: "persuasion", dc: 13, tags: ["charm", "mind", "illusion"] },
        success: {
          text: `You tell her about four in the morning, the first tray, flour on the stairs. All of it is true and you are using every crumb. She unshackles the bronze without looking at it. "Soon," she says, to somebody who is not you.`,
          do: [{ item: "chapel_bell_clapper", qty: 1 }, { flag: "drowned_pulled_bryn" }, { xp: 10 }]
        },
        fail: { text: `"You're good at that," says Bryn. "Dad does it with dead people."` }
      },
      {
        id: "lift", label: "Slip the bronze off its chain unseen", if: no({ has: "chapel_bell_clapper" }), once: true, approach: "sneak",
        check: { skill: "sleight", dc: 13, tags: ["stealth", "shadow", "illusion"] },
        success: {
          text: `It weighs about as much as a guilty conscience and it hums against your ribs. By the time the Pells look for their anchor, you are a person with a lumpy coat, admiring the view.`,
          do: [{ item: "chapel_bell_clapper", qty: 1 }, { flag: "drowned_stole_clapper" }, { xp: 10 }]
        },
        fail: { text: `The chain runs out over the boards, every link of it, for what feels like a week. All of Upper Orrin turns round. Nobody says anything. You coil it up again.`, goto: "drowned.jetty" }
      },
      { id: "father", label: "Go and find her father", goto: "drowned.roll" },
      { id: "back", label: "Hand her the end of the rope and go", goto: "drowned.jetty" }
    ]
  },

  {
    id: "drowned.edda", region: "drowned", title: "Edda Lisle", backdrop: "lake", mood: "sorrow", speaker: "edda",
    text: [
      `Edda Lisle is a hundred and nine, and mentions it the way other people mention rain. Her hands have set to the width of a pair of oars.`,
      { if: no({ flag: "drowned_edda_stopped" }), text: `She has rowed out every night for ninety years to say one name. "Corin," she says. "Eleven days married." There is a small, neat knot in the bow line across her knees, and she is working it open with the fork. "Lake fouls my rope. Same place, every night."` },
      { if: both({ flag: "drowned_corin_met" }, no({ flag: "drowned_edda_stopped" })), text: `You know that knot. You were shown it eighty feet down, by the hands that tie it.` },
      { if: both(no({ flag: "drowned_corin_met" }), no({ flag: "drowned_edda_stopped" })), text: `It is a very tidy thing for a lake to do.` },
      { if: { flag: "drowned_edda_stopped" }, text: `Her boat is up on the grass. She sits beside it with her hands open in her lap, like someone who has put down two full buckets and can still feel the handles. When the lamps go out along the jetty she half rises, thinks, and sits again.` }
    ],
    choices: [
      {
        id: "knot", label: "Tell her who ties the knot, and what it says",
        if: both({ flag: "drowned_corin_met" }, no({ flag: "drowned_edda_stopped" }), no({ visited: "drowned.knot" })),
        goto: "drowned.knot"
      },
      {
        id: "peace", label: "Tell her Corin is at peace and wants nothing", once: true, approach: "pull",
        if: both({ flag: "drowned_corin_met" }, no({ flag: "drowned_edda_stopped" }), no({ visited: "drowned.knot" })),
        check: { skill: "deception", dc: 14, tags: ["charm", "holy", "illusion", "mind"] },
        success: {
          text: `She puts down the fork. "Well," says Edda. "Good." She does not take the boat out. She keeps hold of the rope, though, and her thumb goes over the knot, and back over it, all evening.`,
          do: [{ flag: "drowned_edda_stopped" }, { flag: "drowned_edda_lied" }, { xp: 10 }]
        },
        fail: { text: `"Corin Lisle," says Edda, "never wanted nothing in his life." She goes back to the rope.` }
      },
      {
        id: "age", label: "Ask how she has lasted so long", once: true, if: no({ flag: "drowned_edda_stopped" }),
        text: `"I've not had a minute to die in," says Edda. "I lay his place, I row out, I row back, I clear it. Who'd do that?" She means it as a joke. Then you both sit there and consider it.`
      },
      {
        id: "oars", label: "Take her oars for one night", if: no({ flag: "drowned_edda_stopped" }),
        text: `She lets you. She has corrected your stroke twice before you are clear of the jetty.`, goto: "drowned.rowing"
      },
      {
        id: "sit", label: "Sit with her until the boats come back", if: { flag: "drowned_edda_stopped" },
        text: `You sit. The names come in over the water, two hundred and thirteen of them. She counts. "They've managed," says Edda, and does not sound altogether pleased about it.`,
        goto: "drowned.jetty"
      },
      { id: "back", label: "Leave her the end of the jetty", goto: "drowned.jetty" }
    ]
  },

  {
    id: "drowned.knot", region: "drowned", title: "What the Rope Says", backdrop: "lake", mood: "sorrow", speaker: "edda",
    first: [{ flag: "drowned_edda_knew" }, { xp: 15 }],
    text: [
      `You tell her. It takes four sentences, and she goes on picking at the loop all the way through them.`,
      `"I know what it says," says Edda. "I knew the first night."`,
      `The knot comes open. She runs the rope through her fingers to take out the kink.`,
      `"He always did think he could tell me when to come in." She looks at the water for a while, and then she asks it, quite reasonably: "If I stop, who's he got to tell?"`
    ],
    choices: [
      {
        id: "kettle", label: "Tell her about the kettle", if: no({ flag: "drowned_secret" }),
        do: [{ flag: "drowned_edda_stopped" }, { candor: 1 }, { xp: 15 }, { approval: ["edda", 10] }],
        text: `The lamp needs trimming by the time she speaks. "I told him we weren't buying another," says Edda. "Ninety years I've been out there saying sorry, and calling it his name." She carries the oars up to the shed and hangs them on the rack.`,
        goto: "drowned.jetty"
      },
      {
        id: "kettle_word", label: "Break your word to Corin. Tell her about the kettle", if: { flag: "drowned_secret" },
        do: [{ flag: "drowned_edda_stopped" }, { flag: "drowned_broke_word" }, { xp: 15 }, { approval: ["edda", 10] }, { note: "You promised Corin Lisle you would not tell his widow about the kettle. You told her. It helped." }],
        text: `"He said not to tell me, didn't he," says Edda. The lamp needs trimming before she goes on. "I told him we weren't buying another. Ninety years I've been out there saying sorry, and calling it his name." She hangs the oars on the rack.`,
        goto: "drowned.jetty"
      },
      {
        id: "evening", label: "Ask what she would do with an evening", approach: "honest",
        check: { skill: "insight", dc: 12, tags: ["truth", "heal", "charm"] },
        success: {
          text: `"Sit down," she says at once, and looks round to see who said it. There is nowhere on the jetty to sit but the boards. You go and find a chair. It turns out to be a good one. She does not get up out of it when the boats go.`,
          do: [{ flag: "drowned_edda_stopped" }, { xp: 15 }, { approval: ["edda", 10] }], goto: "drowned.jetty"
        },
        fail: { text: `"Miss him indoors," says Edda. "It's the same thing with worse light."`, goto: "drowned.jetty" }
      },
      {
        id: "lamp", label: "Say nothing, and hold the lamp for her",
        do: [{ xp: 10 }, { approval: ["edda", 15] }],
        text: `You hold the lamp. After a time she ties the knot again herself, to show you, and gives you the fork, and you learn how it comes undone. "Tell him I can read," says Edda.`,
        goto: "drowned.jetty"
      }
    ]
  },

  {
    id: "drowned.bream", region: "drowned", title: "Relics, Spoons, Honest Weight", backdrop: "lake", mood: "calm",
    text: [
      `By day Tolliver Bream dredges the lake for whatever has worked loose. By evening he sells it to the grandchildren of whoever dropped it.`,
      { if: no({ has: "diving_mantle" }), text: `On the back wall hangs a diving mantle: waxed canvas, brass, a hood like a lampshade. "Last man in that went down to say goodbye," says Bream. "Said it, too. Came up, hung it there, moved inland. Only sensible thing I ever saw done here. Eighty, to you. Spoons are extra."` },
      { if: { has: "diving_mantle" }, text: `There is a pale patch on the back wall, the shape of a man with a lampshade for a head. Bream has hung a colander there, for the look of it. "Mind the hem on the stairs," he says. "There'll be stairs, if Hob's still at it."` }
    ],
    choices: [
      {
        id: "buy", label: "Pay eighty gold for the mantle", if: both({ gold: 80 }, no({ has: "diving_mantle" })),
        do: [{ gold: -80 }, { item: "diving_mantle", qty: 1 }],
        text: `He counts it twice, bites one, and wraps the mantle in a hymn sheet. "No returns," says Bream. "I say that to everyone. I've only had to say it to two."`
      },
      {
        id: "own", label: "Ask which of the spoons is his", if: no({ has: "diving_mantle" }), once: true, approach: "honest",
        check: { skill: "insight", dc: 12, tags: ["truth", "charm", "mind"] },
        success: {
          text: `He opens a drawer with one spoon in it. There is a B on the handle. "Nobody's come in for that," says Bream. He takes the mantle down and puts it in your arms. "Six, Tanner's Row. You needn't go in. Only tell me if the door's shut. She'd never shut a door."`,
          do: [{ item: "diving_mantle", qty: 1 }, { flag: "drowned_bream_door" }, { xp: 15 }]
        },
        fail: { text: `"All of them," says Bream, "until paid for," and moves the drawer shut with his hip.` }
      },
      {
        id: "shame", label: "Wonder aloud what the families think he paid", if: no({ has: "diving_mantle" }), once: true, approach: "pull",
        check: { skill: "intimidation", dc: 13, tags: ["fear", "mind", "charm"] },
        success: {
          text: `You only wonder. You wonder in a carrying voice, near the open door. Bream has the mantle off the wall and into your arms before you get as far as the christening mug. "On loan," he says. "Between friends."`,
          do: [{ item: "diving_mantle", qty: 1 }]
        },
        fail: { text: `"They think I robbed them," says Bream. "I did. Then I polished it. Eighty."` }
      },
      { id: "wear", label: "Put on the mantle and step off the jetty", if: { has: "diving_mantle" }, text: `The hood fills with your own breath and the brass does the rest. You go down like a lamp being lowered on a string.`, goto: "drowned.green" },
      {
        id: "report", label: "Tell him about the door of number six", if: both({ flag: "drowned_bream_seen" }, no({ flag: "drowned_bream_paid" })),
        do: [{ flag: "drowned_bream_paid" }, { gold: 20 }, { xp: 10 }],
        text: `You do the voice. "Not today, thank you." Bream laughs, and then he goes into the back for some time. When he comes out he puts twenty gold on the counter and says it is for the spoon.`
      },
      { id: "look", label: "Look through the spoons", text: `Each has a paper tag with a surname on it. None of the tags has a price. "They know what they paid," says Bream.` },
      { id: "back", label: "Back out past the spoons", goto: "drowned.jetty" }
    ]
  },

  {
    id: "drowned.oldroad", region: "drowned", title: "Where the Road Goes Under", backdrop: "lake", mood: "eerie",
    text: [
      `The cart road comes over the pass, down the hill and straight into the lake without slowing. You can see it going on underneath, cobble by cobble, as far as a milestone. After that it is only green.`,
      `Somebody has been building a stair up to meet it. The top step is a long way out and eleven steps short of the air. Every so often there is the tap of a chisel, very patient, coming up through the soles of your boots.`
    ],
    choices: [
      {
        id: "walk", label: "Hold your breath and keep walking", if: no({ has: "diving_mantle" }), approach: "force",
        check: { skill: "athletics", dc: 13, tags: ["strength", "speed", "cold"] },
        success: { text: `You pass the milestone at a steady walk. SAINT ORRIN'S, it says, HALF A MILE. A little after that your lungs give up arguing, and nothing bad happens, and you go on.`, do: [{ xp: 15 }], goto: "drowned.green" },
        fail: { text: `You get as far as the milestone. There is a lamp on it. The lamp turns to look at you.`, goto: "drowned.eel" }
      },
      {
        id: "ask", label: "Freeze, coax or reason a way through the lake", if: no({ has: "diving_mantle" }), approach: "skill",
        check: { skill: "nature", dc: 13, tags: ["cold", "nature", "light", "lightning", "music", "holy", "beast", "lore", "craft", "shadow"] },
        success: { text: `It takes some finding, but the lake has a way of being asked. The water draws in its elbows. You walk down a green lane between two walls of it, with a perch looking in at you on either side.`, do: [{ xp: 20 }], goto: "drowned.green" },
        fail: { text: `The lake agrees, and then changes its mind when you are most of the way down. You arrive in Saint Orrin's quickly, sideways, and extremely cold.`, do: [{ damage: "2d4", type: "cold", text: "The lake closes on you like a drawer." }], goto: "drowned.green" }
      },
      {
        id: "tide", label: "Walk in. The water knows your people", if: { species: ["tidesworn"] }, approach: "skill",
        do: [{ xp: 10 }], text: `Your gills open with a small stiff creak, like a window in spring. The lake tastes of candle smoke. Ahead of you the road goes on down, and someone has swept it.`, goto: "drowned.green"
      },
      {
        id: "still", label: "Stop breathing. You were never strict about it", if: { species: ["wakened", "gearwright", "hollowborn", "stoneborn"] }, approach: "skill",
        do: [{ xp: 10 }], text: `You breathe out, mostly from politeness, and leave it at that. The road goes on down under your feet. A perch swims alongside for a while and seems to feel that you are cheating.`, goto: "drowned.green"
      },
      { id: "mantle", label: "Button the diving mantle and walk in", if: { has: "diving_mantle" }, text: `The brass settles on your shoulders. The hood fogs, then clears. You go down the drowned road at the pace of a bishop.`, goto: "drowned.green" },
      { id: "back", label: "Go back up to the signpost", goto: "drowned.arrive" }
    ]
  },

  {
    id: "drowned.eel", region: "drowned", title: "The Milestone", backdrop: "underwater", mood: "battle",
    text: [
      `The lamp belongs to an eel. There is a whole row of them down its side, and the side goes on for the length of a hay cart. It has been lighting this road since there stopped being anybody on it.`,
      `It is not very clever. It does know the difference between the drowned, who belong here and taste of nothing, and you. It comes round in the green dark in one long unhurried bend.`
    ],
    combat: { enemies: ["lake_eel"], win: "drowned.green", lose: "drowned.washed", flee: "drowned.arrive", intro: `The road is thirty feet down. The eel is all of it.` }
  },

  {
    id: "drowned.rowing", region: "drowned", title: "The Names", backdrop: "lake", mood: "wonder",
    text: [
      `At dusk the boats go out in a line, though nobody has called the time. You go in Halloran's. He charges one way, on principle. Over the chapel they ship their oars and begin, low, all at once, each to their own.`,
      `"Aldous Crake." "Mary Bream, who sang." "The Tallis brothers, the loud one first."`,
      `And underneath you, street by street, the lamps come on.`,
      { if: { flag: "drowned_on_roll" }, text: `Then Joss Pell turns to the last page and reads out {name}. The water beside the boat goes flat and dark, like a door that somebody is holding open.` },
      { if: no({ flag: "drowned_on_roll" }), text: `Every lamp has a face beside it, looking up. From here you cannot tell whether they are being comforted or being counted.` }
    ],
    choices: [
      { id: "step", label: "Step out of the boat onto your own name", if: { flag: "drowned_on_roll" }, do: [firstWay(10)], text: `It takes your weight for a moment, as a stair would. Then it lets you down, politely, one syllable at a time.`, goto: "drowned.green" },
      {
        id: "lower", label: "Ask the families to lower you on their names", if: no({ flag: "drowned_on_roll" }), once: true, approach: "honest",
        check: { skill: "persuasion", dc: 13, tags: ["music", "holy", "charm", "truth"], adv: { flag: "drowned_joss_doubt" } },
        success: { text: `They look at each other. Then someone gives you a grandfather and someone else gives you twins. You go over the side holding a different name in each hand, and the names go down like good rope.`, do: [firstWay(20)], goto: "drowned.green" },
        fail: { text: `The names stop, one boat at a time. "They're not a ladder," somebody says. Edda Lisle, from the last boat, says to put the stranger in the book or take the stranger home.`, goto: "drowned.roll" }
      },
      {
        id: "dive", label: "Go over the side, after the lights", approach: "force",
        check: { skill: "athletics", dc: 14, tags: ["strength", "speed", "cold", "light"], adv: { has: "diving_mantle" } },
        success: { text: `You go down past the weathercock with your ears ringing. It is still pointing at the wind from ninety years ago.`, do: [firstWay(15)], goto: "drowned.green" },
        fail: { text: `You go down in the wrong place, over the old road, where the lamps do not reach. One lamp does, though. It is coming along the bottom, quite fast.`, goto: "drowned.eel" }
      },
      {
        id: "say", label: "Say one of the names yourself", once: true, do: [{ xp: 10 }],
        text: `You say Aldous Crake. A long way down, somebody on his way somewhere stops walking. You feel it in your own chest: a small hook, and it has gone in at both ends.`
      },
      { id: "back", label: "Row home with the others", goto: "drowned.jetty" }
    ]
  },

  // ---------------------------------------------------------------- below

  {
    id: "drowned.green", region: "drowned", title: "Saint Orrin's", backdrop: "underwater", mood: "wonder",
    first: [{ flag: "drowned_way" }],
    text: [
      `You are breathing something. You decide not to look into it.`,
      `Saint Orrin's is a going concern. Lamps burn in the windows. Washing stirs on the lines in the current, and a cat sleeps along a wall with its tail streaming. A man carrying a ladder wishes you good evening, gets six steps on, and turns round to look at your chest.`,
      { if: { flag: "drowned_on_roll" }, text: `"Ah," he says. "The new one. We've got you down for Thursdays."` },
      { if: { visited: "drowned.choir" }, text: `A few doors close as you go by. The altos have been talking.` },
      `Up the hill stands the chapel. The green light in its belfry swings to and fro, and your brand keeps time with it.`
    ],
    choices: [
      { id: "chapel", label: "Climb the hill to the chapel", if: no({ visited: "drowned.belfry" }), goto: "drowned.vespers" },
      { id: "belfry", label: "Go back up to the belfry", if: { visited: "drowned.belfry" }, goto: "drowned.belfry" },
      { id: "hall", label: "Follow the raised voices to the parish hall", goto: "drowned.hall" },
      { id: "row", label: "Turn down Tanner's Row, where a lamp is lit", goto: "drowned.row" },
      { id: "stair", label: "Follow the sound of the chisel", goto: "drowned.stair" },
      { id: "up", label: "Swim back up to the shore", goto: "drowned.arrive" }
    ]
  },

  {
    id: "drowned.row", region: "drowned", title: "Four, Tanner's Row", backdrop: "underwater", mood: "sorrow",
    first: [
      { flag: "drowned_corin_met" },
      { quest: ["drowned_kettle", "active", "The Kettle", "Corin Lisle ties GO HOME into his widow's bow line every night. Every night she rows back with the rope clean."] }
    ],
    text: [
      `Corin Lisle has been twenty-two for ninety years. He went back for the kettle. It stands on the table between you, polished thin.`,
      { if: no({ flag: "drowned_corin_knows" }), text: `"Eleven days married, and she'd said we weren't buying another," he says. "Don't tell her that was why."` },
      { if: no({ flag: "drowned_corin_knows" }), text: `He shows you a knot in a bit of cord. It is a ferryman's signal: GO HOME. Every night he climbs as high as the names will let him and ties it in her bow line. Every night she comes back and the rope is clean.` },
      { if: no({ flag: "drowned_corin_knows" }), text: `"It must be working loose," says Corin. "I've tried it tighter."` },
      { if: { flag: "drowned_corin_knows" }, text: `He has a length of cord in his hands and is trying things out with it. There are knots here that no ferry ever needed. "If she can read it," says Corin, "I might as well say something else. I've had ninety years to think of something else."` }
    ],
    choices: [
      {
        id: "promise", label: "Promise to carry the message and keep the secret",
        if: both(no({ flag: "drowned_secret" }), no({ flag: "drowned_kettle_free" }), no({ flag: "drowned_edda_knew" })),
        do: [{ flag: "drowned_secret" }, { note: "You promised Corin Lisle you would not tell his widow why he went back." }],
        text: `He ties the knot round your wrist, so that you will have it right. It is a very good knot.`
      },
      {
        id: "refuse", label: "Offer to carry the message, but not the secret",
        if: both(no({ flag: "drowned_secret" }), no({ flag: "drowned_kettle_free" }), no({ flag: "drowned_edda_knew" })),
        do: [{ flag: "drowned_kettle_free" }, { candor: 1 }],
        text: `He thinks about it. He has had the time. "Then tell her it was a good kettle," says Corin.`
      },
      {
        id: "tell", label: "Tell him she has always been able to read it",
        if: both({ flag: "drowned_edda_knew" }, no({ flag: "drowned_corin_knows" })),
        do: [{ flag: "drowned_corin_knows" }, { flag: "drowned_kettle_done" }, { candor: 1 }, { xp: 20 },
          { quest: ["drowned_kettle", "completed", "The Kettle", "She could always read it. Undoing the knot was her answer."] }],
        text: `"Always?" says Corin, and sits down. Then his shoulders start to go, and it takes you a moment to see that he is laughing. "She was answering," he says. "All that time. That was her answering."`
      },
      {
        id: "door", label: "Try the door of number six, for Bream", if: both({ flag: "drowned_bream_door" }, no({ flag: "drowned_bream_seen" })),
        do: [{ flag: "drowned_bream_seen" }, { xp: 10 }],
        text: `It is standing open. When you put your head in, a woman's voice says "Not today, thank you," in exactly Bream's manner. So that is all right.`
      },
      {
        id: "tea", label: "Ask if there is any tea",
        text: `He looks at the kettle, and at the lake, which is everywhere. "It's some time since anyone got it to boil," says Corin. He pours you a cup anyway, and waits to hear how it is.`
      },
      { id: "back", label: "Leave him to his kettle", goto: "drowned.green" }
    ]
  },

  {
    id: "drowned.hall", region: "drowned", title: "Any Other Business", backdrop: "underwater", mood: "calm",
    text: [
      `The parish council has been in session for ninety years. There was a quorum, and nobody has moved to adjourn.`,
      { if: no({ flag: "drowned_motion" }), text: `The treasurer reports that the roof fund stands at forty-one gold. Somebody asks after the roof. The treasurer says the roof is no longer felt to be the main issue.` },
      { if: { flag: "drowned_motion" }, text: `The treasurer reports that the roof fund stands at nothing at all, and is congratulated.` },
      { if: no({ flag: "drowned_motion" }), text: `Item six, the flower rota, is deferred. Item seven is a motion from Mr. A. Crake, "That this parish is deceased." It has been on the paper seventy-one years for want of a seconder. "It's divisive," says the chair. Then they all look at you.` },
      { if: { flag: "drowned_motion" }, text: `Item seven has been struck from the paper with a ruler. There is some feeling that without it the meetings have lost their edge. Item eight is whether the deceased may hold a jumble sale.` },
      { if: { companion: "pip" }, text: `Pip asks whether a fox may vote. It is referred to a subcommittee.` }
    ],
    choices: [
      {
        id: "second", label: "Second the motion", if: no({ flag: "drowned_motion" }), once: true, approach: "honest",
        check: { skill: "persuasion", dc: 13, tags: ["truth", "lore", "holy"], adv: { flag: "drowned_on_roll" } },
        success: { text: `"Seconded," says the clerk, in a voice with a crack in it, and writes down your name. "All those in favour."`, goto: "drowned.vote" },
        fail: { text: `The chair rules you out of order, on the ground that you are breathing. Mr. Crake puts his face in his hands. It is minuted.` }
      },
      {
        id: "jam", label: "Move a vote on jam, with item seven inside it", if: no({ flag: "drowned_motion" }), once: true, approach: "pull",
        check: { skill: "deception", dc: 13, tags: ["charm", "illusion", "mind"] },
        success: { text: `You speak warmly on damson. By the time anyone has read as far as clause four, their hands are already up.`, goto: "drowned.vote" },
        fail: { text: `"There is a clause in this," says the chair, holding the jam motion up to the lamp. Ninety years of committee have made him a hard man to slip things past.` }
      },
      {
        id: "minutes", label: "Ask to see the old minutes", if: no({ flag: "drowned_promise" }), once: true, approach: "skill",
        check: { skill: "history", dc: 12, tags: ["lore", "mind", "truth"], adv: { cls: ["chronicler", "wizard", "bard"] } },
        success: {
          text: `The last meeting held in air is on a page to itself. "The Water Board undertakes to give three clear days before the valley is flooded. Witnessed: Vaelor, Oathkeeper to the Vale." Under it, in another hand: "They came to the sluice on the second evening." Your brand has gone very still.`,
          do: [{ flag: "drowned_promise" }, { xp: 20 }]
        },
        fail: { text: `They bring you the minutes. All ninety years. You get as far as a dispute over a bench in the fourth winter, and find that you have taken a side.` }
      },
      { id: "school", label: "Slip out to the lesson in the back room", goto: "drowned.school" },
      { id: "back", label: "Offer your apologies and leave", goto: "drowned.green" }
    ]
  },

  {
    id: "drowned.vote", region: "drowned", title: "Carried", backdrop: "underwater", mood: "calm",
    first: [
      { flag: "drowned_motion" }, { xp: 20 }, { gold: 41 },
      { note: "The parish council of Saint Orrin's has resolved, eleven to two, that it is deceased. You are in the minutes." }
    ],
    text: [
      `The motion is carried, eleven to two, the flower rota abstaining.`,
      `There is a silence in which the parish is deceased. Then somebody says, "Well, I did wonder," and somebody else begins helplessly to laugh.`,
      `Mr. Crake comes over and shakes your hand. He proposed it in the nineteenth year and has carried the paper ever since. "I'm so tired," he tells you, pleasantly, like a man setting down the shopping.`,
      `The council votes you the roof fund, for expenses. It will not be needing the roof.`
    ],
    choices: [
      { id: "wren", label: "Carry the resolution up to the Abbess", goto: "drowned.wren" },
      { id: "school", label: "Look in on the lesson in the back room", goto: "drowned.school" },
      { id: "green", label: "Go out into the street", goto: "drowned.green" }
    ]
  },

  {
    id: "drowned.school", region: "drowned", title: "The Evening School", backdrop: "underwater", mood: "calm",
    text: [
      `Miss Fenn has had the same thirty pupils for ninety years and does not consider them finished. The reed cutter, who could not sign his name when the water came, is on his third language. The smith's widow has proved something about circles, and goes over it nightly for the mistake.`,
      `"People tell me we are being held," says Miss Fenn. "I was held before, by a husband and forty chickens. This is the first time I have been able to get on."`,
      { if: { companion: "sable" }, text: `Sable, who reads people for a living, is reading the blackboard.` },
      `Miss Fenn looks at your brand over her spectacles, and asks if you have come to dismiss the class.`
    ],
    choices: [
      {
        id: "maybe", label: "Say that you might have, and that you don't know", once: true, do: [{ candor: 1 }, { xp: 10 }],
        text: `"Then you will wait for the end of the lesson," says Miss Fenn. You ask when that is. "Quite," says Miss Fenn.`
      },
      {
        id: "proof", label: "Check the smith's widow's proof with her", once: true, approach: "skill",
        check: { skill: "investigation", dc: 14, tags: ["lore", "mind", "craft"], adv: { cls: ["wizard", "tinker", "runesmith", "chronicler"] } },
        success: { text: `There is no mistake. You go through it twice and tell her so. She lays both hands flat on the slate. "Then I've finished," she says, as if it were a word she had heard other people use. She gets up, and pushes in her chair, and stands behind it.`, do: [{ xp: 25 }, { flag: "drowned_proof" }] },
        fail: { text: `You find a mistake. She looks at it kindly and shows you that it is yours.` }
      },
      {
        id: "bell", label: "Ask what the bell has been ringing", if: no({ flag: "drowned_bell_truth" }),
        do: [{ flag: "drowned_bell_truth" }, { shard: ["drowned", "located"] }],
        text: `"Not its clapper," says Miss Fenn. "That went up on the first cart, for safety. What hangs there now came the night of the water. It rings us in to vespers, and in all this time it has never once rung us out."`
      },
      { id: "hall", label: "Go back through to the meeting", goto: "drowned.hall" },
      { id: "back", label: "Close the door quietly behind you", goto: "drowned.green" }
    ]
  },

  {
    id: "drowned.stair", region: "drowned", title: "Hob's Stair", backdrop: "underwater", mood: "wonder",
    text: [
      `Hob Tallis is building a way out. He started the next morning with the churchyard wall, and has used up most of the tannery since.`,
      { if: no({ flag: "drowned_step" }), text: `"Nine hundred and six," he says. "Eleven to go." You ask what he will do when he gets to the top. He looks at you as if you were simple. "I'll have built it," says Hob.` },
      { if: { flag: "drowned_step" }, text: `"Nine hundred and seven," he says. "Ten to go. Yours is bedding in nicely." He has been back to check it, more than once, with a level.` },
      `"There's some want their beds, and good luck to them. I've got steps." From the top of his scaffold a plank runs across to the bell tower, level with the louvres. Something long and pale is moving around behind them.`
    ],
    choices: [
      {
        id: "help", label: "Set the next step with him", if: no({ flag: "drowned_step" }), once: true, approach: "skill",
        check: { skill: "athletics", dc: 12, tags: ["strength", "craft"], adv: { cls: ["tinker", "runesmith", "fighter", "barbarian"] } },
        success: { text: `It goes down square with a sound like a kiss. Ten to go. Hob chalks your mark on the underside, where nobody will ever see it. That, he says, is where a mark goes.`, do: [{ flag: "drowned_step" }, { xp: 15 }] },
        fail: { text: `It goes down on your thumb. Hob is very nice about it. Still eleven.`, do: [{ damage: "1d4", type: "blunt", text: "The step wins." }] }
      },
      {
        id: "stop", label: "Ask what happens to him if the bell stops", once: true,
        text: `"I'd stop with it, I expect." He butters a stone. "Halfway up a ladder, with any luck. I'd hate to be caught sitting down."`
      },
      {
        id: "plank", label: "Cross the plank between two strokes of the bell", if: no({ visited: "drowned.belfry" }), approach: "sneak",
        check: { skill: "acrobatics", dc: 14, tags: ["speed", "stealth", "music", "shadow"], adv: { flag: "drowned_step" } },
        success: { text: `You learn the bell's breathing and go across on the out breath. The pale thing turns its head a moment too late. You are through the louvres and in among the ropes.`, do: [{ xp: 20 }], goto: "drowned.belfry" },
        fail: { text: `The bell comes in early. It has never been early before.`, goto: "drowned.tower_fight" }
      },
      { id: "belfry", label: "Cross the plank to the belfry", if: { visited: "drowned.belfry" }, goto: "drowned.belfry" },
      { id: "back", label: "Leave him to his work", goto: "drowned.green" }
    ]
  },

  {
    id: "drowned.tower_fight", region: "drowned", title: "The Sound in the Louvres", backdrop: "tower", mood: "battle",
    text: [
      `Ring a bell every night for ninety years and in the end the ringing stands up by itself. It has the outline of the ringer, the way a coat on a hook has the outline of a man. The ringer is not in it.`,
      `It comes out along the plank with its arms held wide, herding you back toward the pews. Behind you, Hob says to mind the third board.`
    ],
    combat: { enemies: ["bell_wraith"], win: "drowned.belfry", lose: "drowned.washed", flee: "drowned.stair", intro: `The third board goes. You had been warned.` }
  },

  {
    id: "drowned.vespers", region: "drowned", title: "Vespers", backdrop: "chapel", mood: "sorrow",
    text: [
      `It is still the same service. The town came in on the night of the water, sat down, and has not been told it may go. They get up to do their washing and then they come back.`,
      `The choir is on "Abide, O Shore." They are flat in the second verse. They have been flat in it some thirty thousand times, and you can see that they know.`,
      `A small woman at the lectern finds your eyes across all those heads, and keeps her place with one finger. By the font, a low door stands open on the crypt.`
    ],
    choices: [
      {
        id: "sing", label: "Join in, and hold the second verse in tune", if: no({ visited: "drowned.choir" }), once: true, approach: "honest",
        check: { skill: "performance", dc: 13, tags: ["music", "holy", "charm"], adv: { cls: ["bard", "cleric"] } },
        success: { text: `They lean on your note like people finding a handrail. The verse comes out right. An alto puts down her hymnal and cries, in tune, through the whole of the third. The woman at the lectern closes her book and beckons you to the vestry.`, do: [{ xp: 20 }, { flag: "drowned_choir_sang" }, { approval: ["wren", 10] }], goto: "drowned.wren" },
        fail: { text: `You go flat as well. It is a very easy hymn to go flat in. A bass gives you a nod of real fellowship, and the woman at the lectern, whose mouth is not quite steady, points you to the vestry.`, goto: "drowned.wren" }
      },
      { id: "sit", label: "Take a pew and wait for her", text: `You sit. Somebody passes you a hymnal, open at the page. In time a wet sleeve touches your shoulder and the Abbess says, very low, that you had better come through.`, goto: "drowned.wren" },
      {
        id: "crypt", label: "Slip through the crypt door on the amen", approach: "sneak",
        check: { skill: "stealth", dc: 13, tags: ["stealth", "shadow", "illusion"] },
        success: { text: `The amen is a long one, and you go down the steps inside it.`, goto: "drowned.crypt" },
        fail: { text: `The amen stops early, all together, and there you are with one foot on the step.`, goto: "drowned.choir" }
      },
      {
        id: "home", label: "Stand up and tell them all to go home", if: no({ visited: "drowned.choir" }), once: true, approach: "force",
        check: { skill: "intimidation", dc: 15, tags: ["holy", "fear", "light", "truth"], adv: { flag: "drowned_motion" } },
        success: { text: `It is quiet in Saint Orrin's for the first time in ninety years. A man in the fourth row picks up his hat. "Sit down, Mr. Crake," says the woman at the lectern, gently, and then to you: "Vestry."`, do: [{ xp: 20 }], goto: "drowned.wren" },
        fail: { text: `Two hundred faces turn round. You have interrupted the only thing they have. The choir puts down its hymnals.`, goto: "drowned.choir" }
      },
      { id: "back", label: "Back out under the hymn", goto: "drowned.green" }
    ]
  },

  {
    id: "drowned.choir", region: "drowned", title: "The Choir of Saint Orrin's", backdrop: "chapel", mood: "battle",
    text: [
      `They do not break ranks. They have stood shoulder to shoulder for so long that they no longer have anywhere to break to. Nine mouths open and one breath comes out.`,
      `It is still "Abide, O Shore." You had not noticed until now that it is an order. The candle flames lie down flat, all pointing at you, and the water in the aisle begins to walk.`
    ],
    combat: { enemies: ["choir_of_the_drowned"], win: "drowned.wren", lose: "drowned.washed", flee: "drowned.green", intro: `First verse. All of them, this time, in tune.` }
  },

  {
    id: "drowned.wren", region: "drowned", title: "The Vestry", backdrop: "chapel", mood: "sorrow", speaker: "wren",
    first: [
      { shard: ["drowned", "located"] },
      { quest: ["drowned", "active", "The Vigil at Saint Orrin's", "The Drowned Shard hangs in the chapel bell. Abbess Wren keeps the stair, and the dead, and the rota."] }
    ],
    text: [
      `Abbess Wren gives you a chair and a cup of tea. The tea is lake. There is a rota on the wall, filled in to the end of next year.`,
      { if: { visited: "drowned.choir" }, text: `Her sleeves are torn from holding up an alto. She does not mention it.` },
      { if: both({ strings: 3 }, no({ visited: "drowned.choir" })), text: `She studies you over the cup. "You have been getting your own way a good deal lately," she says.` },
      { if: { companion: "oren" }, text: `Brother Oren is looking at the rota with something like envy.` },
      `"It hangs in my bell and it holds us," she says, "and I have made what I could of being held. There are families up there who have given us every evening of their lives, so that we should not be alone in the dark." She turns her cup a little. "Would you care to be the one to tell them we were tired?"`
    ],
    choices: [
      {
        id: "want", label: "Ask what she would want, if nobody needed her", if: no({ visited: "drowned.three_days" }), once: true, approach: "honest",
        check: { skill: "insight", dc: 14, tags: ["truth", "holy", "charm", "mind"], adv: either({ flag: "drowned_motion" }, { flag: "drowned_choir_sang" }, { flag: "drowned_edda_stopped" }, { candor: 4 }) },
        success: { text: `She opens her mouth and nothing comes. She tries it again, like a key in an old door. "I should want to say something," says the Abbess at last. "I have not been able to find the place for it."`, do: [{ xp: 20 }, { approval: ["wren", 10] }], goto: "drowned.three_days" },
        fail: { text: `"What an expensive question," says Wren, and fills up your cup, which was full.` }
      },
      {
        id: "guilt", label: "Ask who told them all to stay for vespers", if: both({ flag: "drowned_promise" }, no({ visited: "drowned.three_days" })), once: true, approach: "pull",
        check: { skill: "intimidation", dc: 14, tags: ["mind", "fear", "truth", "shadow"] },
        success: { text: `You had the date and the hour from the minutes, and you guessed the rest. You watch it go in. The cup rattles once on its saucer and she holds it still with her other hand.`, do: [{ flag: "drowned_pulled_wren" }, { approval: ["wren", -10] }], goto: "drowned.three_days" },
        fail: { text: `"That was neatly done," says Wren. "Do they teach it, or does one pick it up?" She does not offer you any more tea.`, do: [{ approval: ["wren", -10] }] }
      },
      {
        id: "resolution", label: "Put the council's resolution on her desk", if: both({ flag: "drowned_motion" }, no({ visited: "drowned.three_days" })),
        text: `She reads it twice. "Eleven to two," she says. "I voted against. By proxy. Every year for seventy-one years I have asked Mr. Crake whether he was quite sure he was dead." She puts the paper down very straight on the desk. "Poor man."`,
        goto: "drowned.three_days"
      },
      {
        id: "leave", label: "Ask her for leave to go up to the bell", if: no({ flag: "drowned_wren_trust" }),
        text: `"No," says Wren, very pleasantly. "The stair is behind this chair, and I am in it."`
      },
      { id: "again", label: "Ask her about the third day again", if: { visited: "drowned.three_days" }, goto: "drowned.three_days" },
      { id: "back", label: "Thank her for the tea and go", goto: "drowned.green" }
    ]
  },

  {
    id: "drowned.three_days", region: "drowned", title: "Three Clear Days", backdrop: "chapel", mood: "sorrow", speaker: "wren",
    first: [{ flag: "drowned_promise" }],
    text: [
      `"The Water Board promised us three days," says Wren. "It was witnessed. The oathkeeper read it out himself, on the green, and very well. So on the second evening, when the wall began to make a noise, I told them there was time for vespers."`,
      `She picks up an altar cloth that is already folded, and unfolds it.`,
      `"Two hundred and fourteen people put down their bundles and came in and sat, because I had asked them to. I have been through the whole service, looking for the place where one says that."`,
      { if: { flag: "drowned_pulled_wren" }, text: `She says all this to the wall. She has worked out what you did, and she has answered anyway.` }
    ],
    choices: [
      {
        id: "true", label: "Say she believed a promise, and so did they", if: no({ flag: "drowned_wren_trust" }), once: true, approach: "honest",
        check: { skill: "persuasion", dc: 13, tags: ["truth", "holy", "heal", "music"], adv: { approval: ["wren", 10] } },
        success: { text: `"Yes," says Wren. "I did. I really did." She sounds as if she had been hoping somebody would check. Then she gets up out of her chair. Behind it, where it has always been, is the door to the belfry stair.`, do: [{ flag: "drowned_wren_trust" }, { approval: ["wren", 10] }, { xp: 20 }], goto: "drowned.belfry" },
        fail: { text: `"That is kind," says Wren. "I have had kind things said to me by experts." But she moves her chair. Behind it is the door to the belfry stair, and she does not stop you.`, goto: "drowned.belfry" }
      },
      {
        id: "fold", label: "Take the other end of the cloth and help her fold", if: no({ flag: "drowned_wren_trust" }),
        do: [{ flag: "drowned_wren_trust" }, { threat: 2 }, { approval: ["wren", 5] }],
        text: `You fold it. She unfolds the next one. There are a great many altar cloths in Saint Orrin's, and up in the world the evening gets on without you. When the last is done she moves her chair away from the belfry door.`,
        goto: "drowned.belfry"
      },
      {
        id: "absolve", label: "Hear it as a confession. It is your office", if: both({ cls: ["cleric", "paladin", "oathbinder"] }, no({ flag: "drowned_wren_trust" })), once: true, approach: "honest",
        check: { skill: "religion", dc: 12, tags: ["holy", "light", "truth"] },
        success: { text: `You ask her the old questions in the old order. She knows all the answers; she has only ever been on this side of the grille. At the end there is a pause where the words go, and you say them. She is a while getting up.`, do: [{ flag: "drowned_wren_trust" }, { approval: ["wren", 15] }, { xp: 25 }], goto: "drowned.belfry" },
        fail: { text: `You lose your place halfway through. She finds it for you, from memory, and you both have to stop for a moment because it is nearly funny. She moves her chair. The belfry door is behind it.`, goto: "drowned.belfry" }
      },
      {
        id: "oren", label: "Let Brother Oren answer her", if: both({ companion: "oren" }, no({ flag: "drowned_wren_trust" })),
        do: [{ flag: "drowned_wren_trust" }, { approval: ["oren", 5] }, { approval: ["wren", 10] }],
        text: `Oren gets down beside her, one bad knee at a time. "I've been certain in a pulpit too," he says. "I don't know what one does about it." They stay there. You read the hymn board with great attention. When she gets up, she leaves the belfry door open.`,
        goto: "drowned.belfry"
      },
      { id: "up", label: "Go up to the belfry", if: { flag: "drowned_wren_trust" }, goto: "drowned.belfry" },
      { id: "back", label: "Give her the room to herself", goto: "drowned.green" }
    ]
  },

  {
    id: "drowned.crypt", region: "drowned", title: "Under the Altar", backdrop: "crypt", mood: "eerie",
    text: [
      `The crypt was dug for forty and holds sixty. The last twenty have been filed upright. These are the other dead of Saint Orrin's, the ones who managed it before the flood, and nobody says their names at all. They look very well rested.`,
      `At the far end the bell rope comes down through a hole in the ceiling. A spider the size of a pony has been using it as a washing line. There are shirts on it. Two of the shirts have people in, and one of the people waves.`
    ],
    choices: [
      {
        id: "shelves", label: "Go along the wall, shoulder to shoulder with the dead", approach: "sneak",
        check: { skill: "stealth", dc: 14, tags: ["stealth", "shadow", "cold", "illusion"] },
        success: { text: `You stand very straight and move only when the bell does. For a while you are the twenty-first. Then you have the rope in your hands, and you are climbing.`, do: [{ xp: 20 }], goto: "drowned.belfry" },
        fail: { text: `The gentleman on your left falls over. He makes a good deal of noise for someone with so little left to make it with.`, goto: "drowned.crypt_fight" }
      },
      {
        id: "light", label: "Send a light off down the side passage", approach: "skill",
        check: { skill: "survival", dc: 13, tags: ["light", "fire", "beast", "nature", "illusion", "lightning"] },
        success: { text: `The spider goes after it with every sign of delight. You cut down a pilgrim, who is much obliged, and Tobias Quill, the ringer, who is so sorry, he is never usually late. He gives you a leg up onto his rope.`, do: [{ xp: 20 }], goto: "drowned.belfry" },
        fail: { text: `The light goes left. The spider looks at the light. Then it looks at who sent it.`, goto: "drowned.crypt_fight" }
      },
      { id: "cut", label: "Walk up the middle and cut your way to the rope", approach: "force", goto: "drowned.crypt_fight" },
      { id: "back", label: "Go back up to the service", goto: "drowned.vespers" }
    ]
  },

  {
    id: "drowned.crypt_fight", region: "drowned", title: "The Bell Rope", backdrop: "crypt", mood: "battle",
    text: [
      `The nearer of the two reaches you first, still half wrapped, apologising. "It's the arms," he says. "It does the arms." There are threads running from his wrists back up into the dark, and something up there is good at this.`,
      `Behind him the spider lets itself down off the ceiling one leg at a time. Ninety years of silt comes up to meet it.`
    ],
    combat: { enemies: ["silt_spider", "drowned_pilgrim"], win: "drowned.belfry", lose: "drowned.washed", flee: "drowned.vespers", intro: `"Do duck," says the pilgrim.` }
  },

  // ---------------------------------------------------------------- the bell

  {
    id: "drowned.belfry", region: "drowned", title: "The Bell", backdrop: "tower", mood: "eerie",
    first: [{ shard: ["drowned", "located"] }],
    text: [
      `The bell of Saint Orrin's is taller than you are. Where the clapper should be hangs a splinter of black glass as long as your arm. It swings, though nobody is on the rope.`,
      `Each time it touches the bronze, you are sorry. It does not say what for. And your brand, which has been a little out of time with your heart since the day you woke, falls into step with it.`,
      { if: { visited: "drowned.tide" }, text: `You had it down once. It has hung itself back up.` },
      { if: { flag: "drowned_wren_trust" }, text: `Wren has come up behind you with her sleeves rolled.` },
      { if: { has: "chapel_bell_clapper" }, text: `The bronze in your pack has begun to hum.` },
      { if: wet, text: `Below, in every street, people have stopped to look up.` },
      { if: dry, text: `Through the louvres there is daylight, and mud, and a hillside full of people holding boats.` }
    ],
    choices: [
      { id: "swap", label: "Try to hang the true clapper in its place", if: { has: "chapel_bell_clapper" }, goto: "drowned.dismissal" },
      { id: "ringout", label: "Ask Wren to ring them out with you", if: { flag: "drowned_wren_trust" }, goto: "drowned.names" },
      {
        id: "wrench", label: "Wrench the shard out of the bell", approach: "force",
        check: { skill: "athletics", dc: 14, tags: ["strength", "force", "cold", "lightning", "fire"] },
        success: { text: `You get both hands on it between strokes and hang your whole weight there. It comes off the hook with a sound like a held breath. For a moment you are ready and the lake is not.`, do: [{ cond: "blessed", turns: 3 }], goto: "drowned.tide" },
        fail: { text: `It swings you into the bronze, and then it comes off in your hands, and you are lying on your back under a very large bell, being sorry.`, do: [{ damage: "1d8", type: "thunder", text: "The bell rings you." }], goto: "drowned.tide" }
      },
      { id: "vestry", label: "Take the inside stair down to the vestry", if: wet, goto: "drowned.wren" },
      { id: "leave", label: "Leave it hanging and go back to the shore", goto: "drowned.arrive" }
    ]
  },

  {
    id: "drowned.dismissal", region: "drowned", title: "Something to Hold", backdrop: "tower", mood: "sorrow",
    text: [
      `The shard will not come off its hook for the clapper. It has been holding other people's grief for ninety years and has no idea how to be empty. You know how it feels about that. You were cut from the same piece.`,
      `It would let go for something of the same kind. You have very few. The best of them is a morning: cold mud, a crossroads, a girl standing over you with her head on one side, deciding that you were hers to look after.`,
      `You would still know that it happened. People could tell you.`
    ],
    choices: [
      {
        id: "give", label: "Give it the morning you woke",
        do: [
          { flag: "drowned_gave_morning" }, { item: "chapel_bell_clapper", qty: -1 }, { approval: ["tamsin", -10] }, { xp: 25 },
          { note: "You gave the bell of Saint Orrin's your memory of waking at the crossroads and being found by Tamsin. You know it happened only because people tell you." }
        ],
        text: `It goes out of you like a coat being taken at a door. The shard drops into your palm. You hang the old bronze, and pull, and the bell says what bells are for: that's all, mind the step, good night.`,
        goto: "drowned.voice"
      },
      { id: "keep", label: "Keep the morning. Take the shard by force", text: `You put the morning back where you keep it, and take hold of the glass with both hands.`, goto: "drowned.tide" },
      { id: "wait", label: "Step back from the bell", goto: "drowned.belfry" }
    ]
  },

  {
    id: "drowned.names", region: "drowned", title: "All of Them", backdrop: "tower", mood: "sorrow", speaker: "wren",
    text: [
      `Wren takes the rope. "It wants saying right through," she says. "Every one. And somebody has to hear it."`,
      `They are already on the stair. Two hundred and fourteen people, one at a time, hats in their hands, come up to tell you what they were in the middle of. Bread. A letter. An argument about a goat, which he would like it known that he was winning.`,
      `It will take all night, and it is not going to be the kind of listening that leaves you as you were.`
    ],
    choices: [
      {
        id: "hear", label: "Hear every one of them to the end",
        do: [
          { flag: "drowned_heard_all" }, { threat: 6 }, { damage: "2d6", type: "shadow", text: "Two hundred and fourteen evenings go through you." }, { cond: "weakened", turns: 2 },
          { xp: 30 }, { candor: 1 }, { approval: ["wren", 10] },
          { note: "You stood in the bell loft all night and heard what each of the 214 drowned of Saint Orrin's was in the middle of." }
        ],
        text: `Around the ninetieth you stop being able to feel your hands. You do not sit down. Mr. Crake is the last, and says he was only on his way to bed. Then Wren lets go the rope, and the shard slides out of the bell into your palm as though it had been waiting to be asked.`,
        goto: "drowned.voice"
      },
      {
        id: "nod", label: "Nod in the right places and spare yourself", approach: "pull",
        check: { skill: "deception", dc: 14, tags: ["illusion", "charm", "mind"] },
        success: { text: `You have a very good listening face. By the fortieth you are somewhere else entirely, resting, and the face goes on without you. They go away comforted. The shard comes down into your hand. You wish it had been harder.`, do: [{ flag: "drowned_nodded" }, { threat: 2 }], goto: "drowned.voice" },
        fail: { text: `A woman stops in the middle of her sentence. "You're not here," she says, with interest. All the way down the stair, people begin to turn round. The bell swings by itself.`, goto: "drowned.tide" }
      },
      { id: "wait", label: "Tell her you are not ready", text: `"No," says Wren. "I have been saying so for ninety years." She does not say it unkindly. She sends them all back down.`, goto: "drowned.belfry" }
    ]
  },

  {
    id: "drowned.tide", region: "drowned", title: "The Grief Tide", backdrop: "tower", mood: "battle",
    text: [
      `The shard is in your hands and nothing is holding the grief. It comes up the tower stair all at once.`,
      `It has no face. It has ninety years of evenings in it, lamp smoke and wet wool and supper going cold on the hill, and it is not even angry. It only wants to be where the shard is. It would like you to stay as well. It has kept you a place.`
    ],
    combat: { enemies: ["grief_tide"], win: "drowned.voice", lose: "drowned.washed", flee: "drowned.arrive", intro: `Every name ever said over this water is said again, to you.` }
  },

  {
    id: "drowned.voice", region: "drowned", title: "The Witness", backdrop: "tower", mood: "eerie", speaker: "vaelor",
    text: [
      `The bell is still. The brand on your chest speaks, in the voice of a man who would have knocked if there were a door.`,
      `"Forgive me. I was the witness," says Vaelor. "They were promised three days. I read it out to them on the green, and they were given two. Two hundred and fourteen people sat down to vespers because my name was at the bottom of the page."`,
      `He is quiet for a little. "I should like there to be a world in which she was right to wait. That is all I have ever been trying to build."`,
      { if: { flag: "drowned_broke_word" }, text: `"You broke your word to a drowned boy, about a kettle. I felt it go. I expect it was kindly meant. It generally is."` }
    ],
    choices: [
      {
        id: "knew", label: "Ask if he knew the water would come early",
        do: [{ flag: "met_vaelor" }, { flag: "knows_maker" }, { note: "Vaelor witnessed the promise that drowned Saint Orrin's. He says he made you because of that evening." }],
        text: `"I was asked to witness the promise," he says at last. "Nobody asked me to witness the sluice. I knew the engineer. I knew what he was like." The brand misses a beat. "I made you because of that evening. I thought that somebody ought to be incapable of it."`,
        goto: "drowned.shard"
      },
      {
        id: "share", label: "Tell him the Abbess has been carrying his half",
        do: [{ flag: "met_vaelor" }, { candor: 1 }],
        text: `"Yes," says Vaelor. He does not say anything more. He does not go, either, and it is some time before you are alone in there.`,
        goto: "drowned.shard"
      },
      {
        id: "busy", label: "Tell him you are in the middle of something",
        do: [{ flag: "met_vaelor" }],
        text: `"Of course," says the Arch-Lich. "Do take your time." He means it. You find that you would have preferred a threat.`,
        goto: "drowned.shard"
      }
    ]
  },

  {
    id: "drowned.shard", region: "drowned", title: "What They Would Like", backdrop: "tower", mood: "sorrow",
    text: [
      `The bell loft is full. Wren stands at the front with her hands folded. Mr. Crake has brought his pillow. Hob Tallis has brought his trowel, and Miss Fenn has brought the marking.`,
      { if: { flag: "drowned_proof" }, text: `The smith's widow has brought nothing at all. She stands with her hands loose, near the door.` },
      { if: { flag: "drowned_nodded" }, text: `Several of them thank you for listening. You let them.` },
      `The shard weighs almost nothing. If you broke it they would go, all of them, finished or not. If you kept it they would come along with you, and so would what it can do. Or it might be talked to. It is a piece of a promise, after all.`,
      `They do not agree. They have had ninety years to, and they are looking at you.`
    ],
    choices: [
      { id: "break", label: "Break it, and let all of them go", goto: "drowned.end_break" },
      { id: "keep", label: "Keep it, and carry them with you", goto: "drowned.end_keep" },
      {
        id: "terms", label: "Ask each of them, and write down the answers", approach: "honest",
        check: { skill: "persuasion", dc: 14, tags: ["truth", "holy", "music", "lore", "charm"], adv: either({ flag: "drowned_heard_all" }, { flag: "drowned_motion" }, { flag: "drowned_edda_stopped" }) },
        success: { text: `It takes until the candles are down to the pewter. Nobody gets everything. When you read it back to them, there is a silence of the kind you get when a chair turns out to have four even legs.`, do: [{ flag: "drowned_fair_terms" }, { flag: "wren_released" }, { xp: 20 }], goto: "drowned.end_terms" },
        fail: { text: `By midnight the page is mostly crossings out. Somebody has raised the bench. In the end they sign because they are tired, and you write in the last clause yourself, and nobody quite likes it.`, do: [{ strings: 1 }, { threat: 3 }], goto: "drowned.end_terms" }
      }
    ]
  },

  // ---------------------------------------------------------------- endings

  {
    id: "drowned.end_break", region: "drowned", title: "That Is All", backdrop: "tower", mood: "sorrow",
    first: [
      { shard: ["drowned", "destroyed"] }, { flag: "wren_released" }, { item: "candle_of_orrin", qty: 1 }, { xp: 30 }, { approval: ["wren", 5] },
      { quest: ["drowned", "completed", "The Vigil at Saint Orrin's", "You broke the Drowned Shard. The dead have gone, including the ones who were busy."] },
      { note: "You broke the Drowned Shard. All 214 dead of Saint Orrin's went at once. Hob Tallis had not finished his stair." },
      { if: both({ flag: "drowned_corin_met" }, no({ flag: "drowned_kettle_done" })), do: [{ flag: "drowned_kettle_done" }, { quest: ["drowned_kettle", "completed", "The Kettle", "There is one knot left in the bow line. Nobody is going to undo it."] }] }
    ],
    text: [
      `Hob Tallis lends you the hammer. He does it as he would for anybody.`,
      `The shard goes like ice on a bucket. The lamps go out street by street, from the bottom of the hill to the top. Mr. Crake has got his shoes off. Miss Fenn says, "Page sixty," and is not there to hear them turn to it. Hob looks at the hammer in your hand, and seems about to ask for it back.`,
      `Wren is the last. She has found the place. "That is all," she tells the empty pews. "Go home."`,
      { if: wet, text: `On the sill, under eighty feet of lake, one candle is still burning. Somebody lit it for a person who was late to dinner. You take it with you.` },
      { if: dry, text: `On the sill, in the daylight, one candle is still burning. Somebody lit it for a person who was late to dinner. You take it with you.` }
    ],
    choices: [
      { id: "village", label: "Go up and tell the families", goto: "drowned.after_village" },
      { id: "stair", label: "Go up by way of Hob's stair", goto: "drowned.after_lake" }
    ]
  },

  {
    id: "drowned.end_keep", region: "drowned", title: "The Congregation Moves", backdrop: "tower", mood: "eerie",
    first: [
      { shard: ["drowned", "claimed"] }, { item: "drowned_shard", qty: 1 }, { xp: 30 }, { approval: ["wren", -20] }, { strings: 1 },
      { quest: ["drowned", "completed", "The Vigil at Saint Orrin's", "You kept the Drowned Shard. Two hundred and fourteen people have come with you, and one of them is taking minutes."] },
      { note: "You carry the Drowned Shard, and with it the 214 dead of Saint Orrin's. They can hear you. Abbess Wren is among them and is disappointed." }
    ],
    text: [
      `You close your hand. It does not hurt. You feel that it ought to.`,
      `Nobody vanishes. They turn, all together, and look at you the way they used to look at the bell. Then the loft is empty, and the streets are empty, and somewhere behind your breastbone a man clears his throat and asks if there is any other business.`,
      `"You will have to be kinder than the lake was," says Wren, very close. "It never needed to sleep."`,
      `You feel stronger than you have since you woke. You had been hoping you would not.`
    ],
    choices: [
      { id: "village", label: "Go up and face the families", goto: "drowned.after_village" },
      { id: "shore", label: "Walk out through the empty town", goto: "drowned.after_lake" }
    ]
  },

  {
    id: "drowned.end_terms", region: "drowned", title: "One Page, Signed", backdrop: "tower", mood: "calm",
    first: [
      { shard: ["drowned", "bargained"] }, { item: "candle_of_orrin", qty: 1 }, { xp: 30 }, { approval: ["wren", 10] },
      { quest: ["drowned", "completed", "The Vigil at Saint Orrin's", "The Drowned Shard hangs in the bell on terms. The tired may sleep, the busy may stay, and you are the witness."] },
      { note: "You witnessed a bargain at Saint Orrin's: the bell rings one night a year, and the shard stays whole in it. If the terms fail, your name is at the bottom." },
      { if: both({ flag: "drowned_corin_met" }, no({ flag: "drowned_kettle_done" })), do: [{ flag: "drowned_kettle_done" }, { quest: ["drowned_kettle", "completed", "The Kettle", "One night a year they can have it out in person."] }] }
    ],
    text: [
      `The tired may sleep, tonight and for good. The ones who are not done may stay until they are. The bell will ring one night a year. On that night the living may come, and on every other they are to stay at home and have evenings.`,
      `The shard goes back up in the bell, whole. That is the price, and everyone can see it hanging there. All that stops it beginning again is a page with your name on the line marked WITNESS.`,
      { if: { flag: "drowned_fair_terms" }, text: `Wren gives the rota to Miss Fenn, and her candle to you. Then she goes to bed.` },
      { if: no({ flag: "drowned_fair_terms" }), text: `Wren gives you her candle. She is staying. Somebody has to mind the bell, she says, and she knows where everything is.` },
      `Far off, in your chest, somebody is touched.`
    ],
    choices: [
      { id: "village", label: "Take a copy up to the families", goto: "drowned.after_village" },
      { id: "stair", label: "Go up by way of Hob's stair", goto: "drowned.after_lake" }
    ]
  },

  {
    id: "drowned.after_village", region: "drowned", title: "Evenings", backdrop: "town", mood: "calm",
    text: [
      // destroyed
      { if: both(broke, wet, { flag: "drowned_edda_stopped" }), text: `Edda Lisle died the night the bell stopped, at home, in the good chair. She was a hundred and nine and a good deal overdue. There is a knot in the rope by her door. Nobody has undone it.` },
      { if: both(broke, wet, no({ flag: "drowned_edda_stopped" })), text: `Edda Lisle died the night the bell stopped, out in her boat, with the oars shipped. She was a hundred and nine. When they towed her in there was a knot in the bow line. Nobody has undone it.` },
      { if: both(broke, dry), text: `Edda Lisle died the night the bell stopped, at the table in Tanner's Row, across from an empty chair pushed back as if someone had just got up. She was a hundred and nine. There is a knot in the rope on the table. Nobody has undone it.` },
      { if: broke, text: `Joss Pell read the Roll through once more, in daylight, sitting down. Then he shut it and asked the room what time people generally eat.` },
      // claimed
      { if: both(kept, wet, no({ flag: "drowned_tied_knot" }), { flag: "drowned_edda_stopped" }), text: `Edda Lisle had stopped going out. She has started again. She could leave him be while he was there to be left.` },
      { if: both(kept, wet, no({ flag: "drowned_tied_knot" }), no({ flag: "drowned_edda_stopped" })), text: `Edda Lisle goes out every night. She gets no older, and no nearer to stopping.` },
      { if: both(kept, dry, no({ flag: "drowned_tied_knot" })), text: `Edda Lisle has moved into Tanner's Row. She lays two places and clears two places. She gets no older.` },
      { if: both(kept, no({ flag: "drowned_tied_knot" })), text: `Her rope is always clean now. She sits with the fork in her lap and nothing to use it on. Behind your breastbone a young man says: left over, double it back, tuck it twice. He asks if you have a minute.` },
      { if: both(kept, { flag: "drowned_tied_knot" }), text: `There is a light in Edda Lisle's window. The rope hangs on the back of her door with the knot still in it. Behind your breastbone a young man keeps thanking you. You have asked him to stop.` },
      { if: kept, text: `Joss Pell tells everyone that the silence is a test. Bryn has asked him who is marking it. She has not left. Somebody has to sit with him.` },
      // bargained
      { if: terms, text: `Edda Lisle is at home with the door open. She has bought a kettle. She keeps it where she can glare at it.` },
      { if: both(terms, { flag: "drowned_edda_lied" }), text: `She has had it from Corin that he wanted something the whole time. She would like a word with you.` },
      { if: terms, text: `Joss Pell has been given his evenings and has no idea where they go. He has tried whittling. He shows you the result, and you both look at it.` },
      { if: both(terms, { flag: "drowned_unburied_named" }), text: `There is a new page in the Roll. Sixteen names, in pencil, with a note to check how Small Anselm liked it spelled.` },
      // Bryn, when she leaves
      { if: both(no(kept), { flag: "drowned_pulled_bryn" }), text: `Bryn has gone to Ashveil. She left you a note. THE OVENS ARE JUST LIKE YOU SAID, it reads. YOU COULD HAVE ASKED ME.` },
      { if: both(broke, no({ flag: "drowned_pulled_bryn" })), text: `Bryn has gone to be a baker. She left all nine names behind, on the shelf, dusted.` },
      { if: both(terms, no({ flag: "drowned_pulled_bryn" })), text: `Bryn is packed for Ashveil. She is giving back eight of the names. The ninth she is keeping, because this time she picked it.` },
      { if: both(resolved, { flag: "drowned_stole_clapper" }), text: `The Pells have bought an anchor. They have sent you the bill.` },
      { if: both(broke, { flag: "drowned_on_roll" }), text: `On the last page of the Roll your name has a line through it, and beside that, politely: NOT DEAD.` }
    ],
    choices: [
      {
        id: "tie", label: "Tie the knot in her rope, for him", if: both(kept, no({ flag: "drowned_tied_knot" })),
        do: [
          { flag: "drowned_tied_knot" }, { xp: 15 },
          { if: { flag: "drowned_corin_met" }, do: [{ flag: "drowned_kettle_done" }, { quest: ["drowned_kettle", "completed", "The Kettle", "You tied the knot for him. She left it in."] }] }
        ],
        text: `You tie it as he tells you. In the morning Edda looks at the rope, and then at you, for some time. She does not undo it. She takes the fork indoors and has her breakfast with it.`
      },
      {
        id: "navvies", label: "Go up to the wall and read out sixteen names", if: { flag: "drowned_owed_navvies" }, once: true,
        do: [{ strings: -1 }, { xp: 15 }, { unflag: "drowned_owed_navvies" }],
        text: `You promised them somebody. It takes an hour to find the pay book and two minutes to read it. You do Small Anselm twice, in case he was talking. A little warm air comes up through the grating.`
      },
      { id: "shore", label: "Go down to the shore", goto: "drowned.after_lake" },
      { id: "sign", label: "Walk up to the signpost", goto: "drowned.arrive" },
      { id: "leave", label: "Take the road back to Ashveil", goto: "hub.square" }
    ]
  },

  {
    id: "drowned.after_lake", region: "drowned", title: "The Top Step", backdrop: "lake", mood: "calm",
    text: [
      { if: both(broke, wet), text: `The town is still down there, as a town would be. Nothing moves in it but fish.` },
      { if: broke, text: `Hob Tallis's stair climbs up out of Saint Orrin's and stops short of the old waterline. His trowel is on the top step, laid square, as you leave a thing for the morning.` },
      { if: kept, text: `Hob Tallis's stair stops where he left it. "If you could just," says a mason behind your breastbone. "The top one. It wants pointing." You tell him you have to be somewhere. "No, no," says Hob. "You get on."` },
      { if: both(kept, wet), text: `There is no light in the water. You had not known how much of the evening it was doing.` },
      { if: both(terms, wet), text: `The chisel is still going. Hob reckons he will be up by the time the boats next come, and then he expects he will go back down and see about a handrail. The lamp in Mr. Crake's window is out. His shoes are on the step, side by side.` },
      { if: both(terms, dry), text: `Hob's stair stands in the open air, climbing out of a field toward nothing at all. He is delighted. He says it is a view. The lamp in Mr. Crake's window is out, and his shoes are on the step, side by side.` },
      { if: both(resolved, wet, { flag: "drowned_step" }), text: `Your mark is on the underside of one of the steps. Nobody will ever see it.` },
      { if: dry, text: `The lake bed is turning green at the edges. Upper Orrin has no fish, no ferry and no reason to face this way. Some of the houses have started knocking windows through on the other side.` },
      { if: both(dry, { flag: "drowned_three_days" }), text: `Below the dam the mill road is gone, and two farmhouses stand in mud to the sills. You gave them three days and they took all three. Everyone who lived there is alive to complain about it.` },
      { if: both(dry, no({ flag: "drowned_three_days" })), text: `Below the dam the mill road is gone, and so is a barn. Nobody died, which was luck. An old man who was fetched down off his own roof would like to know who gave the order.` }
    ],
    choices: [
      {
        id: "step", label: "Set one more step on the top of the stair", if: no(terms), once: true, approach: "skill",
        check: { skill: "athletics", dc: 12, tags: ["strength", "craft"], adv: { flag: "drowned_step" } },
        success: { text: `It is not your stair, and it will not be finished tonight. It goes down square all the same. You put a chalk mark on the underside. HOB, it says.`, do: [{ xp: 15 }] },
        fail: { text: `It goes down crooked. You stand on it, and it rocks, and you stand there rocking for rather longer than you need to.` }
      },
      { id: "village", label: "Walk up through the village", goto: "drowned.after_village" },
      { id: "leave", label: "Take the road back to Ashveil", goto: "hub.square" }
    ]
  },

  // ---------------------------------------------------------------- the dam

  {
    id: "drowned.sluice", region: "drowned", title: "The Sluice House", backdrop: "tower", mood: "tense",
    text: [
      `The Water Board built its dam to last four hundred years and its sluice house to last one inspection. Inside are a wheel as wide as a cart, an oil can, and a framed notice about boots.`,
      { if: no({ flag: "drowned_unburied_done" }), text: `Under the notice hangs a pay book nobody ever collected. Under the floor grating there is black water, and men's voices, low, quarrelling about cards the way you do at the end of a shift.` },
      { if: { flag: "drowned_unburied_done" }, text: `Under the floor grating there is black water and nobody quarrelling. The wheel has a shine on it, as if a number of hands had only just let go.` },
      `Turn the wheel, and the lake would go out through the wall. It would take a night. The whole valley would be left standing in the air, for everyone to look at.`
    ],
    choices: [
      {
        id: "book", label: "Read the pay book", if: both(no({ flag: "drowned_paybook" }), no({ flag: "drowned_unburied_done" })), once: true, approach: "skill",
        check: { skill: "investigation", dc: 12, tags: ["lore", "light", "truth", "craft"], adv: { companion: "isolde" } },
        success: { text: `Sixteen labourers, signed for with crosses. Somebody kind has pencilled in the names. Big Anselm. Small Anselm. Peter Who Sings. They were camped under the wall the night it opened. In the last column, against each: "Kin not known." They are not on the Roll. Nobody has ever rowed out for them.`, do: [{ flag: "drowned_paybook" }, { xp: 15 }] },
        fail: { text: `The damp has made it one solid page. You can read the cover. PAYMENT ON FRIDAYS, it says.` }
      },
      {
        id: "look", label: "Look over the wall at the dry side", once: true,
        text: `Straight down, and then a mill road, two farms, and a ford with geese in it. There is a lamp in one of the farmhouse windows. If the lake went anywhere, it would go there first.`
      },
      { id: "wheel", label: "Put your shoulder to the wheel", if: no({ flag: "drowned_unburied_done" }), approach: "force", goto: "drowned.unburied" },
      { id: "wheel2", label: "Go to the wheel", if: { flag: "drowned_unburied_done" }, goto: "drowned.wheel" },
      { id: "back", label: "Climb back down to the village", goto: "drowned.arrive" }
    ]
  },

  {
    id: "drowned.unburied", region: "drowned", title: "The Ones Nobody Rows For", backdrop: "tower", mood: "eerie",
    text: [
      `The wheel goes round a quarter turn and stops. Sixteen men have hold of the other side of it.`,
      `They come up through the grating all together, grown into one another like roots in a pot, in what is left of their Friday shirts. "Who's it for?" says one of the mouths. "Is it for us?"`,
      { if: { flag: "drowned_paybook" }, text: `Kin not known, the book said, sixteen times. Eleven of them are wearing wedding rings.` },
      `They have listened to two hundred and fourteen names a night for ninety years. That is a long time to sit through other people's post.`,
      { if: { companion: "isolde" }, text: `"Day labour," says Isolde Karn, very quietly. "Of course nobody wrote."` }
    ],
    choices: [
      {
        id: "read", label: "Read them the pay book, every name", if: { flag: "drowned_paybook" }, approach: "honest",
        check: { skill: "performance", dc: 13, tags: ["truth", "holy", "music", "light"], adv: { companion: "isolde" } },
        success: {
          text: `At each name one of them comes loose, and stands there, and is somebody. Each one shakes your hand and leaves in it the cold he died of. Small Anselm is last. "That's me," he keeps saying. "That's me." By the end you cannot feel your arm to the shoulder, and the wheel is free.`,
          do: [{ flag: "drowned_unburied_done" }, { flag: "drowned_unburied_named" }, { damage: "3d6", type: "cold", text: "Sixteen handshakes." }, { xp: 30 }, { note: "You read out the names of the sixteen labourers who drowned under the dam at Saint Orrin's. Nobody had done that before." }],
          goto: "drowned.wheel"
        },
        fail: { text: `You read "Small Anselm" and Big Anselm answers. Somebody laughs, and somebody hits him, and since they are all one body it does not stop there.`, goto: "drowned.unburied_fight" }
      },
      {
        id: "promise", label: "Promise them that somebody will row out", approach: "pull",
        check: { skill: "deception", dc: 14, tags: ["charm", "mind", "holy"] },
        success: {
          text: `You are good at this. You give them lamps on the water, a boat apiece. "On Fridays?" says one of the mouths. On Fridays, you say. They let go of the wheel, and go down smiling, to wait.`,
          do: [{ flag: "drowned_unburied_done" }, { flag: "drowned_owed_navvies" }, { note: "You promised the sixteen under the dam that somebody would row out for them. You had nobody in mind." }],
          goto: "drowned.wheel"
        },
        fail: { text: `"We've had promises," says one of the mouths. "We were camped right under one."`, goto: "drowned.unburied_fight" }
      },
      { id: "fight", label: "Fight them for the wheel", approach: "force", goto: "drowned.unburied_fight" },
      { id: "back", label: "Let go of the wheel and leave", text: `"No," says one of the mouths, not very surprised. "It never is." They sink back through the grating and somebody deals the cards.`, goto: "drowned.arrive" }
    ]
  },

  {
    id: "drowned.unburied_fight", region: "drowned", title: "The Unburied", backdrop: "tower", mood: "battle",
    text: [
      `They built the wall, and it has made them strong. Thirty-two arms get hold of whatever is nearest: a pick, a chain, the framed notice about boots.`,
      `Nothing they do is cruel. They work, that is all, steadily and together, like men who have been told that they can go home when it is finished. What they mean to finish is you.`
    ],
    combat: { enemies: ["the_unburied"], win: "drowned.wheel", lose: "drowned.washed", flee: "drowned.arrive", intro: `"Is he on the list?" says one of the mouths. "No? Nor us."` }
  },

  {
    id: "drowned.wheel", region: "drowned", title: "Notice", backdrop: "tower", mood: "tense",
    first: [{ flag: "drowned_unburied_done" }],
    text: [
      `The wheel turns for one hand now. You can feel the whole weight of the lake on the far side of it, leaning, ready.`,
      `On the dry side, straight down, are the mill road and the two farms. Somebody is calling geese in for the night. Nobody has told them anything.`,
      { if: { flag: "drowned_promise" }, text: `Three clear days, the Board said, last time, and came up here on the second evening. You are standing about where that man must have stood.` }
    ],
    choices: [
      {
        id: "notice", label: "Give the farms three clear days, and keep to it",
        do: [{ flag: "drowned_three_days" }, { flag: "lake_drained" }, { threat: 8 }, { xp: 25 }, { candor: 1 }, { note: "You gave the farms below the dam three days' notice before you drained the lake, and you kept to it, though you could not afford the time." }],
        text: `You go down and knock on doors. They ask what your word is worth, and you say you don't know, it is new. For three days you sit on the wall and watch the moon change colour. On the evening of the third, when the last cart is over the ford, you open the sluice.`,
        goto: "drowned.mud"
      },
      {
        id: "now", label: "Open it now. There is no time for three days",
        do: [{ flag: "lake_drained" }, { note: "You opened the sluice at Saint Orrin's without warning the farms below the dam." }],
        text: `You shout. You do shout. It is a long way down, and the water makes more noise than you do. The lamp in the farmhouse window goes very suddenly out.`,
        goto: "drowned.mud"
      },
      { id: "leave", label: "Leave the lake where it is", goto: "drowned.arrive" }
    ]
  },

  {
    id: "drowned.mud", region: "drowned", title: "Low Water", backdrop: "dawn", mood: "wonder",
    first: [
      { if: both({ flag: "drowned_corin_met" }, no({ flag: "drowned_kettle_done" })), do: [{ flag: "drowned_kettle_done" }, { quest: ["drowned_kettle", "completed", "The Kettle", "You let the water out, and she went down and knocked."] }] }
    ],
    text: [
      `The lake takes a night to leave and is untidy about it. In the morning Saint Orrin's stands in the sun with fish in its gutters. The dead have come out onto their doorsteps to squint. They had forgotten that the light comes from one side.`,
      { if: { flag: "drowned_edda_stopped" }, text: `Edda Lisle is the first across the waterline. She walks down to Tanner's Row in her good boots and knocks. Whatever is said on that doorstep, it starts with the word "kettle."` },
      { if: no({ flag: "drowned_edda_stopped" }), text: `A very old woman is the first across the waterline. She walks down to Tanner's Row in her good boots, with a length of rope over her arm, and knocks.` },
      `Abbess Wren is sweeping mud off the chapel steps, since somebody ought to. "Well," she says to you. "You might have knocked."`
    ],
    choices: [
      {
        id: "sorry", label: "Tell her you are sorry about the lake", if: no({ flag: "drowned_wren_trust" }), once: true, approach: "honest",
        check: { skill: "persuasion", dc: 13, tags: ["truth", "holy", "charm"], adv: { flag: "drowned_three_days" } },
        success: { text: `"Are you?" says Wren, and has a proper look at you. "I believe you are. It had got rather dark." She leans the broom on the door and takes out the belfry key. "Three days, they promised us, and I told everyone to wait. I should like to be there when it is settled."`, do: [{ flag: "drowned_wren_trust" }, { flag: "drowned_promise" }, { approval: ["wren", 10] }, { xp: 15 }] },
        fail: { text: `"I'm sure," says Wren, sweeping. The mud goes down the steps, one step at a time.` }
      },
      {
        id: "watch", label: "Stay and watch the families find their doors", once: true, do: [{ xp: 10 }],
        text: `They stand in the street with numbers on bits of paper. Joss Pell finds a man on a step with enormous boots, and looks at the boots, and holds out his hand. Neither of them has the least idea what to say. It is a great deal smaller, somebody whispers, than they had been told.`
      },
      { id: "chapel", label: "Go in, and up to the bell", goto: "drowned.belfry" },
      { id: "back", label: "Walk back up to the old waterline", goto: "drowned.arrive" }
    ]
  },

  {
    id: "drowned.washed", region: "drowned", title: "Edda's Boathook", backdrop: "lake", mood: "calm", speaker: "edda",
    enter: [{ heal: "2d6" }],
    text: [
      { if: wet, text: `You come to on shingle with a boathook through your collar. Edda Lisle, who is a hundred and nine, is on the other end of it.` },
      { if: dry, text: `You come to on dry grass above the waterline with a boathook through your collar. Edda Lisle, who is a hundred and nine, has dragged you there.` },
      `"Fourth this year," she says. "Two of them were sheep."`,
      `She has rolled you in a sail, and she feeds you something hot out of a mug without a handle. She boiled it in a saucepan. There does not seem to be a kettle. "It puts back what isn't its own," says Edda. "You want to be careful it goes on thinking so."`
    ],
    choices: [
      { id: "rest", label: "Stay in the sail until you stop shaking", do: [{ rest: "short" }], text: `She does not talk, and neither do you. It is the best hour you have had in some days.`, goto: "drowned.arrive" },
      { id: "walk", label: "Walk back along the jetty with her", if: wet, goto: "drowned.jetty" },
      { id: "up", label: "Thank her, and get up", goto: "drowned.arrive" }
    ]
  }
];
