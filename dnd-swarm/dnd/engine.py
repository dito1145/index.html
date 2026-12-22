"""Deterministic 5e rules engine. LLMs propose; this module rolls and applies.

No network and no LLM calls here. Every number that arrives from an agent is
clamped before it touches the game state.
"""

import random
import re
import uuid

from dnd import dice, rules
from dnd.models import (
    AbilityScores, ApprovalChange, ArbiterRuling, Character, Combat, DiceRoll, Enemy,
    EngineResult, GameEvent, GameState, Item, LogEntry, PlotWhisper, Quest, Shard,
    SpellSlot, WorldDelta,
)

MAX_NAME = 40
MAX_TEXT = 120
MAX_ENEMIES = 6
MAX_SIDE_QUESTS = 20
MAX_NOTES = 40
MAX_INVENTORY = 60
MAX_CONDITIONS = 20
MAX_NPCS = 50
MAX_LEVEL = 20
RESOLVED = ("destroyed", "claimed", "bargained")
FINAL = ("destroyed", "bargained")


# ------------------------------------------------------------ helpers

def _clamp(value: int, low: int, high: int) -> int:
    return max(low, min(high, value))


def _text(value: str, limit: int = MAX_TEXT) -> str:
    """Collapse whitespace, force ASCII hyphens for dashes, and truncate."""
    value = re.sub("[\u2012-\u2015\u2212]", "-", value or "")
    return " ".join(value.split())[:limit].strip()


def _mod(score: int) -> int:
    return (score - 10) // 2


def _ability(char: Character, ability: str) -> int:
    return _mod(getattr(char.abilities, {"str": "str_", "int": "int_"}.get(ability, ability)))


def _event(result: EngineResult, kind: str, text: str, **extra) -> None:
    result.events.append(GameEvent(kind=kind, text=text, **extra))


def _add_condition(char: Character, name: str) -> bool:
    if name in char.conditions:
        return False
    char.conditions.append(name)
    return True


def _words(name: str) -> frozenset[str]:
    words = re.findall(r"[a-z0-9]+", name.lower())
    return frozenset(w.rstrip("s") for w in words if w not in ("a", "an", "the", "of"))


def _find_item(char: Character, name: str) -> Item | None:
    lowered = _text(name, 60).lower()
    for item in char.inventory:
        if item.name.lower() == lowered and item.quantity > 0:
            return item
    wanted = _words(lowered)
    if wanted:
        for item in char.inventory:
            if _words(item.name) == wanted and item.quantity > 0:
                return item
    return None


