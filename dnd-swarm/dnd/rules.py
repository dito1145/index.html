"""Static 5e (2014 SRD) data tables and the hand-written campaign opening."""

ABILITIES = ("str", "dex", "con", "int", "wis", "cha")
STANDARD_ARRAY = (15, 14, 13, 12, 10, 8)

SKILLS = {
    "acrobatics": "dex", "animal handling": "wis", "arcana": "int", "athletics": "str",
    "deception": "cha", "history": "int", "insight": "wis", "intimidation": "cha",
    "investigation": "int", "medicine": "wis", "nature": "int", "perception": "wis",
    "performance": "cha", "persuasion": "cha", "religion": "int",
    "sleight of hand": "dex", "stealth": "dex", "survival": "wis",
}

# name: (description, ability bonuses, skills, features)
SPECIES = {
    "Dragonborn": ("Proud dragon-blooded folk with a breath weapon.",
                   {"str": 2, "cha": 1}, [], ["Breath Weapon", "Draconic Resistance"]),
    "Dwarf": ("Stout, stubborn and hard to kill.",
              {"con": 2, "wis": 1}, [], ["Darkvision", "Dwarven Resilience", "Dwarven Toughness"]),
    "Elf": ("Graceful and keen-eyed, with long memories.",
            {"dex": 2, "int": 1}, ["perception"], ["Darkvision", "Fey Ancestry", "Trance"]),
    "Gnome": ("Small, clever tinkerers with sharp minds.",
              {"int": 2, "con": 1}, [], ["Darkvision", "Gnome Cunning"]),
    "Half-Elf": ("Charming wanderers who belong to two worlds.",
                 {"cha": 2, "dex": 1, "con": 1}, ["persuasion", "insight"],
                 ["Darkvision", "Fey Ancestry"]),
    "Half-Orc": ("Fierce and enduring, built for battle.",
                 {"str": 2, "con": 1}, ["intimidation"], ["Darkvision", "Relentless Endurance"]),
    "Halfling": ("Nimble, cheerful and surprisingly brave.",
                 {"dex": 2, "cha": 1}, [], ["Lucky", "Brave", "Halfling Nimbleness"]),
    "Human": ("Adaptable and ambitious, a little good at everything.",
              {a: 1 for a in ABILITIES}, [], ["Versatile"]),
    "Tiefling": ("Infernal heritage, sharp wit and a hard road.",
                 {"cha": 2, "int": 1}, [], ["Darkvision", "Hellish Resistance"]),
}


def _cls(description, hit_die, priority, saves, skills, armor, gold, items,
         caster=None, casting=None, spells=(), features=None):
    return {
        "description": description, "hit_die": hit_die, "priority": priority.split(),
        "saves": saves.split(), "skills": skills, "armor": armor, "gold": gold,
        "items": items, "caster": caster, "casting": casting, "spells": list(spells),
        "features": features or {},
    }


