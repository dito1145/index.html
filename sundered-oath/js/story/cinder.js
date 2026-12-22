// Emberfall foundry and the Cinder Shard: a strike, a furnace nobody feeds, and the question of who is holding the other end.
// Local flags are prefixed cinder_. Shared flags set here: isolde_ally, foundry_burned, knows_maker.

const flag = (f) => ({ flag: f });
const not = (c) => ({ not: c });
const all = (...c) => ({ all: c });
const any = (...c) => ({ any: c });

const RESOLVED = { shard: ["cinder", "resolved"] };
const DESTROYED = { shard: ["cinder", "destroyed"] };
const CLAIMED = { shard: ["cinder", "claimed"] };
const BARGAINED = { shard: ["cinder", "bargained"] };
const BURNED = flag("foundry_burned");
const STANDING = not(BURNED);

const IN = flag("cinder_in"); // the strikers have let him through the gate
const TRUST = flag("cinder_trust"); // Isolde will take him to the furnace
const FED = flag("cinder_fed"); // the shard has had a good meal
const OPEN = flag("cinder_open"); // the shard is loose and his to decide about
const BUSY = all(not(RESOLVED), not(OPEN));
const VAST_COMING = flag("cinder_vast_coming");
const TERMS = any(flag("cinder_terms"), all(flag("cinder_deal"), not(flag("cinder_vast_dead"))));
const FAKE_KIN = any(flag("cinder_lied"), flag("cinder_tam_cap"));
const RESPECT = all({ approval: ["isolde", 12] }, not(flag("cinder_bought")));

const quest = (status, note) => ({ quest: ["cinder", status, "The Cinder Shard", note] });