def _bounded(expr: str | None, cap: int) -> dice.Formula | None:
    """Parse an LLM formula and shrink it until its maximum is at most `cap`."""
    if not expr:
        return None
    try:
        formula = dice.parse(expr)
    except ValueError:
        return None
    bonus = min(formula.bonus, cap // 2)
    count = max(1, min(formula.count, (cap - bonus) // formula.sides))
    sides = formula.sides
    while count * sides + bonus > cap and sides > 4:
        sides = max(s for s in dice.ALLOWED_SIDES if s < sides)
    return dice.Formula(count, sides, bonus)


def _roll_formula(
    formula: dice.Formula, rng: random.Random, actor: str, label: str,
    kind: str = "damage", critical: bool = False,
) -> DiceRoll:
    count = formula.count * (2 if critical else 1)
    raw = [dice.roll_die(formula.sides, rng) for _ in range(count)]
    return DiceRoll(
        kind=kind, actor=actor, label=label, dice=raw, sides=formula.sides,
        modifier=formula.bonus, total=max(0, sum(raw) + formula.bonus),
        critical=critical, formula=str(dice.Formula(count, formula.sides, formula.bonus)),
    )


def _d20(rng: random.Random, advantage: str) -> tuple[list[int], int]:
    raw = [dice.roll_die(20, rng)]
    if advantage == "normal":
        return raw, raw[0]
    raw.append(dice.roll_die(20, rng))
    return raw, max(raw) if advantage == "advantage" else min(raw)


def _combine(base: str, advantage: bool, disadvantage: bool) -> str:
    advantage = advantage or base == "advantage"
    disadvantage = disadvantage or base == "disadvantage"
    if advantage == disadvantage:
        return "normal"
    return "advantage" if advantage else "disadvantage"


def _player_advantage(char: Character, roll_type: str, ability: str, base: str) -> str:
    have = set(char.conditions)
    dis = False
    adv = False
    if roll_type == "attack":
        dis = bool(have & {"poisoned", "frightened", "prone", "restrained", "blinded"})
        adv = "invisible" in have
    elif roll_type in ("ability_check", "skill_check"):
        dis = bool(have & {"poisoned", "frightened", "exhaustion"})
    elif roll_type == "saving_throw":
        dis = "restrained" in have and ability == "dex"
    return _combine(base, adv, dis)


# ------------------------------------------------------------ HP, XP, levels

def _end_combat(state: GameState) -> None:
    state.combat = Combat()


def _damage_player(
    state: GameState, amount: int, result: EngineResult, source: str, critical: bool = False
) -> None:
    char = state.character
    if amount <= 0 or char.dead:
        return
    if char.hp <= 0:
        char.death_save_failures = min(3, char.death_save_failures + (2 if critical else 1))
        _event(result, "hp", f"{source} strikes you while you are down.")
        _check_death(char, result)
        return
    lost = min(amount, char.hp)
    char.hp -= lost
    _event(result, "hp", f"You take {amount} damage from {source} ({char.hp}/{char.max_hp} HP).",
           delta=-lost)
    if char.hp == 0:
        _add_condition(char, "unconscious")
        char.death_save_successes = 0
        char.death_save_failures = 0
        _event(result, "condition", "You fall unconscious.")
        if state.combat.active:
            _end_combat(state)
            _event(result, "combat", "Your foes withdraw or drag you off. The fight is over.")


def _check_death(char: Character, result: EngineResult) -> None:
    if char.death_save_failures >= 3 and not char.dead:
        char.dead = True
        _event(result, "death", f"{char.name} has died.")


def _wake(char: Character) -> None:
    char.conditions = [c for c in char.conditions if c != "unconscious"]
    char.death_save_successes = 0
    char.death_save_failures = 0


def _heal(state: GameState, amount: int, result: EngineResult, source: str) -> None:
    char = state.character
    if amount <= 0 or char.dead:
        return
    was_down = char.hp <= 0
    gained = min(amount, char.max_hp - char.hp)
    char.hp += gained
    if was_down and char.hp > 0:
        _wake(char)
        _event(result, "condition", "You regain consciousness.")
    if gained:
        _event(result, "hp", f"{source} restores {gained} HP ({char.hp}/{char.max_hp}).",
               delta=gained)


def _set_slots(char: Character, caster: str | None) -> None:
    used = {slot.level: slot.used for slot in char.spell_slots}
    char.spell_slots = [
        SpellSlot(level=level, max=count, used=min(count, used.get(level, 0)))
        for level, count in rules.slots_for(caster, char.level)
    ]


def _award_xp(state: GameState, amount: int, result: EngineResult) -> None:
    char = state.character
    if amount <= 0 or char.dead:
        return
    char.xp += amount
    _event(result, "xp", f"You gain {amount} XP.", delta=amount)
    data = rules.CLASSES.get(char.class_name)
    if not data:
        return
    while char.level < MAX_LEVEL and char.xp >= rules.XP_THRESHOLDS[char.level]:
        char.level += 1
        gain = max(1, data["hit_die"] // 2 + 1 + _ability(char, "con"))
        if "Dwarven Toughness" in char.features:
            gain += 1
        char.max_hp += gain
        if char.hp > 0:
            char.hp += gain
        char.hit_dice_remaining = min(char.level, char.hit_dice_remaining + 1)
        char.proficiency_bonus = 2 + (char.level - 1) // 4
        _set_slots(char, data["caster"])
        for feature in data["features"].get(char.level, []):
            if feature not in char.features and feature + rules.SPENT not in char.features:
                char.features.append(feature)
        _event(result, "level_up", f"You reach level {char.level}! (+{gain} max HP)",
               delta=char.level)


# ------------------------------------------------------------ setup

def options() -> dict:
    return {
        "species": [
            {"name": name, "description": data[0]} for name, data in rules.SPECIES.items()
        ],
        "classes": [
            {"name": name, "description": data["description"], "hit_die": data["hit_die"]}
            for name, data in rules.CLASSES.items()
        ],
    }


def _lookup(table: dict, value: str, what: str) -> str:
    wanted = (value or "").strip().lower()
    for name in table:
        if name.lower() == wanted:
            return name
    raise ValueError(f"unknown {what}: {value!r}")


def _armor_class(data: dict, scores: dict[str, int]) -> int:
    base, dex_cap, extra, shield = data["armor"]
    dex = _mod(scores["dex"])
    if dex_cap is not None:
        dex = min(dex, dex_cap)
    return base + dex + (_mod(scores[extra]) if extra else 0) + shield


def new_game(
    name: str, species: str, class_name: str, rng: random.Random | None = None
) -> GameState:
    name = " ".join((name or "").split())
    if not name or len(name) > MAX_NAME:
        raise ValueError("name must be 1 to 40 characters")
    species = _lookup(rules.SPECIES, species, "species")
    class_name = _lookup(rules.CLASSES, class_name, "class")
    _, bonuses, species_skills, species_features = rules.SPECIES[species]
    data = rules.CLASSES[class_name]

    scores = dict(zip(data["priority"], rules.STANDARD_ARRAY))
    for ability, bonus in bonuses.items():
        scores[ability] += bonus
    max_hp = data["hit_die"] + _mod(scores["con"]) + ("Dwarven Toughness" in species_features)

    char = Character(
        name=name, species=species, class_name=class_name,
        abilities=AbilityScores(**scores), hp=max_hp, max_hp=max_hp,
        ac=_armor_class(data, scores),
        skill_proficiencies=list(dict.fromkeys(data["skills"] + species_skills)),
        save_proficiencies=list(data["saves"]),
        spells=list(data["spells"]),
        features=list(data["features"].get(1, [])) + list(species_features),
        gold=data["gold"],
        inventory=[Item(name=n, quantity=q) for n, q in data["items"] + rules.COMMON_ITEMS],
    )
    _set_slots(char, data["caster"])

    # uuid4 is used even with a seeded rng so ids never collide.
    return GameState(
        id=uuid.uuid4().hex,
        character=char,
        location=rules.STARTING_LOCATION,
        quests=[Quest(name=rules.MAIN_QUEST, note=rules.MAIN_QUEST_NOTE, main=True)],
        shards=[Shard(name=n) for n in rules.SHARDS],
        approval={npc: 0 for npc in rules.STARTING_NPCS},
        choices=list(rules.OPENING_CHOICES),
        log=[LogEntry(turn=0, action="", narrative=rules.OPENING_SCENE)],
    )


# ------------------------------------------------------------ turn resolution

def _player_cap(level: int, slot: int) -> int:
    return 18 + 4 * level + 12 * slot


def _enemy_cap(level: int) -> int:
    return 10 + 4 * level


def _trap_cap(level: int) -> int:
    return 10 + 6 * level


def _death_save(state: GameState, rng: random.Random) -> EngineResult:
    char = state.character
    result = EngineResult()
    _add_condition(char, "unconscious")
    if state.combat.active:
        _end_combat(state)
    die = dice.roll_die(20, rng)
    result.rolls.append(DiceRoll(
        kind="death_save", actor=char.name, label="Death saving throw", dice=[die], kept=die,
        total=die, target=10, target_label="DC", success=die >= 10,
        critical=die == 20, fumble=die == 1,
    ))
    if die == 20:
        _heal(state, 1, result, "Sheer will")
        return result
    if die >= 10:
        char.death_save_successes = min(3, char.death_save_successes + 1)
        _event(result, "info", f"Death save success ({char.death_save_successes}/3).")
    else:
        char.death_save_failures = min(3, char.death_save_failures + (2 if die == 1 else 1))
        _event(result, "info", f"Death save failure ({char.death_save_failures}/3).")
    if char.death_save_successes >= 3:
        _event(result, "info", "You stabilize.")
        _heal(state, 1, result, "Rest")
    _check_death(char, result)
    return result


def _find_slot(char: Character, level: int) -> SpellSlot | None:
    open_slots = [s for s in char.spell_slots if s.level >= level and s.used < s.max]
    return min(open_slots, key=lambda s: s.level, default=None)


def _join_combat(
    state: GameState, specs: list, rng: random.Random, result: EngineResult
) -> None:
    room = MAX_ENEMIES - len(state.combat.enemies)
    specs = specs[: max(0, room)]
    if not specs:
        return
    char = state.character
    if not state.combat.active:
        roll = dice.roll_die(20, rng)
        dex = _ability(char, "dex")
        state.combat = Combat(active=True, round=1, player_initiative=roll + dex)
        result.rolls.append(DiceRoll(
            kind="initiative", actor=char.name, label="Initiative", dice=[roll], kept=roll,
            modifier=dex, total=roll + dex,
        ))
        _event(result, "combat", "Combat begins!")
    for spec in specs:
        base = _text(spec.name, MAX_NAME) or "Stranger"
        name, number = base, 2
        taken = {e.name.lower() for e in state.combat.enemies}
        while name.lower() in taken:
            name, number = f"{base} {number}", number + 1
        dex = _clamp(spec.dex_modifier, -5, 5)
        roll = dice.roll_die(20, rng)
        hp = _clamp(spec.hp, 1, 300)
        formula = _bounded(spec.damage_formula, _enemy_cap(char.level)) or dice.Formula(1, 6)
        state.combat.enemies.append(Enemy(
            name=name, ac=_clamp(spec.ac, 8, 25), hp=hp, max_hp=hp,
            attack_bonus=_clamp(spec.attack_bonus, -1, 12),
            damage_formula=str(formula), initiative=roll + dex,
        ))
        result.rolls.append(DiceRoll(
            kind="initiative", actor=name, label="Initiative", dice=[roll], kept=roll,
            modifier=dex, total=roll + dex,
        ))
        _event(result, "combat", f"{name} joins the fight.")


def _target(state: GameState, name: str | None) -> Enemy | None:
    living = [e for e in state.combat.enemies if e.hp > 0]
    wanted = (name or "").strip().lower()
    for enemy in living:
        if enemy.name.lower() == wanted:
            return enemy
    return living[0] if living else None


def _hurt_enemy(state: GameState, enemy: Enemy, amount: int, result: EngineResult) -> None:
    enemy.hp = max(0, enemy.hp - amount)
    _event(result, "combat", f"{enemy.name} takes {amount} damage.", delta=-amount)
    if enemy.hp:
        return
    xp = _clamp(
        enemy.max_hp * 2 + max(0, enemy.ac - 10) * 5 + max(0, enemy.attack_bonus) * 5, 10, 1000
    )
    state.combat.enemies.remove(enemy)
    _event(result, "combat", f"{enemy.name} is defeated.")
    _award_xp(state, xp, result)
    if not state.combat.enemies:
        _end_combat(state)
        _event(result, "combat", "The fight is won.")


def _attack_ability(char: Character, ruling: ArbiterRuling) -> str:
    casting = rules.CLASSES.get(char.class_name, {}).get("casting")
    if ruling.ability in ("str", "dex") or (casting and ruling.ability == casting):
        return ruling.ability
    if casting and ruling.spell_slot_level > 0:
        return casting
    return max(("str", "dex"), key=lambda a: _ability(char, a))


def _damage_target(
    state: GameState, enemy: Enemy, ruling: ArbiterRuling, rng: random.Random,
    result: EngineResult, critical: bool = False,
) -> None:
    char = state.character
    slot = _clamp(ruling.spell_slot_level, 0, 9)
    formula = _bounded(ruling.damage_formula, _player_cap(char.level, slot))
    if formula is None:
        # An attack that hits always does something, even with a bad formula.
        formula = dice.Formula(1, 4, max(0, _ability(char, _attack_ability(char, ruling))))
    roll = _roll_formula(formula, rng, char.name, f"Damage to {enemy.name}", critical=critical)
    result.rolls.append(roll)
    _hurt_enemy(state, enemy, roll.total, result)


def _attack(
    state: GameState, ruling: ArbiterRuling, rng: random.Random, result: EngineResult
) -> None:
    char = state.character
    enemy = _target(state, ruling.target)
    if enemy is None:
        _event(result, "info", "There is nothing hostile to strike.")
        return
    ability = _attack_ability(char, ruling)
    modifier = _ability(char, ability) + char.proficiency_bonus
    advantage = _player_advantage(char, "attack", ability, ruling.advantage)
    raw, kept = _d20(rng, advantage)
    hit = kept == 20 or (kept != 1 and kept + modifier >= enemy.ac)
    result.rolls.append(DiceRoll(
        kind="attack", actor=char.name, label=f"Attack on {enemy.name}", dice=raw, kept=kept,
        modifier=modifier, total=kept + modifier, target=enemy.ac, target_label="AC",
        success=hit, critical=kept == 20, fumble=kept == 1, advantage=advantage,
    ))
    if hit:
        _damage_target(state, enemy, ruling, rng, result, critical=kept == 20)


def _check(
    state: GameState, ruling: ArbiterRuling, rng: random.Random, result: EngineResult
) -> bool:
    """Roll an ability check, skill check or saving throw. Returns success."""
    char = state.character
    skill = " ".join((ruling.skill or "").lower().replace("_", " ").split())
    proficient = False
    if ruling.roll_type == "saving_throw":
        ability = ruling.ability or "dex"
        proficient = ability in char.save_proficiencies
        label = f"{ability.upper()} saving throw"
    elif ruling.roll_type == "skill_check" and skill in rules.SKILLS:
        ability = rules.SKILLS[skill]
        proficient = skill in char.skill_proficiencies
        label = f"{skill.title()} check"
    else:
        ability = ruling.ability or rules.SKILLS.get(skill, "wis")
        label = f"{ability.upper()} check"
    modifier = _ability(char, ability) + (char.proficiency_bonus if proficient else 0)
    dc = _clamp(12 if ruling.dc is None else ruling.dc, 5, 30)
    advantage = _player_advantage(char, ruling.roll_type, ability, ruling.advantage)
    raw, kept = _d20(rng, advantage)
    success = kept + modifier >= dc
    result.rolls.append(DiceRoll(
        kind="save" if ruling.roll_type == "saving_throw" else "check",
        actor=char.name, label=label, dice=raw, kept=kept, modifier=modifier,
        total=kept + modifier, target=dc, target_label="DC", success=success,
        critical=kept == 20, fumble=kept == 1, advantage=advantage,
    ))
    return success


def _healing(
    state: GameState, ruling: ArbiterRuling, slot: int, item_name: str | None,
    rng: random.Random, result: EngineResult,
) -> None:
    char = state.character
    formula = None
    source = "Healing"
    if slot:
        cap = 8 * slot + 5
        formula = _bounded(ruling.healing_formula, cap)
        source = "Your magic"
    elif item_name:
        words = _words(item_name)
        if "potion" in words and "healing" in words:
            cap = 40 if "superior" in words else 20 if "greater" in words else 10
        else:
            cap = 4
        formula = _bounded(ruling.healing_formula, cap)
        source = item_name
    elif ruling.roll_type == "none" and char.hp < char.max_hp:
        if "Second Wind" in char.features:
            char.features[char.features.index("Second Wind")] = "Second Wind" + rules.SPENT
            formula = dice.Formula(1, 10, min(char.level, 20))
            source = "Second Wind"
        elif "Lay on Hands" in char.features:
            char.features[char.features.index("Lay on Hands")] = "Lay on Hands" + rules.SPENT
            _heal(state, 5 * char.level, result, "Lay on Hands")
            return
    if formula is None:
        _event(result, "info", "You have nothing that can heal you right now.")
        return
    roll = _roll_formula(formula, rng, char.name, source, kind="healing")
    result.rolls.append(roll)
    _heal(state, roll.total, result, source)


def _rest(state: GameState, kind: str, rng: random.Random, result: EngineResult) -> None:
    char = state.character
    if state.combat.active:
        _event(result, "info", "You cannot rest in the middle of a fight.")
        return
    data = rules.CLASSES.get(char.class_name, {})
    restored = rules.LONG_REST_FEATURES if kind == "long" else rules.SHORT_REST_FEATURES
    spent = {name + rules.SPENT: name for name in restored}
    char.features = [spent.get(f, f) for f in char.features]
    if kind == "long":
        _event(result, "rest", "You finish a long rest.")
        for slot in char.spell_slots:
            slot.used = 0
        char.hit_dice_remaining = char.level
        char.conditions = [c for c in char.conditions if c not in ("prone", "frightened")]
        _heal(state, char.max_hp, result, "A long rest")
        return
    _event(result, "rest", "You take a short rest.")
    if data.get("caster") == "pact":
        for slot in char.spell_slots:
            slot.used = 0
    if char.hp >= char.max_hp or char.hit_dice_remaining <= 0:
        return
    char.hit_dice_remaining -= 1
    formula = dice.Formula(1, data.get("hit_die", 8), _ability(char, "con"))
    roll = _roll_formula(formula, rng, char.name, "Hit die", kind="healing")
    roll.total = max(1, roll.total)
    result.rolls.append(roll)
    _heal(state, roll.total, result, "A short rest")


def _enemy_turns(state: GameState, rng: random.Random, result: EngineResult) -> None:
    char = state.character
    conditions = set(char.conditions)
    advantage = _combine(
        "normal",
        bool(conditions & {"prone", "restrained", "blinded", "stunned", "paralyzed"}),
        "invisible" in conditions,
    )
    for enemy in sorted(state.combat.enemies, key=lambda e: -e.initiative):
        if char.hp <= 0 or not state.combat.active:
            break
        raw, kept = _d20(rng, advantage)
        total = kept + enemy.attack_bonus
        hit = kept == 20 or (kept != 1 and total >= char.ac)
        result.rolls.append(DiceRoll(
            kind="attack", actor=enemy.name, label=f"{enemy.name} attacks", dice=raw,
            kept=kept, modifier=enemy.attack_bonus, total=total, target=char.ac,
            target_label="AC", success=hit, critical=kept == 20, fumble=kept == 1,
            advantage=advantage,
        ))
        if not hit:
            continue
        formula = _bounded(enemy.damage_formula, _enemy_cap(char.level)) or dice.Formula(1, 6)
        damage = _roll_formula(
            formula, rng, enemy.name, f"{enemy.name} damage", critical=kept == 20
        )
        result.rolls.append(damage)
        _damage_player(state, damage.total, result, enemy.name, critical=kept == 20)


def resolve_ruling(
    state: GameState, ruling: ArbiterRuling, rng: random.Random | None = None
) -> EngineResult:
    """Carry out one player action. Mutates state."""
    rng = rng or random.Random()
    char = state.character
    if char.dead:
        return EngineResult(blocked="You are dead and cannot act.")
    if char.hp <= 0:
        return _death_save(state, rng)

    # Check every cost before paying any, so a blocked action changes nothing.
    level = max(0, ruling.spell_slot_level)
    slot = None
    if level:
        slot = _find_slot(char, level)
        if slot is None:
            return EngineResult(blocked="You have no spell slot of that level left.")
    item = None
    if ruling.consumes_item and ruling.consumes_item.strip():
        item = _find_item(char, ruling.consumes_item)
        if item is None:
            return EngineResult(blocked=f"You do not have {_text(ruling.consumes_item, 60)}.")

    result = EngineResult()
    if slot:
        slot.used += 1
        _event(result, "info", f"You spend a level {slot.level} spell slot.")
    item_name = None
    if item:
        item_name = item.name
        item.quantity -= 1
        if item.quantity <= 0:
            char.inventory.remove(item)
        _event(result, "item", f"You use up: {item_name}.", delta=-1)

    if state.combat.active:
        state.combat.round += 1
    _join_combat(state, ruling.new_enemies, rng, result)

    success = True
    if ruling.roll_type == "attack":
        _attack(state, ruling, rng, result)
    elif ruling.roll_type != "none":
        success = _check(state, ruling, rng, result)
        if not success:
            trap = _bounded(ruling.fail_damage_formula, _trap_cap(char.level))
            if trap:
                roll = _roll_formula(trap, rng, char.name, "Damage taken")
                result.rolls.append(roll)
                _damage_player(state, roll.total, result, "the hazard")

    # Damage without an attack roll: auto-hit spells, thrown items, clever checks.
    if ruling.roll_type != "attack" and ruling.damage_formula and state.combat.active:
        if ruling.roll_type in ("ability_check", "skill_check"):
            allowed = success
        else:
            allowed = ruling.roll_type == "none" and bool(slot or item_name or char.spells)
        enemy = _target(state, ruling.target)
        if allowed and enemy and char.hp > 0:
            _damage_target(state, enemy, ruling, rng, result)

    if ruling.healing_formula and char.hp > 0:
        _healing(state, ruling, slot.level if slot else 0, item_name, rng, result)

    if ruling.ends_combat and state.combat.active and success:
        _end_combat(state)
        _event(result, "combat", "The fight ends.")

    if ruling.rest != "none" and char.hp > 0:
        _rest(state, ruling.rest, rng, result)

    if state.combat.active:
        _enemy_turns(state, rng, result)
    return result


# ------------------------------------------------------------ world and plot

def _all_resolved(state: GameState) -> bool:
    return bool(state.shards) and all(s.status in RESOLVED for s in state.shards)


def _finish_main_quest(state: GameState, result: EngineResult) -> None:
    if not _all_resolved(state):
        return
    for quest in state.quests:
        if quest.main and quest.status != "completed":
            quest.status = "completed"
            _event(result, "quest", f"Quest completed: {quest.name}. The eclipse clock halts.")


def _apply_items(char: Character, delta: WorldDelta, result: EngineResult) -> None:
    for change in delta.items[:10]:
        name = _text(change.name, 60)
        quantity = _clamp(change.quantity, -20, 10)
        if not name or not quantity:
            continue
        item = _find_item(char, name)
        if quantity > 0:
            if item:
                item.quantity = min(999, item.quantity + quantity)
                name = item.name
            elif len(char.inventory) < MAX_INVENTORY:
                char.inventory.append(Item(name=name, quantity=quantity))
            else:
                continue
            _event(result, "item", f"Gained {name} x{quantity}.", delta=quantity)
        elif item:
            lost = min(item.quantity, -quantity)
            item.quantity -= lost
            if item.quantity <= 0:
                char.inventory.remove(item)
            _event(result, "item", f"Lost {item.name} x{lost}.", delta=-lost)


def _apply_conditions(char: Character, delta: WorldDelta, result: EngineResult) -> None:
    # HP state (unconscious, dead) belongs to the engine alone.
    for raw in delta.conditions_removed[:6]:
        name = _text(raw, 30).lower()
        if name in char.conditions and not (name == "unconscious" and char.hp <= 0):
            char.conditions.remove(name)
            _event(result, "condition", f"No longer {name}.")
    for raw in delta.conditions_added[:6]:
        name = _text(raw, 30).lower()
        if name in ("", "unconscious", "dead", "stable") or len(char.conditions) >= MAX_CONDITIONS:
            continue
        if _add_condition(char, name):
            _event(result, "condition", f"You are now {name}.")


def _apply_approval(
    state: GameState, changes: list[ApprovalChange], result: EngineResult
) -> None:
    known = {npc.lower(): npc for npc in state.approval}
    totals: dict[str, int] = {}
    for change in changes[:8]:
        npc = _text(change.npc, MAX_NAME)
        if not npc:
            continue
        npc = known.setdefault(npc.lower(), npc)
        totals[npc] = totals.get(npc, 0) + _clamp(change.delta, -15, 15)
    for npc, amount in totals.items():
        if npc not in state.approval and len(state.approval) >= MAX_NPCS:
            continue
        old = state.approval.get(npc, 0)
        new = _clamp(old + _clamp(amount, -15, 15), -100, 100)
        state.approval[npc] = new
        applied = new - old
        if applied:
            verb = "approves" if applied > 0 else "disapproves"
            _event(result, "approval", f"{npc} {verb} ({applied:+d})", npc=npc, delta=applied)


def _apply_quests(state: GameState, delta: WorldDelta, result: EngineResult) -> None:
    main_words = _words(rules.MAIN_QUEST)
    for update in delta.quests[:8]:
        name = _text(update.name, 80)
        note = _text(update.note)
        if not name:
            continue
        words = _words(name)
        quest = next(
            (q for q in state.quests if _words(q.name) == words or (q.main and words == main_words)),
            None,
        )
        if quest is None:
            if sum(not q.main for q in state.quests) >= MAX_SIDE_QUESTS:
                continue
            state.quests.append(Quest(name=name, status=update.status, note=note))
            _event(result, "quest", f"New quest: {name}.")
            continue
        if note:
            quest.note = note
        # Only the shards can finish the main quest, and nothing can fail it.
        if not quest.main and quest.status != update.status:
            quest.status = update.status
            _event(result, "quest", f"Quest {update.status}: {quest.name}.")


def _apply_shards(state: GameState, delta: WorldDelta, result: EngineResult) -> None:
    for update in delta.shards[:6]:
        words = set(re.findall(r"[a-z]+", update.shard.lower()))
        matches = [i for i, key in enumerate(rules.SHARD_KEYS) if key in words]
        if len(matches) != 1:
            continue
        wanted = rules.SHARDS[matches[0]]
        shard = next((s for s in state.shards if s.name == wanted), None)
        if shard is None or shard.status == update.status or shard.status in FINAL:
            continue
        if update.status == "hidden" or (shard.status == "claimed" and update.status == "located"):
            continue
        shard.status = update.status
        _event(result, "shard", f"{shard.name}: {shard.status}.")


def apply_world_delta(
    state: GameState, delta: WorldDelta, rng: random.Random | None = None
) -> EngineResult:
    """Apply the World agent's proposal, clamped. Mutates state."""
    result = EngineResult()
    char = state.character

    location = _text(delta.location or "", 80)
    if location and location != state.location:
        state.location = location
        _event(result, "location", f"You are now in {location}.")

    gold = _clamp(delta.gold_change, -1000, 500)
    new_gold = max(0, char.gold + gold)
    if new_gold != char.gold:
        change = new_gold - char.gold
        char.gold = new_gold
        _event(result, "gold", f"{change:+d} gold ({new_gold} total).", delta=change)

    _apply_items(char, delta, result)
    _apply_conditions(char, delta, result)
    _apply_approval(state, delta.approval, result)
    _apply_quests(state, delta, result)
    _apply_shards(state, delta, result)
    _finish_main_quest(state, result)

    for raw in delta.notes[:8]:
        note = _text(raw)
        if note and note not in state.world_notes:
            state.world_notes.append(note)
    state.world_notes = state.world_notes[-MAX_NOTES:]

    _award_xp(state, _clamp(delta.xp_gained, 0, 500), result)
    return result


def apply_plot(state: GameState, whisper: PlotWhisper) -> list[GameEvent]:
    """Advance the Blood Eclipse clock. Mutates state."""
    result = EngineResult()
    _finish_main_quest(state, result)
    if _all_resolved(state):
        return result.events
    old = state.threat
    state.threat = min(100, old + _clamp(whisper.threat_delta, 0, 5))
    moved = state.threat - old
    if moved:
        _event(result, "threat", f"The Blood Eclipse draws closer ({state.threat}/100).",
               delta=moved)
        if state.threat >= 100:
            _event(result, "threat",
                   "The Blood Eclipse has begun. The moon turns red, and Vaelor stirs.")
    return result.events