# armor: (base AC, max dex bonus or None for unlimited, extra ability or None, shield bonus)
CLASSES = {
    "Barbarian": _cls(
        "A raging warrior who shrugs off blows.", 12, "str con dex wis cha int",
        "str con", ["athletics", "survival"], (10, None, "con", 0), 10,
        [("Greataxe", 1), ("Handaxe", 2), ("Explorer's Pack", 1)],
        features={1: ["Rage", "Unarmored Defense"], 2: ["Reckless Attack", "Danger Sense"],
                  3: ["Primal Path"], 5: ["Extra Attack", "Fast Movement"]}),
    "Bard": _cls(
        "A silver-tongued performer who weaves magic.", 8, "cha dex con wis int str",
        "dex cha", ["performance", "persuasion", "deception"], (11, None, None, 0), 15,
        [("Rapier", 1), ("Lute", 1), ("Leather Armor", 1)], "full", "cha",
        ["Vicious Mockery", "Mage Hand", "Healing Word", "Charm Person", "Thunderwave"],
        {1: ["Bardic Inspiration"], 2: ["Jack of All Trades", "Song of Rest"], 3: ["Bard College"]}),
    "Cleric": _cls(
        "A divine channeler who heals and smites.", 8, "wis con str cha dex int",
        "wis cha", ["medicine", "religion"], (14, 2, None, 2), 15,
        [("Mace", 1), ("Scale Mail", 1), ("Shield", 1), ("Holy Symbol", 1)], "full", "wis",
        ["Sacred Flame", "Guidance", "Cure Wounds", "Guiding Bolt", "Bless"],
        {1: ["Divine Domain"], 2: ["Channel Divinity"], 5: ["Destroy Undead"]}),
    "Druid": _cls(
        "A keeper of the wild who commands nature.", 8, "wis con dex int cha str",
        "int wis", ["nature", "perception"], (11, None, None, 2), 10,
        [("Scimitar", 1), ("Wooden Shield", 1), ("Druidic Focus", 1)], "full", "wis",
        ["Produce Flame", "Druidcraft", "Entangle", "Healing Word", "Goodberry"],
        {1: ["Druidic"], 2: ["Wild Shape", "Druid Circle"]}),
    "Fighter": _cls(
        "A master of arms and armor.", 10, "str con dex wis cha int",
        "str con", ["athletics", "perception"], (16, 0, None, 2), 10,
        [("Longsword", 1), ("Chain Mail", 1), ("Shield", 1), ("Handaxe", 2)],
        features={1: ["Fighting Style", "Second Wind"], 2: ["Action Surge"],
                  3: ["Martial Archetype"], 5: ["Extra Attack"]}),
    "Monk": _cls(
        "A disciplined martial artist who channels ki.", 8, "dex wis con str int cha",
        "str dex", ["acrobatics", "stealth"], (10, None, "wis", 0), 5,
        [("Shortsword", 1), ("Darts", 10), ("Explorer's Pack", 1)],
        features={1: ["Unarmored Defense", "Martial Arts"], 2: ["Ki"],
                  3: ["Monastic Tradition", "Deflect Missiles"], 5: ["Extra Attack", "Stunning Strike"]}),
    "Paladin": _cls(
        "A holy knight bound by an oath.", 10, "str cha con wis dex int",
        "wis cha", ["persuasion", "religion"], (16, 0, None, 2), 10,
        [("Longsword", 1), ("Chain Mail", 1), ("Shield", 1), ("Holy Symbol", 1)], "half", "cha",
        ["Bless", "Cure Wounds", "Shield of Faith"],
        {1: ["Divine Sense", "Lay on Hands"], 2: ["Fighting Style", "Divine Smite"],
         3: ["Sacred Oath"], 5: ["Extra Attack"]}),
    "Ranger": _cls(
        "A hunter and tracker of the wilds.", 10, "dex wis con str int cha",
        "str dex", ["survival", "stealth", "perception"], (14, 2, None, 0), 10,
        [("Longbow", 1), ("Arrows", 20), ("Shortsword", 2), ("Scale Mail", 1)], "half", "wis",
        ["Hunter's Mark", "Goodberry", "Fog Cloud"],
        {1: ["Favored Enemy", "Natural Explorer"], 2: ["Fighting Style"],
         3: ["Ranger Archetype"], 5: ["Extra Attack"]}),
    "Rogue": _cls(
        "A cunning skirmisher who strikes from the shadows.", 8, "dex con int wis cha str",
        "dex int", ["stealth", "sleight of hand", "deception", "investigation"],
        (11, None, None, 0), 25,
        [("Rapier", 1), ("Shortbow", 1), ("Arrows", 20), ("Thieves' Tools", 1)],
        features={1: ["Sneak Attack", "Expertise", "Thieves' Cant"], 2: ["Cunning Action"],
                  3: ["Roguish Archetype"], 5: ["Uncanny Dodge"]}),
    "Sorcerer": _cls(
        "Raw magic runs in your blood.", 6, "cha con dex wis int str",
        "con cha", ["arcana", "intimidation"], (10, None, None, 0), 10,
        [("Dagger", 2), ("Arcane Focus", 1)], "full", "cha",
        ["Fire Bolt", "Prestidigitation", "Magic Missile", "Shield"],
        {1: ["Sorcerous Origin"], 2: ["Font of Magic"], 3: ["Metamagic"]}),
    "Warlock": _cls(
        "Power bought through a pact with something vast.", 8, "cha con dex wis int str",
        "wis cha", ["arcana", "deception"], (11, None, None, 0), 10,
        [("Dagger", 2), ("Leather Armor", 1), ("Pact Token", 1)], "pact", "cha",
        ["Eldritch Blast", "Minor Illusion", "Hex", "Hellish Rebuke"],
        {1: ["Otherworldly Patron", "Pact Magic"], 2: ["Eldritch Invocations"], 3: ["Pact Boon"]}),
    "Wizard": _cls(
        "A scholar who bends reality with study.", 6, "int con dex wis cha str",
        "int wis", ["arcana", "history"], (10, None, None, 0), 10,
        [("Quarterstaff", 1), ("Spellbook", 1), ("Component Pouch", 1)], "full", "int",
        ["Fire Bolt", "Mage Hand", "Magic Missile", "Sleep", "Shield", "Detect Magic"],
        {1: ["Arcane Recovery"], 2: ["Arcane Tradition"]}),
}