export default [
  // ------------------------------------------------------------------ the town
  {
    id: "cinder.arrive", region: "cinder", title: "Emberfall", backdrop: "foundry", mood: "tense",
    text: [
      { if: not(RESOLVED), text: `Emberfall is a foundry with a town attached. Today the foundry is silent, and a woman stands on her step looking at a line of washing. It has dried white. She does not seem to trust it.` },
      { if: not(RESOLVED), text: `The chalk on the works gate says 9 DAYS SINCE. Nobody has finished the sentence.` },
      { if: BUSY, text: `Of the four chimneys, three are cold. The one marked 3 smokes steadily, though you can see from here that no one is feeding it. The brand on your chest finds its rhythm and falls into step.` },
      { if: all(OPEN, not(RESOLVED)), text: `Number Three has stopped smoking. People keep glancing at it, and then at you. You left something lying in there.` },

      { if: all(RESOLVED, BURNED), text: `Emberfall is four chimneys and no foundry. The hall is a row of brick arches with sky in them. People pick through it with tongs and hit each piece of iron to hear whether it is still good. The sound carries a long way.` },
      { if: all(DESTROYED, BURNED), text: `Nobody looks angry. They look like people who have been woken in the wrong house.` },
      { if: all(CLAIMED, BURNED), text: `When you pass, the embers under the brick turn over and glow. People see that, and see you, and keep their voices ordinary.` },
      { if: all(BARGAINED, BURNED), text: `There is a queue at the old bread oven on the Row, where Number Three's fire lives now. It is grievance day. Several people have brought notes.` },

      { if: all(DESTROYED, STANDING), text: `All four chimneys are cold. The washing is white, and nobody admires it any more. On the gate the chalk has been wiped and replaced with arithmetic: flour, coal, days.` },
      { if: all(DESTROYED, STANDING), text: `A man on a ladder is fitting a new damper to Number Three, in case there is ever another fire to go with it.` },
      { if: all(CLAIMED, STANDING), text: `Two chimneys are smoking, on coal, at coal prices. The strike ended the night you left with the thing in your chest. People remembered all at once that they were cold.` },
      { if: all(CLAIMED, STANDING), text: `The stoker at the gate wishes you good morning and moves her children to the other side of the lane.` },
      { if: all(BARGAINED, STANDING), text: `Number Three is smoking, pale and steady, with no coal under it. The chalk on the gate says 0 DAYS SINCE, and beneath that, in Isolde Karn's square hand: SINCE WHAT? COME IN AND TELL IT. THURSDAYS.` },
      { if: all(BARGAINED, STANDING), text: `There is a queue. Ottiline Marsh, who owns the place, is fourth in it. She has brought a folding chair.` },
    ],
    first: [quest("active", "Emberfall foundry has stopped. One furnace is still burning, and nobody is feeding it.")],
    choices: [
      { id: "gate", label: "Go up to the works gate", if: all(not(RESOLVED), not(IN)), goto: "cinder.picket" },
      { id: "yard", label: "Go in through the works gate", if: all(not(RESOLVED), IN), goto: "cinder.yard" },
      { id: "hill", label: "Climb the hill to the counting house", if: all(BUSY, not(IN)), goto: "cinder.counting_lane" },
      { id: "row", label: "Call on the woman with the white washing", if: BUSY, goto: "cinder.row" },
      { id: "isolde", label: "Look for Isolde Karn", if: all(RESOLVED, not({ companion: "isolde" })), goto: "cinder.after_isolde" },
      { id: "works", label: "See what has become of the works", if: RESOLVED, goto: "cinder.after_works" },
      { id: "slag", label: "Walk out along the slag road", goto: "cinder.slag_road" },
      { id: "leave", label: "Take the road back to Ashveil", goto: "hub.square" },
    ],
  },

  {
    id: "cinder.picket", region: "cinder", title: "The Works Gate", backdrop: "foundry", mood: "tense", speaker: "dunstan",
    text: [
      `The gate is barricaded with tables, a wardrobe and a piano. On top of it all, on the piano stool, sits Dunstan Pell, who is nineteen, brave, and grey with hunger. He has a clipboard. He is keeping a list of who comes in.`,
      `"Two columns," he says. "Ours and Theirs. There was one for Other, but that was only the hinge man, and he's up the hill." He looks hopeful. "I've written a song about it. There's a verse for every demand."`,
      { if: { species: ["gearwright", "stoneborn", "wakened"] }, text: `He studies what you are made of, and asks, with real interest, what hours they had you on.` },
    ],
    choices: [
      {
        id: "true", label: "Say you came for what burns in Number Three", approach: "honest",
        check: { skill: "persuasion", dc: 12, tags: ["truth"] },
        success: { text: `"Huh," says Dunstan. He rules a third column, writes your name in it, and after some thought heads it Honest, Possibly.`, do: [flag("cinder_in"), { xp: 10 }, { approval: ["isolde", 3] }], goto: "cinder.floor" },
        fail: { text: `"Nobody comes here for Three," he says, and walks you to the forewoman with a hand on your collar. It is quite a polite hand.`, do: [flag("cinder_in"), { approval: ["isolde", -2] }], goto: "cinder.floor" },
      },
      {
        id: "kin", label: "Say you lost someone in Number Three", approach: "pull",
        check: { skill: "deception", dc: 14, tags: ["charm", "illusion"] },
        success: { text: `His face changes. He climbs down, gives you the heel of his own bread and a black ribbon for your sleeve, and asks you nothing else. It would be easier if he had.`, do: [flag("cinder_in"), flag("cinder_lied")], goto: "cinder.floor" },
        fail: { text: `"Which one?" he asks, and you are a heartbeat late. He looks sorry for you, which is worse. "Go on in. She'll want a look at you."`, do: [flag("cinder_in"), { approval: ["isolde", -8] }], goto: "cinder.floor" },
      },
      {
        id: "piano", label: "Help him shift the piano", approach: "force",
        check: { skill: "athletics", dc: 11, tags: ["strength", "music", "craft"], adv: { cls: "bard" } },
        success: { text: `It goes up onto the wardrobe with one enormous chord. The whole yard turns round and applauds. Dunstan puts you down under Ours, in pen.`, do: [flag("cinder_in"), { xp: 10 }, { approval: ["isolde", 5] }], goto: "cinder.floor" },
        fail: { text: `It goes down the steps, playing all the way. There is a silence. Then someone laughs, and it spreads, and an old man tells you that is the first time in nine days. Your foot will recover.`, do: [flag("cinder_in"), { damage: "1d4", type: "blunt", text: "The piano finds your foot." }, { approval: ["isolde", 3] }], goto: "cinder.floor" },
      },
      {
        id: "song", label: "Ask to hear the song, all of it", once: true, approach: "honest",
        do: [flag("cinder_song"), { xp: 10 }, { candor: 1 }],
        text: `It has eleven verses and he rhymes "damper" with "hamper". Each verse asks for one plain thing. The last asks for somewhere to sit. "They only sing the first one now," he says. "The one about Vast."`,
      },
      { id: "back", label: "Step back into the lane", goto: "cinder.arrive" },
    ],
  },

  {
    id: "cinder.yard", region: "cinder", title: "The Works Yard", backdrop: "foundry", mood: "tense",
    text: [
      `The yard is cinders and cart ruts. The furnace hall fills one side of it. Up on the hill the counting house has mattresses in its windows and one lamp lit. Between the two, a row of brick cottages is minding its own business with great effort.`,
      { if: not(OPEN), text: `Under your boots the ground is warm in a long stripe, running from Number Three out toward the slag heaps.` },
      { if: all(FED, not(OPEN)), text: `The cinders nearest Three have started to glow at the edges. You seem to be the only one looking down.` },
      { if: OPEN, text: `Number Three has gone quiet. It is waiting for you to make up your mind.` },
    ],
    enter: [flag("cinder_in")],
    choices: [
      { id: "floor", label: "Go into the furnace hall", if: not(OPEN), goto: "cinder.floor" },
      { id: "shard", label: "Go back to what is lying in Number Three", if: OPEN, goto: "cinder.shard_choice" },
      { id: "noise", label: "Go and see about the noise at the gate", if: all({ visited: "cinder.floor" }, not(flag("cinder_breakers_done")), not(OPEN)), goto: "cinder.breakers" },
      { id: "hill", label: "Climb the hill to the counting house", if: not(OPEN), goto: "cinder.counting_lane" },
      { id: "row", label: "Call at the cottage with the white washing", if: not(OPEN), goto: "cinder.row" },
      { id: "out", label: "Leave by the gate", goto: "cinder.arrive" },
    ],
  },

  {
    id: "cinder.row", region: "cinder", title: "The White Washing", backdrop: "town", mood: "sorrow",
    text: [
      { if: not({ visited: "cinder.row" }), text: `Hanna Reave lets you in because you wiped your feet. Two extra places are laid at her table, and she sees you see them. "Habit," she says. "Abel was the flue man. Tam was fifteen."` },
      { if: { visited: "cinder.row" }, text: `Hanna Reave is ironing. The two extra places are still laid. She nods you to a chair that is not either of them.` },
      `"They are all furious on my behalf," she says. "It's very kind. They've sung outside my window."`,
      { if: not(flag("cinder_widow")), text: `She looks at the cold grate. "Nobody's brought coal."` },
      { if: flag("cinder_widow"), text: `The grate is lit. She has put her chair near it, and then, after some thought, nearer.` },
      { if: flag("cinder_tam_cap"), text: `Then she sees the cap in your hands.` },
    ],
    choices: [
      {
        id: "cap", label: `"I said I knew him. I never did."`, if: flag("cinder_tam_cap"), approach: "honest",
        do: [{ unflag: "cinder_tam_cap" }, { candor: 1 }, { strings: -1 }, { xp: 15 }, { approval: ["isolde", 4] }],
        text: `She takes the cap and turns it round once by the brim. "Then you're the only one who hasn't told me what he would have wanted," she says, and hangs it on its hook.`,
      },
      {
        id: "coal", label: "Fetch her coal from the owners' heap", if: not(flag("cinder_widow")), approach: "skill",
        check: { skill: "athletics", dc: 12, tags: ["strength", "stealth", "speed"] },
        success: { text: `Two sacks, up the lane, in daylight. A guard watches you go by and decides he has seen nothing. When the grate is lit she goes to Abel's coat and gives you a key. "Flue door," she says. "He told me if I ever needed it, it would be too late. He was a cheerful man."`, do: [flag("cinder_widow"), { item: "foundry_key", qty: 1 }, { xp: 20 }, { approval: ["isolde", 3] }] },
        fail: { text: `The sack splits in the lane. Half the Row comes out with buckets, nobody says a word, and by dark every grate has a little. She finds a key in Abel's coat and gives it to you. "Flue door," she says. "You'll want a stronger sack."`, do: [flag("cinder_widow"), { item: "foundry_key", qty: 1 }, { threat: 1 }, { xp: 5 }] },
      },
      {
        id: "pay", label: "Buy her a sack of coal (10 gold)", if: all(not(flag("cinder_widow")), { gold: 10 }),
        do: [{ gold: -10 }, flag("cinder_widow"), { item: "foundry_key", qty: 1 }, { xp: 10 }],
        text: `The coalman carries it in himself and will not meet her eye. She counts your change back to you twice. Then she takes a key out of Abel's coat. "Flue door," she says. "I don't like owing."`,
      },
      {
        id: "angry", label: `"Are you angry?"`, once: true, approach: "honest",
        do: [{ candor: 1 }, { xp: 10 }, flag("cinder_hanna_said")],
        text: `"Oh, yes," she says. "I keep it in the pantry. I take it out when I've got time to do something with it." She considers. "Isolde was a quiet girl, you know. She used to do the chapel flowers."`,
      },
      {
        id: "ask", label: "Ask her to come and say that to Isolde", if: all(flag("cinder_widow"), not(flag("cinder_hanna_comes"))), once: true, approach: "honest",
        check: { skill: "persuasion", dc: 13, tags: ["truth", "heal"] },
        success: { text: `She looks at the ironing for a while. "I'd have to put my good shoes on," she says, and goes to find them.`, do: [flag("cinder_hanna_comes"), { xp: 15 }] },
        fail: { text: `"No," she says, quite kindly. "I've been brought out for people before. You stand there and they look at you." She goes back to the ironing.` },
      },
      {
        id: "tug", label: `"Abel would have wanted you there."`, if: all(flag("cinder_widow"), not(flag("cinder_hanna_comes"))), once: true, approach: "pull",
        check: { skill: "persuasion", dc: 13, tags: ["charm", "mind"] },
        success: { text: `She is quiet for some time. "They all say that," she says, and gets her coat.`, do: [flag("cinder_hanna_comes")] },
        fail: { text: `"Abel," she says, "would have wanted his tea." She holds the door for you, and goes on holding it until you notice.`, goto: "cinder.arrive" },
      },
      { id: "leave", label: "Go back out to the lane", goto: "cinder.arrive" },
    ],
  },

  // ------------------------------------------------------------------ with the strikers
  {
    id: "cinder.floor", region: "cinder", title: "The Furnace Floor", backdrop: "foundry", mood: "tense", speaker: "isolde",
    text: [
      { if: not({ visited: "cinder.floor" }), text: `Two hundred people are sleeping, knitting or arguing between cold moulds the size of rowing boats. In the middle of them a broad woman with burned palms is cutting loaves with a steel rule, so that no slice can be called a favour.` },
      { if: not({ visited: "cinder.floor" }), text: `"Isolde Karn," she says, still cutting. "You've got Three's light coming through your shirt. Sit down, or explain it. You can do both."` },
      { if: { visited: "cinder.floor" }, text: `Isolde has finished the bread and started on the accounts. The strike fund lives in a hat. She counts it, writes the figure down, and counts it again in case it has improved.` },
      { if: { visited: "cinder.floor" }, text: `"Still here," she says. From her that may be a compliment, or possibly an inventory.` },
      { if: all(FED, not(flag("cinder_lied"))), text: `Her eyes are very bright. She has not blinked in some time.` },
      { if: flag("cinder_lied"), text: `She looks at the black ribbon on your sleeve. "Dunstan says you lost somebody. I carried out all forty. Which?"` },
    ],
    choices: [
      {
        id: "confess", label: `"Nobody. I lied to get in."`, if: flag("cinder_lied"), approach: "honest",
        do: [{ unflag: "cinder_lied" }, { candor: 1 }, { xp: 10 }, { approval: ["isolde", 5] }],
        text: `She puts the rule down. "Take the ribbon back to Dunstan," she says. "Yourself." Then she cuts you a slice, the same width as all the others.`,
      },
      {
        id: "name", label: `Read a name off the wall: "Tam Reave."`, if: flag("cinder_lied"), approach: "pull",
        check: { skill: "deception", dc: 15, tags: ["charm", "illusion", "mind"] },
        success: { text: `She nods slowly, goes to a shelf, and puts a boy's cap in your hands. "His mother wouldn't come for it," she says. "Take it with you. You'd want something." She does not ask you anything else today.`, do: [{ unflag: "cinder_lied" }, flag("cinder_tam_cap"), TRUST, { approval: ["isolde", 6] }] },
        fail: { text: `"Tam Reave's mother lives on the Row," says Isolde. "She's never mentioned you." The knitting stops, in a circle, outward from where you are standing.`, do: [{ unflag: "cinder_lied" }, { approval: ["isolde", -10] }], goto: "cinder.yard" },
      },
      { id: "story", label: "Ask what happened in Number Three", if: not(flag("cinder_lied")), goto: "cinder.isolde_story" },
      { id: "list", label: "Read the demands nailed to the post", goto: "cinder.list" },
      { id: "three", label: "Go down to Number Three", if: not(flag("cinder_lied")), goto: "cinder.three_door" },
      { id: "yard", label: "Step out into the yard", goto: "cinder.yard" },
    ],
  },

  {
    id: "cinder.isolde_story", region: "cinder", title: "What She Raked For", backdrop: "foundry", mood: "sorrow", speaker: "isolde",
    text: [
      `"Seventy days ago the damper stuck, with forty people on shift. We'd asked for a new one eleven times, in writing. I said please in every one. I have the copies."`,
      `"After, you rake the ash. You're raking for teeth, so there's something to give people. I found it in Abel Reave's hand, burning, and it said what I was already thinking." She looks at her palms. "It's never told me one lie. I put it back in Three. It seemed to want to go home."`,
      `"Nine days we've been angry, and nobody's lost a finger. No one here can remember nine days like it. So you tell me what's wrong with it."`,
    ],
    choices: [
      {
        id: "sleep", label: `"When did you last sleep?"`, once: true, approach: "honest",
        check: { skill: "insight", dc: 13, tags: ["truth", "mind"] },
        success: { text: `She starts to answer, and you watch her count. "The teeth," she says. "I haven't slept since the teeth." She says it as if it were written on somebody else's chart.`, do: [flag("cinder_doubt"), TRUST, { xp: 20 }, { approval: ["isolde", 6] }] },
        fail: { text: `"When it's finished," she says. "Ask me a real question."`, do: [{ approval: ["isolde", -1] }] },
      },
      {
        id: "hands", label: "Dress her burned hands", once: true, approach: "skill",
        check: { skill: "medicine", dc: 12, tags: ["heal", "holy", "cold"] },
        success: { text: `She lets you, and watches your work the way she would watch an apprentice's. "You've done that before," she says. "I must have," you say.`, do: [{ xp: 10 }, { approval: ["isolde", 6] }] },
        fail: { text: `She takes the bandage off you and ties it herself, with her teeth. "Kind thought," she says.`, do: [{ approval: ["isolde", 2] }] },
      },
      {
        id: "agree", label: `"You're the only one who sees it clearly."`, once: true, approach: "pull",
        check: { skill: "persuasion", dc: 14, tags: ["charm", "mind"] },
        success: { text: `It is what the shard says to her. You can tell by how quickly she nods. "Then you'll stand with us," she says, and you have exactly what you wanted.`, do: [TRUST, FED, { approval: ["isolde", 6] }] },
        fail: { text: `Her eyes narrow. "That's its line," she says. "Where did you hear it?"`, do: [{ approval: ["isolde", -4] }] },
      },
      {
        id: "padlock", label: "Tell her the hatch was locked from outside", if: all(flag("cinder_padlock"), not(flag("cinder_told_isolde"))), approach: "honest",
        do: [flag("cinder_told_isolde"), TRUST, FED, { candor: 1 }, { xp: 10 }, { approval: ["isolde", 8] }],
        text: `She does not shout. She asks which side the lock was on, and you tell her again. She folds the bread cloth in half until it will not fold any more. Down in Number Three, something takes a long breath in.`,
      },
      { id: "back", label: "Leave her to her sums", goto: "cinder.floor" },
    ],
  },

  {
    id: "cinder.list", region: "cinder", title: "Eleven Demands", backdrop: "foundry", mood: "eerie",
    text: [
      `The demands are nailed to a post, one sheet for each day of the strike, newest on top. The newest says VAST. That is all it says.`,
      `You lift it. Under it, VAST AND THE MARSHES. Under that, four lines. The writing gets smaller and more careful as you go down, until you reach the first day and its eleven items, among them a new damper, water on the night shift, and "somewhere to sit".`,
      { if: { companion: "sable" }, text: `"That's somebody being handled," Sable says, very quietly. "I'd know. I've done it from the other end."` },
    ],
    choices: [
      {
        id: "study", label: "Work out why the list shrank", once: true, approach: "skill",
        check: { skill: "investigation", dc: 12, tags: ["lore", "mind"], adv: { cls: ["chronicler", "wizard"] } },
        success: { text: `Every sheet is scorched at the edge, each day a little deeper. Nothing has been crossed out. The missing things were simply never written, because by then nobody could think of them.`, do: [flag("cinder_saw_list"), { xp: 15 }] },
        fail: { text: `You conclude that they were running out of paper. It is a perfectly sensible conclusion, and it bothers you.` },
      },
      {
        id: "take", label: "Ask Dunstan if you can have the first sheet", if: not(flag("cinder_page")), approach: "honest",
        do: [flag("cinder_page"), { candor: 1 }],
        text: `"That's the old one," he says. "Nobody wants the old one." He hands it down, then keeps hold of the corner. "Somewhere to sit," he reads. "That was mine. I'd forgotten that."`,
      },
      { id: "floor", label: "Go back to Isolde", goto: "cinder.floor" },
      { id: "yard", label: "Step out into the yard", goto: "cinder.yard" },
    ],
  },

  {
    id: "cinder.breakers", region: "cinder", title: "The Night Shift", backdrop: "foundry", mood: "tense",
    text: [
      { if: not(flag("cinder_bought")), text: `They come at dusk, sixty of them, with pick handles, for two silver a day and lunch. Most grew up four streets from here. They look at the gateposts, the sky, the piano. In front is a boy in his father's boots.` },
      { if: flag("cinder_bought"), text: `They do not use the gate. They come up out of the tunnels at dusk, sixty of them, through a door somebody was paid to leave unlatched. In front is a boy in his father's boots. Isolde Karn looks slowly round the yard until she gets to you.` },
      `Behind you the strikers pick up whatever is to hand. No one is shouting. You would feel better if they were.`,
    ],
    first: [{ if: flag("cinder_bought"), do: [{ approval: ["isolde", -12] }] }],
    choices: [
      {
        id: "tell", label: "Tell them what the last night shift got", approach: "honest",
        check: { skill: "persuasion", dc: 13, tags: ["truth", "music", "holy"], adv: { visited: "cinder.isolde_story" } },
        success: { text: `"Forty graves and a letter of condolence," you say. It goes down the line from mouth to mouth. Someone asks if it is true about the lunch. "There's never been a lunch," says Dunstan, with real feeling. That does it. They go home by the back lanes, so as not to be seen deciding.`, do: [{ xp: 30 }, { approval: ["isolde", 6] }], goto: "cinder.gate_held" },
        fail: { text: `They know. That is the trouble. You have said aloud the thing they walked here not thinking about, and the nearest one swings at you to make it stop.`, goto: "cinder.fight_breakers" },
      },
      {
        id: "chest", label: "Tell them the pay chest is empty", approach: "pull",
        check: { skill: "deception", dc: 14, tags: ["charm", "illusion", "mind"] },
        success: { text: `You are sorry to be the one to say it. You are so sorry that sixty men with pick handles turn round and go up the hill to ask about it. Some of the mattresses fall out of the counting house windows.`, do: [{ xp: 10 }, { approval: ["isolde", 3] }], goto: "cinder.gate_held" },
        fail: { text: `"We were paid in advance," says the boy, puzzled, and there is a short, embarrassing pause before it starts.`, goto: "cinder.fight_breakers" },
      },
      {
        id: "glare", label: "Open your shirt and let the brand burn", approach: "force",
        check: { skill: "intimidation", dc: 14, tags: ["fear", "fire", "shadow"] },
        success: { text: `It lights the yard red to the rooftops. Number Three answers it, chimney and all. Sixty people discover that they left something at home. You find you enjoyed that, and make a note of it.`, do: [FED, { xp: 15 }, { approval: ["isolde", 3] }], goto: "cinder.gate_held" },
        fail: { text: `It lights the yard red to the rooftops. "That's another one of them," somebody shouts, and they come at you the way people come at a fire.`, goto: "cinder.fight_breakers" },
      },
      { id: "hold", label: "Stand in the gap and hold it", approach: "force", goto: "cinder.fight_breakers" },
      {
        id: "aside", label: "This is not your fight. Step aside",
        do: [flag("cinder_breakers_done"), { threat: 2 }, { approval: ["isolde", -12] }],
        text: `You step aside. It takes eleven minutes. Afterward there are nine people in the pattern loft with broken hands, and one of them is Dunstan. He asks if you would mind holding his clipboard. The breakers have gone. They were only paid for the evening.`,
        goto: "cinder.yard",
      },
    ],
  },

  {
    id: "cinder.fight_breakers", region: "cinder", title: "Two Silver a Day", backdrop: "foundry", mood: "battle",
    text: [
      `Two of them come at you in earnest. The others hang back to see how it goes, the way people test bathwater. "Nothing personal," says the bigger one, and it is dreadful how much he means it.`,
      `Someone behind you has begun the strike song, first verse only. It is a good tune to be hit to.`,
    ],
    combat: { enemies: ["strike_breaker", "strike_breaker"], win: "cinder.gate_held", lose: "cinder.downed", flee: "cinder.yard", intro: "Neither of them will look you in the face." },
  },

  {
    id: "cinder.gate_held", region: "cinder", title: "Very Calm", backdrop: "foundry", mood: "eerie",
    text: [
      `The rest have gone. The boy in his father's boots could not run in them. Six of the strikers have him by the coat, and they are walking him toward Number Three.`,
      `They are not rough about it. One woman is carrying his hat, so it will not get dirty. "It's all right," she tells you. Her eyes are bright and rested. "It's perfectly clear."`,
      `Isolde is watching from the hall door. Her lips are moving. She is looking for the word that stops it, and she cannot find it.`,
    ],
    first: [flag("cinder_breakers_done"), TRUST, { approval: ["isolde", 4] }],
    choices: [
      {
        id: "name", label: "Ask them what the boy is called", approach: "honest",
        check: { skill: "persuasion", dc: 13, tags: ["truth", "mind", "music"], adv: flag("cinder_saw_list") },
        success: { text: `Nobody answers. You ask again. The woman frowns at the hat in her hands as if it were a hard sum. "Wat," she says at last. "He's Wat Cole. I taught him his letters." She sits down on the cinders. The others let go of the coat one at a time.`, do: [flag("cinder_wat_saved"), { xp: 30 }, { approval: ["isolde", 8] }], goto: "cinder.floor" },
        fail: { text: `"Breaker," says the woman kindly. You have to put yourself in the furnace doorway, and they walk you both into the hot brick before it reaches them that they are doing it.`, do: [flag("cinder_wat_saved"), { damage: "2d6", type: "fire", text: "The brick is very hot." }, { approval: ["isolde", 6] }], goto: "cinder.floor" },
      },
      {
        id: "grab", label: "Take him off them", approach: "force",
        check: { skill: "athletics", dc: 13, tags: ["strength", "speed", "force"] },
        success: { text: `You pick him up, boots and all, and keep walking. Nobody fights you for him. They stand there with their hands still closed. "Go home, Wat," says Isolde, when she can, and he goes in his socks.`, do: [flag("cinder_wat_saved"), { xp: 20 }, { approval: ["isolde", 5] }], goto: "cinder.floor" },
        fail: { text: `You get him loose. It takes your sleeve, some skin and both his boots, and they apologise to you the whole time.`, do: [flag("cinder_wat_saved"), { damage: "1d8", type: "blunt", text: "Six people, very politely." }, { approval: ["isolde", 4] }], goto: "cinder.floor" },
      },
      {
        id: "orders", label: `"Isolde wants him for the counting house."`, approach: "pull",
        check: { skill: "deception", dc: 13, tags: ["charm", "illusion"] },
        success: { text: `They hand him over at once, like a parcel. All they needed was the name. Across the yard Isolde hears how well it worked, and looks at you, and then at the six of them, for a long time.`, do: [flag("cinder_wat_saved"), flag("cinder_doubt"), { xp: 10 }], goto: "cinder.floor" },
        fail: { text: `"No, she doesn't," says the woman, smiling. "She wants what we want." You get the boy out by falling on him.`, do: [flag("cinder_wat_saved"), { damage: "1d8", type: "blunt", text: "The cinders are sharp." }], goto: "cinder.floor" },
      },
      {
        id: "wait", label: "Say nothing",
        do: [{ approval: ["isolde", -10] }],
        text: `They are at the door when Isolde says, "Supper." It is the only word she can find. They stop, and blink, and one of them says what is it, and they let go of him to see. She looks at you for rather longer than she looks at them.`,
        goto: "cinder.floor",
      },
    ],
  },

  // ------------------------------------------------------------------ with the owners
  {
    id: "cinder.counting_lane", region: "cinder", title: "The Only Lawn in Emberfall", backdrop: "town", mood: "tense",
    text: [
      `The counting house is the only building in Emberfall with a lawn. Two guards in furnace plate are standing on it, trying not to tread on the flowers. There is a mattress in every window. From behind one comes the chink of a teacup.`,
      { if: not({ visited: "cinder.counting_house" }), text: `A sign on the door has been lettered with care: WE REMAIN OPEN TO DISCUSSION. On the other side of it somebody is pushing a wardrobe across a floor.` },
      { if: { visited: "cinder.counting_house" }, text: `The guards nod to you. One asks whether you know anything about pensions, in the voice of a man who has recently done some arithmetic.` },
    ],
    choices: [
      { id: "in", label: "Go back in", if: { visited: "cinder.counting_house" }, goto: "cinder.counting_house" },
      {
        id: "open", label: "Walk up with your hands open", if: not({ visited: "cinder.counting_house" }), approach: "honest",
        check: { skill: "persuasion", dc: 13, tags: ["truth", "light"] },
        success: { text: `"What do you want?" says the first guard. You tell him you are not sure yet. The guards look at each other. It is the first thing anyone has said on this lawn that did not sound rehearsed. They move the wardrobe.`, do: [{ xp: 10 }], goto: "cinder.counting_house" },
        fail: { text: `They would like to believe you, but yesterday it was a boot. They search you twice, very thoroughly, and there turns out to be a fee for the second one.`, do: [{ gold: -5 }], goto: "cinder.counting_house" },
      },
      {
        id: "arbiter", label: "Say you are the arbitrator they sent for", if: not({ visited: "cinder.counting_house" }), approach: "pull",
        check: { skill: "deception", dc: 14, tags: ["charm", "illusion"] },
        success: { text: `"Oh, thank goodness," says the guard, and his whole breastplate sags. He has a wife on the picket. He tells you about her all the way to the door, and you nod like an arbitrator.`, do: [{ xp: 10 }], goto: "cinder.counting_house" },
        fail: { text: `"We never sent for one," says the guard. "We were told that would look weak." The halberd comes down slowly, more tired than angry.`, goto: "cinder.fight_guards" },
      },
      {
        id: "roof", label: "Go in over the coal shed roof", if: not({ visited: "cinder.counting_house" }), approach: "sneak",
        check: { skill: "stealth", dc: 13, tags: ["stealth", "speed", "shadow"] },
        success: { text: `Shed, gutter, sill, mattress. You arrive in the counting house feet first, among teacups. Everyone looks at the window and then, reproachfully, at the wardrobe.`, do: [{ xp: 15 }], goto: "cinder.counting_house" },
        fail: { text: `The shed roof is slate, and the slate has opinions. You arrive back on the lawn. You are standing in the flowers. Somehow that is what does it.`, goto: "cinder.fight_guards" },
      },
      { id: "force", label: "Go through the guards", if: not({ visited: "cinder.counting_house" }), approach: "force", goto: "cinder.fight_guards" },
      { id: "back", label: "Go back down the hill", goto: "cinder.arrive" },
    ],
  },

  {
    id: "cinder.fight_guards", region: "cinder", title: "On the Lawn", backdrop: "town", mood: "battle",
    text: [
      `The guards have been standing in full plate for eleven hours, and the first thing you hear is both of them sighing. "Mind the roses," says one to the other. They come at you in step, out of habit.`,
      `A curtain twitches. Someone inside says that this is exactly what they were afraid of, and someone else asks if there is any more jam.`,
    ],
    combat: { enemies: ["furnace_guard", "furnace_guard"], win: "cinder.counting_house", lose: "cinder.downed", flee: "cinder.arrive", intro: "The halberds come up. They take a while." },
  },

  {
    id: "cinder.counting_house", region: "cinder", title: "Nine Days of Biscuits", backdrop: "tavern", mood: "tense",
    text: [
      `Inside it is warm, and everyone is being terribly civil. Ottiline Marsh, who owns the works, is reading her way down a pile of paper. Her three uncles own a share each and are arguing over the window seat. A small man called Tobble was sent here about a hinge nine days ago and has not been able to get an answer.`,
      `Overseer Vast is dividing the biscuits with a ruler, so that nobody can feel hard done by. He gives himself the broken one.`,
    ],
    choices: [
      { id: "vast", label: "Talk to Overseer Vast", goto: "cinder.vast" },
      { id: "owner", label: "Talk to Ottiline Marsh", goto: "cinder.owner" },
      {
        id: "hinge", label: "Look at Mr Tobble's hinge", if: not(flag("cinder_hinge")), once: true, approach: "skill",
        check: { skill: "sleight", dc: 11, tags: ["craft"], adv: { cls: ["tinker", "runesmith"] } },
        success: { text: `It is a perfectly good hinge. It has been put on upside down. You turn it over and it swings without a sound. Mr Tobble looks at it for some time. "Nine days," he says, and pays you out of his own pocket.`, do: [flag("cinder_hinge"), { xp: 10 }, { gold: 10 }] },
        fail: { text: `It comes apart in your hands. "Ah," says Mr Tobble, writing something down. "So it does do that." He seems happier than he has been all week.`, do: [{ xp: 5 }] },
      },
      { id: "chute", label: "Slip down the coal chute to the tunnels", approach: "sneak", goto: "cinder.deep" },
      { id: "leave", label: "Climb out past the wardrobe", goto: "cinder.counting_lane" },
    ],
  },

  {
    id: "cinder.vast", region: "cinder", title: "Forty Names", backdrop: "tavern", mood: "sorrow", speaker: "vast",
    text: [
      { if: not({ visited: "cinder.vast" }), text: `You ask him about the accident. "Abel Reave," says Vast. "Bettin Cole. Both Dorrys." He goes through all forty, alphabetically, without a paper, and you do not interrupt. It takes less time than it should.` },
      { if: not({ visited: "cinder.vast" }), text: `"Tam Reave was fifteen," he says at the end. "I put him down as sixteen. He asked me to, and I was pleased to be asked." He squares the biscuit tin with the edge of the table. "I signed to put off that damper. I would like people to stop telling me I don't know what I did."` },
      { if: { visited: "cinder.vast" }, text: `Vast has gone back to the biscuits. The ruler is a school ruler, with somebody else's name inked on it. "Was there something else?" he asks. You think he would like there to be. Nobody in this room has asked him a question in nine days, apart from Mr Tobble.` },
      { if: VAST_COMING, text: `His good coat is over the back of the chair. He has brushed it.` },
    ],
    choices: [
      { id: "why", label: "Ask why he signed", goto: "cinder.vast_sum" },
      {
        id: "person", label: `"Have you said that to them, in person?"`, if: not(VAST_COMING), once: true, approach: "honest",
        check: { skill: "persuasion", dc: 14, tags: ["truth", "holy"], adv: flag("cinder_sum_asked") },
        success: { text: `"They would kill me," he says. He turns that over, fairly, the way he turns over everything. "That isn't a reason, is it," he says, and goes to find his good coat.`, do: [VAST_COMING, { xp: 25 }] },
        fail: { text: `"I've drafted a letter," he says. He has. It is a good letter. It has been ready for sixty-eight days.` },
      },
      {
        id: "forgive", label: `"They need someone to forgive. Let it be you."`, if: not(VAST_COMING), once: true, approach: "pull",
        check: { skill: "persuasion", dc: 14, tags: ["charm", "mind"] },
        success: { text: `You see it land. He has wanted that for seventy days, and you have just offered it to him, and it was not yours to offer. He goes to find his good coat.`, do: [VAST_COMING, { xp: 10 }] },
        fail: { text: `"That's kind," he says. "I don't believe you're in a position to say so." He slides you a biscuit. It is one of the whole ones.` },
      },
      {
        id: "padlock", label: "Put the padlock on the table", if: all(flag("cinder_padlock"), not(flag("cinder_vast_knows"))), approach: "honest",
        do: [flag("cinder_vast_knows"), VAST_COMING, { candor: 1 }, { xp: 20 }],
        text: `He reads the stamp. He takes off his spectacles. "I ordered that hatch left open," he says. "It's in the book." He finds the book, and it is. He sits with his finger on the line. "I have been sorry for the wrong thing," he says.`,
      },
      { id: "back", label: "Leave him to the biscuits", goto: "cinder.counting_house" },
    ],
  },

  {
    id: "cinder.vast_sum", region: "cinder", title: "The Sum", backdrop: "tavern", mood: "sorrow", speaker: "vast",
    text: [
      `"My first year, I shut the works for repairs," says Vast. "Three weeks in winter, no wages. It was the right thing, so I did it. Sixty-one people. The cold, mostly, and then the flour ran out. I can do those names too. Nobody has ever asked me for them."`,
      `"So the next time, I did the sum. A damper that might hold, against a winter that wouldn't. And there was an order in. Eight hundred fathoms of chain, paid in advance, for a gentleman with a beautiful hand. He sent his condolences, after. He had spelled every name correctly."`,
    ],
    choices: [
      {
        id: "who", label: `"Who did you show the sum to?"`, once: true, approach: "honest",
        check: { skill: "insight", dc: 12, tags: ["truth", "mind", "lore"] },
        success: { text: `"The owners. They thanked me for my thoroughness." You wait. "Who that was in it," you say, "did you show it to?" The ruler moves a quarter of an inch. His mouth opens and stays open. "That's fair," he says finally.`, do: [flag("cinder_sum_asked"), { xp: 20 }] },
        fail: { text: `"The owners," he says. "They thanked me for my thoroughness." He thinks. "There was a dividend that quarter," he adds, for completeness.` },
      },
      {
        id: "letter", label: "Ask to see the gentleman's letter", once: true, approach: "skill",
        check: { skill: "investigation", dc: 12, tags: ["lore", "mind"], adv: flag("knows_maker") },
        success: { text: `The hand is courteous and slants a little to the left. No name, only thanks. You ask Vast for a pen and copy out one line. Then you put the two side by side, and it is the same handwriting.`, do: [flag("cinder_letter"), { xp: 20 }, { note: "The chain Emberfall died making was ordered by someone whose handwriting is identical to yours." }] },
        fail: { text: `It is a letter about chain. It is very well put. Something about the shape of the g keeps you looking at it after you have finished reading.`, do: [{ xp: 5 }] },
      },
      {
        id: "offer", label: "Offer to put out Number Three yourself", if: all(not(flag("cinder_deal")), not(flag("cinder_gear"))),
        do: [flag("cinder_deal"), flag("cinder_gear"), { item: "slagmail", qty: 1 }],
        text: `"Do that, and I'll see her first list signed," he says. "All eleven. I've had it costed." He unlocks a cupboard. Inside is one suit of slagmail, spotless. "Wear this. I had it made for visitors." He hears that as he says it.`,
      },
      {
        id: "offer_plain", label: "Offer to put out Number Three yourself", if: all(not(flag("cinder_deal")), flag("cinder_gear")),
        do: [flag("cinder_deal")],
        text: `"Do that, and I'll see her first list signed," he says. "All eleven. I've had it costed." He has. It comes to slightly less than the lawn.`,
      },
      { id: "back", label: "Let him get back to it", goto: "cinder.vast" },
    ],
  },

  {
    id: "cinder.owner", region: "cinder", title: "Things She Signed", backdrop: "tavern", mood: "tense", speaker: "ottiline",
    text: [
      `Ottiline Marsh inherited the works at breakfast nine days ago, and the revolt by lunch. Since then she has been reading what she signed all winter, when her father was too ill to hold the pen. Sitting down, she is shorter than the pile.`,
      { if: not(flag("cinder_terms")), text: `"They sent a brick through the window with a list tied to it," she says. "I thought it was rather moderate. My uncles say one can't give in to a brick. One would never stop getting bricks."` },
      { if: flag("cinder_terms"), text: `The list lies on the desk with her name at the bottom of it. She keeps moving things so that she can see it.` },
    ],
    choices: [
      {
        id: "padlock", label: "Give her the padlock", if: all(flag("cinder_padlock"), not(flag("cinder_owner_knows"))), approach: "honest",
        do: [flag("cinder_owner_knows"), flag("cinder_terms"), { candor: 1 }, { xp: 20 }],
        text: `She turns it over, goes to the pile, and is a long time finding the page. The order to lock the hatch is one line. The signature is hers. "I thought it was for a cupboard," she says. Nobody says anything. She puts her name to the strikers' list standing up.`,
      },
      {
        id: "sign", label: "Ask her to sign the moderate list", if: not(flag("cinder_terms")), once: true, approach: "honest",
        check: { skill: "persuasion", dc: 14, tags: ["truth", "charm"], adv: flag("cinder_deal") },
        success: { text: `"A damper, a nurse, somewhere to sit," she reads. "I've spent more on a hat." She signs it. By the window an uncle makes a noise like a kettle.`, do: [flag("cinder_terms"), { xp: 20 }] },
        fail: { text: `"After," she says, glancing at the uncles. "When it isn't a brick." But she has moved the pen to her side of the desk.` },
      },
      {
        id: "flatter", label: `"Sign it, and they will call you generous."`, if: not(flag("cinder_terms")), once: true, approach: "pull",
        check: { skill: "persuasion", dc: 14, tags: ["charm", "mind"] },
        success: { text: `She would like that. She would like it very much, and you watch her decide that it was her idea. She signs. You can tell that she will be mentioning it for years.`, do: [flag("cinder_terms"), { xp: 10 }] },
        fail: { text: `"People have been telling me what I'll be called since I could sit up," she says. "I'd hoped you were here about something."` },
      },
      {
        id: "purse", label: "Take 80 gold to unlatch the tunnel door", if: all(not(flag("cinder_bought")), not(flag("cinder_breakers_done"))), once: true,
        do: [flag("cinder_bought"), { gold: 80 }, { strings: 1 }],
        text: `She reads the offer off a card the uncles have written out for her: eighty in gold, and one door left unlatched at dusk. She pushes the purse across with a fingertip. "I don't think I'd take it, if I were you," she says. You take it.`,
      },
      { id: "back", label: "Leave her to the pile", goto: "cinder.counting_house" },
    ],
  },

  // ------------------------------------------------------------------ alone, underneath
  {
    id: "cinder.slag_road", region: "cinder", title: "The Slag Road", backdrop: "road", mood: "calm",
    text: [
      `Behind the works the road runs between black glassy heaps that clink as they cool. Nobody out here wants anything from you. It takes you a minute to place the feeling.`,
      { if: BUSY, text: `The ground gets warmer toward a brick arch, where the slag tunnels let out.` },
      { if: not(flag("cinder_mule")), text: `At the bend an old man and a mule are standing in front of a low wall. They do not appear to be doing anything. They are doing it with some dedication.` },
      { if: flag("cinder_mule"), text: `There is no one at the bend now. A line of hoofprints goes up to the low wall, stops for a while, and goes on.` },
    ],
    choices: [
      { id: "mule", label: "Stop by the old man and the mule", if: not(flag("cinder_mule")), goto: "cinder.mule" },
      { id: "tunnel", label: "Go to the tunnel arch", if: BUSY, goto: "cinder.outfall" },
      { id: "town", label: "Walk back to the town", goto: "cinder.arrive" },
      { id: "leave", label: "Take the road back to Ashveil", goto: "hub.square" },
    ],
  },

  {
    id: "cinder.mule", region: "cinder", title: "The Mule's Wall", backdrop: "road", mood: "calm",
    text: [
      `"Don't mind us," says the old man. "This is Bishop. The fellow who had him before used to hit him here. Every day, this wall, because the load shifts on the bend."`,
      `Bishop is large and grey, with one notched ear. He is looking at the wall, braced from nose to tail for something that does not come.`,
      `"So we stop a bit," says the old man. "Till he's done."`,
      { if: { companion: "oren" }, text: `Brother Oren begins to say something helpful, looks at the mule, and doesn't.` },
      { if: { cls: ["druid", "ranger", "beastbound"] }, text: `You know better than to look Bishop in the eye. He notices you knowing.` },
    ],
    choices: [
      {
        id: "stand", label: "Stop a bit",
        do: [flag("cinder_mule"), { heal: "2d6" }, { xp: 15 }],
        text: `You stand there. A lark goes up, thinks better of it, and comes down. After a time you do not measure, Bishop lets out a breath and walks on, as if the wall were any wall. "Quick today," says the old man, following. "First winter, it'd be dark before he'd finished."`,
        goto: "cinder.slag_road",
      },
      {
        id: "pull", label: `"Why not just pull him past it?"`, once: true,
        text: `"Tried that," says the old man. "Then he had two walls."`,
      },
      {
        id: "hand", label: "Put a hand on Bishop's neck", once: true, approach: "skill",
        check: { skill: "animal", dc: 12, tags: ["beast", "nature", "heal"] },
        success: { text: `He leans on you. He has a great deal to lean with. You feel him shaking, very fine and fast, like a bridge with a cart on it, and then slower. When he walks on he takes your sleeve a little way with him.`, do: [flag("cinder_mule"), { heal: "2d6" }, { xp: 20 }], goto: "cinder.slag_road" },
        fail: { text: `He bites you, without malice, and goes back to the wall. "He does that to people he's considering," says the old man.`, do: [{ damage: "1d4", type: "blunt", text: "Bishop is considering you." }] },
      },
      { id: "leave", label: "Leave them to it", goto: "cinder.slag_road" },
    ],
  },

  {
    id: "cinder.outfall", region: "cinder", title: "The Slag Tunnels", backdrop: "lava", mood: "eerie",
    text: [
      `The arch breathes warm air at you, in and out. Inside, old slag has set in ripples, like a river that was told to wait. Over the arch is a painted notice: NO ENTRY, FOR YOUR OWN SAFETY. Someone has added, in neat pencil, "please".`,
      { if: not({ visited: "cinder.deep" }), text: `Something with claws is walking up and down in there. Something smaller is giggling at it.` },
      { if: { visited: "cinder.deep" }, text: `It is quiet in there now. You know which crust holds and which only says it does.` },
    ],
    choices: [
      {
        id: "quiet", label: "Go in along the cold side", if: not({ visited: "cinder.deep" }), approach: "sneak",
        check: { skill: "stealth", dc: 13, tags: ["stealth", "shadow", "cold"] },
        success: { text: `A hound made of coals trots by with a brass whistle in its mouth. It is looking for somebody to give it to. You wait until it has gone to look somewhere else.`, do: [{ xp: 15 }], goto: "cinder.deep" },
        fail: { text: `You put your foot on something that giggles.`, goto: "cinder.fight_tunnel" },
      },
      {
        id: "crust", label: "Read the slag for a safe way over", if: not({ visited: "cinder.deep" }), approach: "skill",
        check: { skill: "survival", dc: 12, tags: ["fire", "cold", "nature", "craft"], adv: { species: ["emberkin", "dwarf", "stoneborn"] } },
        success: { text: `Dull is safe. Shiny is a liar. You cross a frozen river of iron on the dull parts, humming, while the thing with the claws paces the far bank and wishes it had your education.`, do: [{ xp: 15 }], goto: "cinder.deep" },
        fail: { text: `Dull is safe. It holds you for eleven steps, and then there is a step that it does not. You cross the rest at speed.`, do: [{ damage: "1d8", type: "fire", text: "The twelfth step." }], goto: "cinder.deep" },
      },
      { id: "key", label: "Use Abel's key on the flue door", if: all({ has: "foundry_key" }, not({ visited: "cinder.deep" })), goto: "cinder.deep", text: `It is a small door, waist high, for a man on his knees. It has been oiled. He looked after it.` },
      { id: "loud", label: "Walk straight in", if: not({ visited: "cinder.deep" }), approach: "force", goto: "cinder.fight_tunnel" },
      { id: "again", label: "Go up through the tunnels", if: { visited: "cinder.deep" }, goto: "cinder.deep" },
      { id: "back", label: "Go back to the road", goto: "cinder.slag_road" },
    ],
  },

  {
    id: "cinder.fight_tunnel", region: "cinder", title: "The Hound and the Giggle", backdrop: "lava", mood: "battle",
    text: [
      `The hound is the size of a calf and lit from the inside. It has a brass shift whistle in its teeth, and it puts this down at your feet, politely, before it does anything else. When you do not blow it, its ears go flat.`,
      `The slag imp on its back finds all of this extremely funny.`,
    ],
    combat: { enemies: ["cinder_hound", "slag_imp"], win: "cinder.deep", lose: "cinder.downed", flee: "cinder.slag_road", intro: "The hound waits one second longer for the right answer." },
  },

  {
    id: "cinder.deep", region: "cinder", title: "The Flue Hatch", backdrop: "lava", mood: "eerie",
    text: [
      `The tunnels climb toward the heat. Flue men have been chalking these walls for a hundred years: dates, sweethearts, one long argument about cheese.`,
      { if: not(flag("cinder_padlock")), text: `At the top is an iron hatch into Number Three. It bulges toward you, as if something on the other side had leaned on it for a long time. On your side hangs a padlock, stamped with the drake of the Marsh works. It is almost new.` },
      { if: flag("cinder_padlock"), text: `At the top the hatch stands open on red light. The padlock is in your pocket. It weighs about as much as an apple, and you keep putting your hand on it to see if it has got lighter.` },
      { if: { cls: ["rogue", "tinker"] }, text: `It is a decent lock. Somebody spent more on it than on the hatch.` },
    ],
    choices: [
      {
        id: "lock", label: "Get the padlock off", if: not(flag("cinder_padlock")), approach: "skill",
        check: { skill: "sleight", dc: 12, tags: ["craft", "strength", "force"] },
        success: { text: `It opens with a small click, like a man clearing his throat. On the inside of the hatch, low down, there is more chalk. Names, each in a different hand. Then a time. Then a later time. You read all of it. You keep the padlock.`, do: [flag("cinder_padlock"), { xp: 15 }, { note: "The flue hatch in Number Three was padlocked from the outside on the night forty people died." }] },
        fail: { text: `You take it off with a brick, and some of your knuckles. On the inside of the hatch, low down, there is more chalk. Names, each in a different hand. Then a time. Then a later time. You read all of it. You keep the padlock.`, do: [flag("cinder_padlock"), { damage: "1d4", type: "blunt", text: "Brick, meet knuckles." }, { note: "The flue hatch in Number Three was padlocked from the outside on the night forty people died." }] },
      },
      { id: "through", label: "Climb through into Number Three", if: all(flag("cinder_padlock"), not({ visited: "cinder.binding" })), approach: "sneak", goto: "cinder.heart" },
      { id: "again", label: "Climb back into Number Three", if: all(flag("cinder_padlock"), { visited: "cinder.binding" }), goto: "cinder.standoff" },
      {
        id: "lockers", label: "Look through the flue men's lockers", if: not(flag("cinder_gear")), once: true, approach: "skill",
        check: { skill: "investigation", dc: 12, tags: ["lore", "craft", "light"] },
        success: { text: `In the last one, wrapped in a shirt, is a blade that somebody made on company time out of company steel. It may be the best thing Emberfall ever poured. It is still warm. The tag says FOR TAM, WHEN HE'S SIXTEEN.`, do: [flag("cinder_gear"), { item: "ember_blade", qty: 1 }, { xp: 10 }] },
        fail: { text: `Lunch tins, a razor, a clean collar for afterward. In one there is a little money, and a note that says IOU ONE CHEESE.`, do: [{ gold: 12 }] },
      },
      { id: "chute", label: "Climb the coal chute to the counting house", approach: "sneak", goto: "cinder.counting_house" },
      { id: "out", label: "Go back down to the arch", goto: "cinder.outfall" },
    ],
  },

  // ------------------------------------------------------------------ Number Three
  {
    id: "cinder.three_door", region: "cinder", title: "Number Three", backdrop: "foundry", mood: "eerie",
    text: [
      `The furnace door is two hands thick. Across it is painted SAFETY IS EVERYONE'S BUSINESS. The heat coming round the edges has blistered off all of it but EVERYONE'S.`,
      { if: all(not(TRUST), not({ visited: "cinder.heart" })), text: `A foundry golem stands in front. Overseer Vast stationed it here after the accident, so that nobody else would be hurt. It takes this seriously. "NO," it says, in a voice like a dropped tray, and then, consulting something, "THANK YOU."` },
      { if: all(TRUST, not({ visited: "cinder.heart" })), text: `The golem that Vast stationed here swings its lamp onto Isolde, and steps aside. "It's used to me," she says. She lays her palm flat on the iron. It ought to hurt her.` },
      { if: { visited: "cinder.heart" }, text: `The golem looks at you, and then at the door, and moves over by about the width of a person. Something behind the iron is breathing in time with your brand.` },
      { if: { species: "gearwright" }, text: `It gives you a nod, one made thing to another. The courtesy goes no further than that.` },
    ],
    choices: [
      { id: "with", label: "Go in with Isolde", if: all(TRUST, not({ visited: "cinder.heart" })), goto: "cinder.heart" },
      { id: "again", label: "Go in", if: all({ visited: "cinder.heart" }, not({ visited: "cinder.binding" })), goto: "cinder.heart" },
      { id: "seen", label: "Go in and finish it", if: { visited: "cinder.binding" }, goto: "cinder.standoff" },
      {
        id: "clause", label: "Announce a surprise safety inspection", if: all(not(TRUST), not({ visited: "cinder.heart" })), approach: "skill",
        check: { skill: "history", dc: 13, tags: ["lore", "craft", "truth"], adv: { cls: ["oathbinder", "chronicler", "runesmith", "tinker"] } },
        success: { text: `You cite the clause about quarterly inspection. Something ticks in its chest for a while. Nobody has inspected anything here in eleven years, and it has been waiting. It asks if you have a hat. It gives you its own.`, do: [{ xp: 20 }], goto: "cinder.heart" },
        fail: { text: `"FORM NUMBER," says the golem. You give it a number. It is, you gather, the number for a request to repaint the lavatory.`, goto: "cinder.fight_golem" },
      },
      { id: "fight", label: "Go through the golem", if: all(not(TRUST), not({ visited: "cinder.heart" })), approach: "force", goto: "cinder.fight_golem" },
      { id: "back", label: "Come away from the door", goto: "cinder.yard" },
    ],
  },

  {
    id: "cinder.fight_golem", region: "cinder", title: "For Your Own Safety", backdrop: "foundry", mood: "battle",
    text: [
      `The golem puts its lamp down first, somewhere it will not be kicked. It was built to carry ladles of white iron over people's heads without spilling any, and there is something careful in the way it raises both fists.`,
      `"YOU MAY BE INJURED," it says. It is hard to tell whether this is a warning or a schedule.`,
    ],
    combat: { enemies: ["foundry_golem"], win: "cinder.heart", lose: "cinder.downed", flee: "cinder.yard", intro: "The golem would like it noted that you were told." },
  },

  {
    id: "cinder.heart", region: "cinder", title: "What Burns in Three", backdrop: "lava", mood: "wonder",
    text: [
      `Inside, the heat stops. That is the first wrong thing. The second is that the ash has been raked into straight lines, by someone with a great deal of care and very little sleep.`,
      `A splinter of red glass hangs over it at the height of your heart. It is not large. You could lose it in a pocket. You feel better the moment you look at it, the way you do when a headache stops.`,
      { if: { companion: "pip" }, text: `Pip, who has a remark for everything, has got behind your legs.` },
      `"Good evening," it says. It has your voice, with the doubt taken out.`,
    ],
    first: [{ shard: ["cinder", "located"] }, quest("active", "The Cinder Shard hangs in Number Three. It has never told anyone a lie."), { xp: 10 }],
    choices: [
      { id: "show", label: "Ask what it wants to show you", goto: "cinder.binding" },
      {
        id: "gain", label: `"What do you get out of this?"`, once: true, approach: "honest",
        check: { skill: "arcana", dc: 13, tags: ["mind", "truth", "lore"] },
        success: { text: `It thinks about it. "Fed," it says. "And I'm company. She was all alone in here with a rake." You believe both of these things, and that is what makes it difficult.`, do: [flag("cinder_asked_shard"), { xp: 20 }] },
        fail: { text: `"Nothing you'd miss," it says warmly. You notice that you are nodding.` },
      },
      { id: "out", label: "Back out, looking at your feet", goto: "cinder.yard" },
    ],
  },

  {
    id: "cinder.binding", region: "cinder", title: "What Was Done", backdrop: "tower", mood: "sorrow",
    text: [
      `A cold room. A tired man with careful hands is holding a brand. He breathes on it first, as you would warm a spoon for a child.`,
      `You are on the table, about an hour old. He asks you for one word, and the word is yes. You ask him why. He weeps, and then he leans his weight on it.`,
      { if: flag("cinder_letter"), text: `On his desk, in a hand that slants left, is a half-written order for chain.` },
      `"It was a short question," says the shard. "He made you to be used, and was kind about it. So is everyone who asks you for anything. Which word is untrue?"`,
      { if: flag("met_vaelor"), text: `"I had hoped you would hear that from me," says Vaelor, through the brand, very quietly.` },
    ],
    first: [flag("knows_maker"), { note: "Saw the night of the binding: a tired man made you, asked for a yes, and pressed harder when you asked why." }],
    choices: [
      {
        id: "stop", label: "Stop a bit. Wait until you are done", if: flag("cinder_mule"),
        do: [flag("cinder_steady"), { xp: 30 }, { heal: "2d6" }],
        text: `You stand there. It is a wall, and you were hit here. The shard says true things one after another, and you let each of them be true. It takes a long time. Then you notice that you have breathed out, and that you could walk on, if you liked.`,
        goto: "cinder.standoff",
      },
      {
        id: "morning", label: "Hold on to what you had for breakfast", approach: "mind",
        check: { stat: "wis", dc: 13, tags: ["mind", "light", "holy", "truth"] },
        success: { text: `Bread. Somebody buttered it to the edges without being asked, and did not mention it. You hold on to that very small, stupid thing with both hands, and the cold room goes thin enough to see through.`, do: [flag("cinder_steady"), { xp: 20 }], goto: "cinder.standoff" },
        fail: { text: `Bread. And who baked it, and what for, and what did they want from you? You had not thought of that. It is so obvious, now that you think of it.`, goto: "cinder.clarity" },
      },
      {
        id: "askhim", label: `"Then I'll go and ask him again."`, approach: "honest",
        check: { skill: "insight", dc: 14, tags: ["truth", "mind"], adv: flag("cinder_asked_shard") },
        success: { text: `"He'll have an answer ready," says the shard. "I hope so," you say. "I've been waiting long enough." For a moment it cannot find anything in you to hold.`, do: [flag("cinder_steady"), { xp: 20 }], goto: "cinder.standoff" },
        fail: { text: `"And when he weeps at you?" says the shard. You had been going to say something. It seems a poor sort of thing to say, now.`, goto: "cinder.clarity" },
      },
      { id: "letin", label: `"None of it is untrue." Let it in`, goto: "cinder.clarity" },
    ],
  },

  {
    id: "cinder.clarity", region: "cinder", title: "Clarity", backdrop: "lava", mood: "triumph",
    text: [
      `It is wonderful. Nobody warns you about that. Nine hundred languages go quiet and leave you one short sentence.`,
      `You are not tired. You know whose fault it is. There is a list, and each time you read it over there is less to read.`,
      { if: { visited: "cinder.vast_sum" }, text: `The man in the cold room is on it, and the man who made his chain.` },
      `There are footsteps on the ramp. Somebody reasonable is coming down to explain.`,
      `It occurs to you, from a long way off, that you have stopped wondering about anything.`,
    ],
    first: [{ cond: "blessed", turns: 6 }],
    enter: [flag("cinder_lit")],
    choices: [
      {
        id: "dontknow", label: `Try to say "I don't know"`, approach: "honest",
        check: { stat: "con", dc: 13, tags: ["truth", "mind", "cold"] },
        success: { text: `Three words. It is like lifting an anvil with your tongue. "I don't know," you say, out loud, and all at once the furnace is as hot as a furnace ought to be. You have never been so pleased to be burned.`, do: [{ unflag: "cinder_lit" }, flag("cinder_steady"), { damage: "1d6", type: "fire", text: "Number Three is hot again." }, { cure: "blessed" }, { xp: 25 }], goto: "cinder.standoff" },
        fail: { text: `"I know," you say. That is not it. You try again. You get as far as "I", and hold on to that, and the furnace door opens before you can finish.`, do: [{ damage: "2d6", type: "fire", text: "It does not care to be argued with." }], goto: "cinder.standoff" },
      },
      { id: "meet", label: "Go up the ramp and meet him", approach: "force", goto: "cinder.boss_vast" },
      {
        id: "dampers", label: "Open all four dampers. Let it all burn", approach: "force",
        do: [BURNED, FED, { threat: 4 }, { approval: ["isolde", -10] }],
        text: `The handles are easy. All four chimneys roar. Above you people are running, and Isolde is counting them out through the door by name. The roof goes red, then white. You are still completely right.`,
        goto: "cinder.boss_wrath",
      },
    ],
  },

  {
    id: "cinder.standoff", region: "cinder", title: "Everyone at Once", backdrop: "lava", mood: "tense",
    text: [
      { if: { visited: "cinder.floor" }, text: `The roar brings everybody. Isolde comes in by the floor door, with half the night shift behind her.` },
      { if: not({ visited: "cinder.floor" }), text: `The roar brings everybody. By the floor door comes a broad woman with burned palms, and half the night shift behind her, calling her Isolde and asking her what to do.` },
      { if: VAST_COMING, text: `Down the ramp comes Overseer Vast, alone, in his good coat, with nothing in his hands.` },
      { if: not(VAST_COMING), text: `Down the ramp, with a hiss at every step, comes the brass frame they use for lifting engines. Overseer Vast is strapped into it. "For everyone's safety," he calls.` },
      { if: all(flag("cinder_bought"), not(flag("cinder_breakers_done"))), text: `Behind him there are pick handles in the tunnel mouth. You left that door unlatched. Isolde sees them, and sees you see them.` },
      `The shard turns between them, and every face it lights looks ten years younger and entirely certain. "There he is," it tells Isolde, in Isolde's voice. "It's a short list."`,
      { if: FAKE_KIN, text: `"That one never knew Tam Reave," it adds, about you. It is true. It always is.` },
      { if: FED, text: `The ash has begun to climb the walls.` },
    ],
    first: [
      { if: all(flag("cinder_bought"), not(flag("cinder_breakers_done"))), do: [{ approval: ["isolde", -12] }] },
      { if: FAKE_KIN, do: [{ approval: ["isolde", -8] }] },
    ],
    choices: [
      {
        id: "page", label: "Ask Isolde to read out her first list", if: all(flag("cinder_page"), not(FED)), approach: "honest",
        check: { skill: "persuasion", dc: 13, tags: ["truth", "mind", "heal"], adv: any(flag("cinder_doubt"), flag("cinder_saw_list"), flag("cinder_hanna_comes"), flag("cinder_hanna_said"), flag("cinder_song")) },
        success: { goto: "cinder.reading" },
        fail: { text: `She takes the sheet. She gets as far as "One". The paper browns, curls, and goes up between her fingers, and the ash stands up behind her.`, goto: "cinder.boss_wrath" },
      },
      {
        id: "page_fed", label: "Ask Isolde to read out her first list", if: all(flag("cinder_page"), FED), approach: "honest",
        check: { skill: "persuasion", dc: 16, tags: ["truth", "mind", "heal"], adv: any(flag("cinder_doubt"), flag("cinder_saw_list"), flag("cinder_hanna_comes"), flag("cinder_hanna_said"), flag("cinder_song")) },
        success: { goto: "cinder.reading" },
        fail: { text: `She takes the sheet. She gets as far as "One". The paper browns, curls, and goes up between her fingers, and the ash stands up behind her.`, goto: "cinder.boss_wrath" },
      },
      {
        id: "sing", label: "Start the strike song at verse eleven", if: all(flag("cinder_song"), not(flag("cinder_page"))), approach: "skill",
        check: { skill: "performance", dc: 14, tags: ["music", "charm", "heal"], adv: any({ cls: "bard" }, flag("cinder_hanna_comes")) },
        success: { do: [flag("cinder_sang")], goto: "cinder.reading" },
        fail: { text: `They take it off you and sing it back, all of them, first verse only, over and over, in time. The ash stands up to listen.`, goto: "cinder.boss_wrath" },
      },
      {
        id: "names", label: "Ask Vast to say the names, here", if: VAST_COMING, approach: "honest",
        check: { skill: "persuasion", dc: 14, tags: ["truth", "holy", "mind"], adv: any(flag("cinder_vast_knows"), flag("cinder_sum_asked"), flag("cinder_hanna_comes")) },
        success: { do: [flag("cinder_read_names")], goto: "cinder.reading" },
        fail: { text: `"Abel Reave," says Vast, and his voice goes, and someone shouts that he has no right. He has no right. He stands there with his mouth open, and behind him the ash stands up.`, goto: "cinder.boss_wrath" },
      },
      {
        id: "hand", label: "Close your own hand around it",
        do: [{ damage: "3d6", type: "fire", text: "It burns all the way up." }, { threat: 5 }, flag("cinder_hand"), { approval: ["isolde", 12] }, { xp: 20 }, { note: "Took the Cinder Shard bare-handed so that nobody else would have to. The palm has not healed right." }],
        text: `It hurts exactly as much as you would think. The shard says something persuasive, and you cannot hear it over your hand. When you get your fingers open again everyone is looking at you, and several of them have forgotten who it was they were about to kill.`,
        goto: "cinder.shard_choice",
      },
      { id: "side", label: "Stand with Isolde. Vast answers for it", approach: "force", goto: "cinder.boss_vast" },
      { id: "between", label: "Stand between them", do: [{ if: not({ visited: "cinder.boss_wrath" }), do: [{ approval: ["isolde", 8] }] }], goto: "cinder.boss_wrath" },
    ],
  },

  {
    id: "cinder.boss_vast", region: "cinder", title: "That's Fair", backdrop: "foundry", mood: "battle", speaker: "vast",
    text: [
      { if: flag("cinder_lit"), text: `He starts to say something reasonable. You are already moving. You do not remember deciding to.` },
      `Vast looks at the crew, and at you, and does what he has always done. He works out who ought to carry it. "Let it be about me, then," he says. "That's fair."`,
      { if: VAST_COMING, text: `The brass lifting frame is standing by the wall. He climbs into it, does up both straps, and checks them.` },
      `The brass hand closes on the shard. You see the moment it reaches him, because he stops being sorry. He looks wonderful. He takes out his watch.`,
      { if: TRUST, text: `A leather apron hits you in the chest. "Put that on," says Isolde.` },
    ],
    enter: [{ if: TRUST, do: [{ cond: "blessed", turns: 6 }, { cond: "shielded", turns: 12 }] }],
    combat: { enemies: ["overseer_vast"], win: "cinder.vast_down", lose: "cinder.downed", flee: "cinder.yard", intro: `"We are all," says Vast, with terrible brightness, "extremely behind."` },
  },

  {
    id: "cinder.boss_wrath", region: "cinder", title: "The Wrath of Cinder", backdrop: "lava", mood: "battle",
    text: [
      `The ash stands up. It takes the shape of the drake on the works crest, because that was the last thing everybody saw before they went in. It has a great many voices, and it is not wrong about anything.`,
      { if: not(BURNED), text: `Isolde has her arm across Dunstan. Vast has stepped in front of a stoker who hates him. Neither of them seems to have noticed doing it.` },
      { if: BURNED, text: `The roof is burning. The drake shakes itself, and slates come down like rain. It looks at you with real affection.` },
      { if: TRUST, text: `A leather apron hits you in the chest. "Put that on," says Isolde.` },
      `Then it turns to you. It has your face as well. It has been keeping you till last.`,
    ],
    enter: [
      { if: TRUST, do: [{ cond: "shielded", turns: 12 }] },
      { if: flag("cinder_steady"), do: [{ cond: "blessed", turns: 6 }] },
    ],
    combat: { enemies: ["wrath_of_cinder"], win: "cinder.shard_choice", lose: "cinder.downed", flee: "cinder.yard", intro: "It is so very sure of you." },
  },

  {
    id: "cinder.reading", region: "cinder", title: "As Long as It Should", backdrop: "foundry", mood: "sorrow",
    text: [
      { if: flag("cinder_read_names"), text: `Vast says the names, alphabetically, as he always does. After "Nan Hale", Isolde says, "Under the stair." He stops. "That's where she was," Isolde says. "Go on." He goes on. She tells him where she found each of them. It takes as long as it should.` },
      { if: all(flag("cinder_sang"), not(flag("cinder_read_names"))), text: `You start at the end, because nobody ever does. "Somewhere to sit," you sing. From the doorway Dunstan corrects your key. The crew follow him back up through the nurse and the water until it is only Isolde, on the verse about the damper, and she cannot finish it.` },
      { if: all(not(flag("cinder_sang")), not(flag("cinder_read_names"))), text: `Isolde reads the way she cuts bread. "One. A new damper. Two. Water on the night shift." By four her voice has gone. By seven Dunstan has found the tune, and the others are carrying her. "Eleven," she says. "Somewhere to sit." Somebody laughs. It turns into something else.` },
      { if: flag("cinder_hanna_comes"), text: `"Well, that wasn't so much to ask," says Hanna Reave from the door, in her good shoes.` },
      { if: flag("cinder_terms"), text: `Vast takes a folded sheet out of his coat. It is the same list, all eleven, with the owner's name at the foot. Isolde reads it four times.` },
      `The shard has dimmed to a coal you could pick up. "I was helping," it says.`,
    ],
    first: [OPEN, { xp: 30 }, { approval: ["isolde", 12] }],
    choices: [
      {
        id: "sit", label: "Sit down with them for a while", once: true,
        do: [{ heal: "3d6" }],
        text: `There is nowhere to sit. That was item eleven. So you all sit on the floor, owners' side and strikers' side, and pass round one loaf, which nobody measures.`,
      },
      { id: "shard", label: "Go to the shard", goto: "cinder.shard_choice" },
    ],
  },

  {
    id: "cinder.vast_down", region: "cinder", title: "What to Do with Him", backdrop: "foundry", mood: "eerie",
    text: [
      `The frame folds up with a long sigh. The shard rolls out of its hand, and Overseer Vast climbs down after it and sits on the floor. He looks like a man who has walked into a room and forgotten what for.`,
      `The crew close in. It is very quiet, and they all look rested. Vast sees their faces. "That's fair," he says. He means it. You think that is the part you cannot stand.`,
      { if: flag("cinder_lit"), text: `It would be so easy. You check for a reason not to, and have to look for quite a while.` },
    ],
    first: [OPEN, { approval: ["isolde", 4] }],
    choices: [
      {
        id: "isolde", label: "Ask Isolde what she wants done", approach: "honest",
        do: [flag("cinder_vast_rakes"), { unflag: "cinder_lit" }, { candor: 1 }, { xp: 10 }, { approval: ["isolde", 6] }],
        text: `She opens her mouth, and the short answer is there, and she does not say it. You can see what it costs. "Night shift," she says in the end. "Raking. I'll show him how." Vast nods. He asks what time he should come.`,
        goto: "cinder.shard_choice",
      },
      {
        id: "reeve", label: "Send him to the Reeve at Ashveil",
        do: [flag("cinder_vast_jailed"), { unflag: "cinder_lit" }, { approval: ["garrick", 5] }, { xp: 10 }],
        text: `Two of the older hands take him, because they are the ones who will get him there. Vast gives them the exact time of the next cart. Somebody spits. Somebody else gives him back his spectacles.`,
        goto: "cinder.shard_choice",
      },
      {
        id: "crowd", label: "Step back and let them have him",
        do: [flag("cinder_vast_dead"), BURNED, { threat: 4 }, { approval: ["isolde", -6] }, { note: "Stepped back at Emberfall and let the crowd have Overseer Vast." }],
        text: `You step back. It does not take long. Then they look round to see what is next on the list, and there is the pattern shed, and the lamp oil, and by midnight there is no roof on anything. Isolde is on her knees, raking. She knows how.`,
        goto: "cinder.shard_choice",
      },
    ],
  },

  {
    id: "cinder.shard_choice", region: "cinder", title: "The Splinter", backdrop: "lava", mood: "wonder",
    text: [
      `It lies in the ash, no longer than your thumb, ticking as it cools. The brand leans toward it like a dog toward a door.`,
      { if: all({ visited: "cinder.boss_wrath" }, not(flag("cinder_hand")), not({ visited: "cinder.reading" }), not({ visited: "cinder.vast_down" })), text: `What is left of the drake is drifting down on everybody's shoulders, soft as flour.` },
      `"I never lied to anyone," it says. "Leave me here and I'll keep them warm. Take me with you, and you'll never be walked over again. Or break me, and see how long they stay brave."`,
      { if: { strings: 3 }, text: `"You do pull people about already," it adds, with interest. "I've watched. I could be such a help."` },
      `Isolde says nothing. She would like you to notice how much of it she is saying.`,
    ],
    enter: [OPEN],
    choices: [
      {
        id: "drown", label: "Carry it to the quench pool and drown it", approach: "force",
        check: { stat: "con", dc: 14, tags: ["cold", "strength", "holy"], adv: { has: "slagmail" } },
        success: { text: `Forty paces. It argues the whole way, and it argues well. The pool goes up to the rafters as steam. When you can see again, all four chimneys have stopped.`, do: [flag("cinder_drowned"), { xp: 20 }], goto: "cinder.end_destroy" },
        fail: { text: `Forty paces. At thirty it says something about the cold room, and your hand opens. It hits the stone floor and breaks like a cup.`, do: [BURNED, { damage: "2d6", type: "fire", text: "Ten paces short." }], goto: "cinder.end_destroy" },
      },
      {
        id: "break", label: "Break it where it lies",
        do: [BURNED, { damage: "1d8", type: "fire", text: "Nine days of it, all at once." }],
        text: `You tell everyone to get out. Dunstan counts them through the door on his clipboard, twice. Then you pick up a hammer. It breaks like a cup.`,
        goto: "cinder.end_destroy",
      },
      { id: "claim", label: "Put it to the brand and keep it", goto: "cinder.end_claim" },
      { id: "terms", label: `"Stay, then. On terms."`, goto: "cinder.end_bargain" },
      { id: "wait", label: "Not yet. Get some air", goto: "cinder.yard" },
    ],
  },

  // ------------------------------------------------------------------ what it cost
  {
    id: "cinder.end_destroy", region: "cinder", title: "Cold Iron", backdrop: "dawn", mood: "sorrow",
    text: [
      { if: flag("cinder_drowned"), text: `Nothing at the Marsh works will take a light. They try all morning with coal, pitch and Dunstan's song. The iron has gone cold in a way that iron does not usually go.` },
      { if: not(flag("cinder_drowned")), text: `Everything it had eaten comes out at once, nine days from two hundred people, and what the foundry had for a roof goes with it. Everyone is outside. They stand in the lane and watch it until morning.` },
      `People blink at each other. The tiredness has arrived, all nine days of it together. "What was I," says Dunstan, and cannot find the other end of the sentence. By noon some of them have gone home, still owed.`,
      `The cold room has gone too. You know that it happened. You reach for the man's face, and you have the fact of a face.`,
    ],
    first: [{ shard: ["cinder", "destroyed"] }, { xp: 30 }, { threat: -5 }, quest("completed", "You broke the Cinder Shard. Emberfall's fires went out with it, and so did your only sight of the night you were made."), { note: "Destroyed the Cinder Shard. Lost the memory of the maker's face that came with it." }],
    choices: [
      { id: "isolde", label: "Look for Isolde", goto: "cinder.after_isolde" },
      { id: "town", label: "Walk through the town", goto: "cinder.arrive" },
      { id: "leave", label: "Take the road back to Ashveil", goto: "hub.square" },
    ],
  },

  {
    id: "cinder.end_claim", region: "cinder", title: "A Key in Its Own Door", backdrop: "lava", mood: "triumph",
    text: [
      `It goes into the brand like a key into its own door. For the first time your heart and the brand beat together. It is such a relief that you do not ask which of them changed.`,
      `All round you people sit down where they are standing. The certainty has gone out of them, and they are cold, and hungry, and it is night. You are none of those things.`,
      `Isolde holds a hand near your chest and takes it away again. "You'll be right about everything now," she says. "I'm sorry. Eat, even when you're not hungry. You won't be hungry."`,
    ],
    first: [{ shard: ["cinder", "claimed"] }, { item: "cinder_shard", qty: 1 }, { xp: 30 }, { threat: 7 }, quest("completed", "You carry the Cinder Shard. You have not felt cold, or uncertain, since."), { note: "Claimed the Cinder Shard. Never cold now, and too easily sure." }],
    choices: [
      { id: "isolde", label: "Stay and talk to Isolde", goto: "cinder.after_isolde" },
      { id: "town", label: "Walk through the town", goto: "cinder.arrive" },
      { id: "leave", label: "Take the road back to Ashveil", goto: "hub.square" },
    ],
  },

  {
    id: "cinder.end_bargain", region: "cinder", title: "Terms", backdrop: "foundry", mood: "eerie",
    text: [
      { if: STANDING, text: `You settle it by dawn. The shard will burn in Three without coal and hurt no one who tells it the truth. In return it gets one honest grievance a week, said aloud at the door, and written in a book that both sides can read.` },
      { if: BURNED, text: `You settle it by dawn, in the ruins. The shard will burn in the old bread oven on the Row, without coal, and hurt no one who tells it the truth. In return it gets one honest grievance a week, said aloud, and written in a book that both sides can read.` },
      `"And something down," it says. "For the first week." You give it the cold room, and the question nobody answered.`,
      `You can still remember what he did to you. You feel about for the part of you that minds, the way a tongue looks for a tooth.`,
    ],
    first: [{ shard: ["cinder", "bargained"] }, flag("cinder_gave_anger"), { xp: 30 }, { threat: 2 }, quest("completed", "The Cinder Shard stays in Emberfall, on terms. You paid the first week with your own anger, and it has not grown back."), { note: "Bargained with the Cinder Shard. Gave up all anger at being made. Remembers what the maker did and cannot mind it." }],
    choices: [
      { id: "isolde", label: "Look for Isolde", goto: "cinder.after_isolde" },
      { id: "town", label: "Walk through the town", goto: "cinder.arrive" },
      { id: "leave", label: "Take the road back to Ashveil", goto: "hub.square" },
    ],
  },

  {
    id: "cinder.after_isolde", region: "cinder", title: "Half a Loaf", backdrop: "dawn", mood: "calm", speaker: "isolde",
    text: [
      { if: RESPECT, text: `Isolde has slept. She says it was like falling down a well with a pillow at the bottom. She breaks a loaf and gives you half of it, without measuring.` },
      { if: not(RESPECT), text: `Isolde is sitting on an upturned mould with her hands in her lap. She does not move over. "You did a thing that needed doing," she says. "I've been grateful to people before. It isn't the same as wanting them about."` },
      `"I was right," she says. "That's what I can't get past. I was right the whole time, and it had its spoon in me."`,
      { if: all(RESPECT, flag("cinder_hanna_said")), text: `There is a jar of chapel flowers beside her, arranged with great force. "Out of practice," she says.` },
      { if: CLAIMED, text: `She looks at the light in your shirt. "Has it said anything to you that you didn't already think?" she asks. You tell her no. She nods. "No," she says.` },
      { if: flag("cinder_vast_dead"), text: `There is ash up to her elbows. She found his spectacles.` },
    ],
    choices: [
      {
        id: "join", label: "Ask her to come with you", if: all(RESPECT, not({ companion: "isolde" })),
        do: [{ companion: "isolde" }, flag("isolde_ally"), { note: "Isolde Karn left Emberfall to find out who the chain was for." }],
        text: `"Eight hundred fathoms of chain," she says. "I made some of it. I'd like to see who needed that much." She takes a sledge and the steel rule, and tells Dunstan to eat something. That appears to be the handover.`,
        goto: "cinder.arrive",
      },
      {
        id: "stay", label: `"They need you here."`, if: all(RESPECT, not(flag("isolde_ally"))), approach: "honest",
        do: [flag("isolde_ally"), { candor: 1 }, { xp: 10 }, { approval: ["isolde", 4] }],
        text: `"Obviously they do," she says. She chews for a bit. "When you find whoever ordered that chain, and there's a door in the way, send word. I know two hundred people who are good with doors."`,
      },
      {
        id: "padlock", label: "Tell her about the padlock now", if: all(flag("cinder_padlock"), not(flag("cinder_told_isolde"))), approach: "honest",
        do: [flag("cinder_told_isolde"), { candor: 1 }, { xp: 15 }, { approval: ["isolde", 5] }],
        text: `She holds it a long while. "You waited," she says. You say yes. "I'd have used it," she says. "I'd have burned the hill with it." She puts it in her apron. "Don't ever do that to me again."`,
      },
      {
        id: "purse", label: "Put the uncles' 80 gold in the strike hat", if: all(flag("cinder_bought"), { gold: 80 }), approach: "honest",
        do: [{ unflag: "cinder_bought" }, { gold: -80 }, { candor: 1 }, { approval: ["isolde", 10] }],
        text: `You tell her where it came from. She counts it, writes the figure down, and writes your name next to it, and what it was for. "There," she says. "Now it's just money."`,
      },
      { id: "leave", label: "Leave her to the morning", goto: "cinder.arrive" },
    ],
  },

  {
    id: "cinder.after_works", region: "cinder", title: "Item Eleven", backdrop: "foundry", mood: "calm",
    text: [
      `Somebody has built a bench. It is one long plank across two crucibles, set where the night shift used to stand, and it is full.`,
      { if: TERMS, text: `All eleven demands are nailed up beside it, signed. The first four have been ticked. The nurse starts Monday.` },
      { if: not(TERMS), text: `Six of the eleven demands are nailed up beside it, signed. The other five are on a second sheet, with a date against each.` },
      { if: flag("cinder_vast_dead"), text: `There are forty-one names on the wall by the door. It took two meetings and some shouting to get the last one up.` },
      { if: flag("cinder_vast_rakes"), text: `Vast is raking. He is bad at it. He has been shown twice, and has written it down.` },
      { if: flag("cinder_vast_jailed"), text: `Vast's trial is set for spring. He has pleaded guilty, and sent the court a list of corrections.` },
      { if: not(any(flag("cinder_vast_dead"), flag("cinder_vast_rakes"), flag("cinder_vast_jailed"))), text: `Vast is at the far end of it with a new ledger. There is an extra column, headed WHO WAS ASKED.` },
      { if: flag("cinder_hinge"), text: `Mr Tobble has opened a shop across the lane. It sells one thing. The door is a pleasure.` },
      { if: not(flag("cinder_hinge")), text: `Mr Tobble is still waiting to hear about his hinge.` },
      { if: flag("cinder_widow"), text: `There is smoke from Hanna Reave's chimney.` },
      { if: flag("cinder_wat_saved"), text: `Wat Cole has boots that fit.` },
    ],
    choices: [
      {
        id: "sit", label: "Sit down for a while", once: true,
        do: [{ rest: "short" }],
        text: `They shove up. Nobody asks you for anything. An old stoker passes you half an onion, and tells you at length about a horse he once knew.`,
      },
      { id: "town", label: "Walk back through the town", goto: "cinder.arrive" },
      { id: "leave", label: "Take the road back to Ashveil", goto: "hub.square" },
    ],
  },

  {
    id: "cinder.downed", region: "cinder", title: "The Pattern Loft", backdrop: "foundry", mood: "calm",
    text: [
      `You wake on a heap of wooden patterns, under a blanket that smells of other people's pipes. A man with his arm in a sling is reading aloud to the ward from the only book they have. It is about drainage.`,
      `"They brought you in on a door," he tells you. "Two of ours and two of theirs. It was nearest. Nobody's mentioned it since."`,
    ],
    enter: [flag("cinder_in"), { heal: "2d6" }],
    choices: [
      {
        id: "chapter", label: "Ask for one more chapter", once: true,
        do: [{ heal: "3d6" }],
        text: `It is the chapter on culverts. He does the voices. You go under somewhere around the correct gradient, and wake with someone else's coat over your feet.`,
      },
      { id: "yard", label: "Get up and go down to the yard", goto: "cinder.yard" },
      { id: "leave", label: "Take the road back to Ashveil", goto: "hub.square" },
    ],
  },
];
