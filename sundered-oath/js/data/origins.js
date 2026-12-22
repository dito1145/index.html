// What a hero brings out of the dark besides a body and a trade: one thing known by heart, one promise, one fault.
// ECHOES: the first two skills not already trained, from skills then spare, plus one small thing in the hand.
// VOWS and FLAWS have no numbers. The story remembers them: {vow} in text, { vow: true } and { flaw: id } in conditions.

export const ECHOES = [
  { id: "lullabies", name: "The lullabies", text: "Most are about sleep. One has a goat in it, and you like that one best.",
    skills: ["performance", "animal"], spare: ["persuasion", "insight"], items: [{ id: "courage_draught", qty: 1 }], glyph: "music" },
  { id: "law", name: "The law, all of it", text: "Including the part about geese. Somebody must have had a very bad year with geese.",
    skills: ["history", "investigation"], spare: ["religion", "persuasion"], items: [{ id: "smoke_vial", qty: 1 }], glyph: "scale" },
  { id: "seeds", name: "Seed catalogues", text: "What to plant, when to plant it, and which ones not to lick.",
    skills: ["nature", "survival"], spare: ["animal", "medicine"], items: [{ id: "antidote", qty: 2 }], glyph: "nature" },
  { id: "weather", name: "The weather", text: "Every storm for two hundred years, with notes. You can tell what sort of day it was from the handwriting.",
    skills: ["perception", "arcana"], spare: ["nature", "survival"], items: [{ id: "frost_vial", qty: 1 }], glyph: "moon" },
  { id: "sickbed", name: "Somebody's sickbed", text: "Hot water, clean cloth, where to put your hand. You know how it went, up to the last page.",
    skills: ["medicine", "insight"], spare: ["religion", "nature"], items: [{ id: "healing_potion", qty: 1 }], glyph: "heart" },
  { id: "confession", name: "A thief's confession", text: "Forty pages. It was meant to be sorry and kept turning into instructions.",
    skills: ["sleight", "stealth"], spare: ["deception", "acrobatics"], items: [{ id: "smoke_vial", qty: 1 }], glyph: "key" },
  { id: "drill", name: "A fencing master's notebook", text: "Mostly feet. He has drawn a small unhappy face beside every mistake.",
    skills: ["acrobatics", "athletics"], spare: ["intimidation", "perception"], items: [{ id: "courage_draught", qty: 1 }], glyph: "sword" },
  { id: "letters", name: "Letters nobody sent", text: "You know a hundred ways to begin one. They all stop at about the same place.",
    skills: ["persuasion", "insight"], spare: ["history", "deception"], items: [{ id: "travel_loaf", qty: 2 }], glyph: "scroll" },
  { id: "asking", name: "How to be told things", text: "Leave a gap and people will fill it. The book doesn't say what you owe them afterwards. You looked.",
    skills: ["insight", "deception"], spare: ["persuasion", "perception"], items: [{ id: "travel_loaf", qty: 2 }], glyph: "friend" },
];

export const VOWS = [
  "I'll come back for anyone I leave.",
  "I'll ask why before I say yes.",
  "I won't lie to someone who is frightened.",
  "I won't hurt anyone who has stopped fighting.",
  "I won't use what people tell me against them.",
  "If I find a door locked on someone, I'll open it.",
];
export const VOW_MAX = 120;

export const FLAWS = [
  { id: "needed", name: "Needs to be needed", text: "You'd carry anything for anyone. You aren't sure you'd know what to do with your arms otherwise." },
  { id: "why", name: "Can't leave a question alone", text: "Doors, scabs, silences. You'll have the lid off it, and then you'll have to live with what was in there." },
  { id: "temper", name: "Slow to anger, slower to stop", text: "It takes a great deal to start you. Nobody has thought about what it would take to finish." },
  { id: "keeps", name: "Keeps things", text: "Buttons, string, what somebody said in a bad moment. You never throw any of it away." },
  { id: "alone", name: "Would sooner do it alone", text: "You call it not wanting to be a bother. It has another name, and you'd rather nobody said it." },
  { id: "praise", name: "Wants to hear it went well", text: "You'll look round afterwards, every time, to see if anyone was watching." },
];