COMMON_ITEMS = [("Potion of Healing", 1), ("Rations", 5), ("Torch", 3)]

# Features that are spent on use, and the rest that restores them.
SHORT_REST_FEATURES = ("Second Wind", "Action Surge")
LONG_REST_FEATURES = SHORT_REST_FEATURES + ("Lay on Hands",)
SPENT = " (spent)"

# Full caster slots per spell level (index 0 = 1st level slots), by character level.
FULL_SLOTS = (
    (2,), (3,), (4, 2), (4, 3), (4, 3, 2), (4, 3, 3), (4, 3, 3, 1), (4, 3, 3, 2),
    (4, 3, 3, 3, 1), (4, 3, 3, 3, 2), (4, 3, 3, 3, 2, 1), (4, 3, 3, 3, 2, 1),
    (4, 3, 3, 3, 2, 1, 1), (4, 3, 3, 3, 2, 1, 1), (4, 3, 3, 3, 2, 1, 1, 1),
    (4, 3, 3, 3, 2, 1, 1, 1), (4, 3, 3, 3, 2, 1, 1, 1, 1), (4, 3, 3, 3, 3, 1, 1, 1, 1),
    (4, 3, 3, 3, 3, 2, 1, 1, 1), (4, 3, 3, 3, 3, 2, 2, 1, 1),
)

# XP needed to reach level index + 1.
XP_THRESHOLDS = (
    0, 300, 900, 2700, 6500, 14000, 23000, 34000, 48000, 64000,
    85000, 100000, 120000, 140000, 165000, 195000, 225000, 265000, 305000, 355000,
)


def slots_for(caster: str | None, level: int) -> list[tuple[int, int]]:
    """Return (spell level, count) pairs for a caster type at a character level."""
    if caster == "full":
        counts = FULL_SLOTS[level - 1]
    elif caster == "half":
        if level < 2:
            return []
        counts = FULL_SLOTS[(level + 1) // 2 - 1]
    elif caster == "pact":
        count = 1 if level == 1 else 2 if level < 11 else 3 if level < 17 else 4
        return [(min(5, (level + 1) // 2), count)]
    else:
        return []
    return [(i + 1, n) for i, n in enumerate(counts)]


# ------------------------------------------------------------ Campaign

MAIN_QUEST = "The Sundered Oath"
MAIN_QUEST_NOTE = (
    "Destroy, claim or bargain over the three Anchor Shards before the Blood Eclipse."
)
SHARDS = ("The Cinder Shard", "The Drowned Shard", "The Hollow Shard")
# Distinct word per shard, used to match loosely named LLM updates.
SHARD_KEYS = ("cinder", "drowned", "hollow")
STARTING_LOCATION = "Ashveil"
STARTING_NPCS = ("Mira", "Brother Oren", "Sable")

OPENING_SCENE = (
    "You wake on the cold boards of the Lantern Rest, an inn at the crossroads town of "
    "Ashveil, with your heart hammering. On your chest, a brand of black glass pulses "
    "beneath the skin. You did not have it yesterday. Each throb carries a whisper in a "
    "voice older than the hills: Vaelor, the Arch-Lich, and he knows your name.\n\n"
    "Mira, the innkeeper, sets a cup of bitter tea beside you and does not quite meet your "
    "eyes. \"You were raving,\" she says. \"Three shards. Anchors, you called them. The "
    "cinders, the drowned place, the hollow.\" Outside, the moon hangs in the morning sky "
    "with a thin red rim that should not be there.\n\n"
    "If the three Anchor Shards hold Vaelor to this world, then they can be destroyed, "
    "claimed or bargained over. You have until the Blood Eclipse. The road out of Ashveil "
    "runs four ways, and the town has its own secrets."
)

OPENING_CHOICES = (
    "Ask Mira what else you said in your sleep",
    "Visit Brother Oren at the chapel about the brand",
    "Find Sable at the market, who trades in rumors",
    "Step outside and study the red-rimmed moon",
)
