import random

import pytest

from dnd import engine, rules
from dnd.models import (
    ApprovalChange, ArbiterRuling, EnemySpec, Item, ItemChange, PlotWhisper, QuestUpdate,
    ShardUpdate, WorldDelta,
)


class Scripted(random.Random):
    """Returns the scripted die results in order; fails if the script runs out."""

    def __init__(self, *values):
        super().__init__(0)
        self.values = list(values)

    def randint(self, a, b):
        assert self.values, "unexpected extra die roll"
        value = self.values.pop(0)
        assert a <= value <= b
        return value


def ruling(**kw):
    base = dict(
        reasoning="r", roll_type="none", skill=None, ability=None, proficient=False,
        advantage="normal", dc=None, target=None, damage_formula=None,
        fail_damage_formula=None, spell_slot_level=0, healing_formula=None,
        consumes_item=None, new_enemies=[], ends_combat=False, rest="none",
    )
    return ArbiterRuling(**(base | kw))


def delta(**kw):
    base = dict(
        location=None, xp_gained=0, gold_change=0, items=[], conditions_added=[],
        conditions_removed=[], approval=[], quests=[], shards=[], notes=[],
    )
    return WorldDelta(**(base | kw))


def enemy(name="Goblin", ac=12, hp=20, attack_bonus=4, damage="1d6+2", dex=0):
    return EnemySpec(name=name, ac=ac, hp=hp, attack_bonus=attack_bonus,
                     damage_formula=damage, dex_modifier=dex)


def game(cls="Fighter", species="Human"):
    return engine.new_game("Tess", species, cls)


def fight(state, *specs, rolls=None):
    """Start combat without letting the enemies hit (they roll natural 1s)."""
    specs = specs or (enemy(),)
    values = [10] + [5] * len(specs) + [1] * len(specs)
    engine.resolve_ruling(state, ruling(new_enemies=list(specs)), Scripted(*(rolls or values)))


# ------------------------------------------------------------ setup

def test_options_and_every_combination():
    opts = engine.options()
    assert len(opts["classes"]) == 12 and len(opts["species"]) == 9
    for species in opts["species"]:
        for cls in opts["classes"]:
            state = engine.new_game("A", species["name"], cls["name"])
            c = state.character
            assert c.hp == c.max_hp > 0 and c.ac >= 9 and c.inventory and c.features
            assert set(c.skill_proficiencies) <= set(rules.SKILLS)


def test_new_game_contents():
    state = engine.new_game("  Tess  ", "human", "wizard")
    c = state.character
    assert c.name == "Tess" and c.abilities.int_ == 16 and c.max_hp == 8
    assert [(s.level, s.max) for s in c.spell_slots] == [(1, 2)]
    assert len(state.id) == 32 and state.location == "Ashveil"
    assert state.quests[0].main and state.quests[0].name == "The Sundered Oath"
    assert len(state.shards) == 3 and {s.status for s in state.shards} == {"hidden"}
    assert 3 <= len(state.choices) <= 4
    entry = state.log[0]
    assert entry.turn == 0 and entry.action == "" and "Vaelor" in entry.narrative
    assert not any(ch in entry.narrative for ch in "\u2013\u2014")


@pytest.mark.parametrize("args", [
    ("", "Human", "Fighter"), ("   ", "Human", "Fighter"), ("x" * 41, "Human", "Fighter"),
    ("A", "Orc", "Fighter"), ("A", "Human", "Pirate"),
])
def test_new_game_invalid(args):
    with pytest.raises(ValueError):
        engine.new_game(*args)


# ------------------------------------------------------------ checks

def test_skill_uses_sheet_not_hint():
    state = game()  # STR 16, proficient in athletics
    r = engine.resolve_ruling(
        state, ruling(roll_type="skill_check", skill="athletics", dc=15), Scripted(10))
    assert (r.rolls[0].modifier, r.rolls[0].total, r.rolls[0].success) == (5, 15, True)
    r = engine.resolve_ruling(
        state, ruling(roll_type="skill_check", skill="arcana", proficient=True, dc=10),
        Scripted(10))
    assert r.rolls[0].modifier == -1  # INT 9, no proficiency


def test_save_proficiency_and_dc_clamp():
    state = game()
    r = engine.resolve_ruling(
        state, ruling(roll_type="saving_throw", ability="con", dc=99), Scripted(20))
    roll = r.rolls[0]
    assert roll.kind == "save" and roll.target == 30 and roll.modifier == 4
    assert roll.critical and not roll.success
    r = engine.resolve_ruling(
        state, ruling(roll_type="ability_check", ability="str", dc=-4), Scripted(1))
    assert r.rolls[0].target == 5 and r.rolls[0].fumble and not r.rolls[0].success


@pytest.mark.parametrize("asked,conditions,dice_count,kept", [
    ("advantage", [], 2, 15), ("disadvantage", [], 2, 4),
    ("normal", ["poisoned"], 2, 4), ("advantage", ["frightened"], 1, 4),
])
def test_advantage(asked, conditions, dice_count, kept):
    state = game()
    state.character.conditions = conditions
    r = engine.resolve_ruling(
        state, ruling(roll_type="ability_check", ability="str", advantage=asked, dc=10),
        Scripted(4, 15))
    assert len(r.rolls[0].dice) == dice_count and r.rolls[0].kept == kept


def test_fail_damage_is_clamped():
    state = game()
    state.character.hp = state.character.max_hp = 100
    r = engine.resolve_ruling(
        state, ruling(roll_type="saving_throw", ability="dex", dc=20,
                      fail_damage_formula="40d100"), random.Random(3))
    assert 0 < 100 - state.character.hp <= 16 and r.rolls[1].kind == "damage"


# ------------------------------------------------------------ costs

def test_no_slot_blocks_with_no_side_effects():
    for state, level in ((game("Fighter"), 1), (game("Wizard"), 3)):
        before = state.model_dump()
        r = engine.resolve_ruling(
            state, ruling(spell_slot_level=level, new_enemies=[enemy()],
                          consumes_item="Potion of Healing"), Scripted())
        assert r.blocked and not r.rolls and not r.events
        assert state.model_dump() == before


def test_missing_item_blocks_without_spending_slot():
    state = game("Wizard")
    before = state.model_dump()
    r = engine.resolve_ruling(
        state, ruling(spell_slot_level=1, consumes_item="Wand of Doom"), Scripted())
    assert r.blocked and state.model_dump() == before


def test_slot_consumed_then_exhausted():
    state = game("Wizard")
    for _ in range(2):
        assert not engine.resolve_ruling(state, ruling(spell_slot_level=1), Scripted()).blocked
    assert engine.resolve_ruling(state, ruling(spell_slot_level=1), Scripted()).blocked


def test_potion_heals_capped_and_loose_item_name():
    state = game()
    state.character.max_hp = state.character.hp = 50
    state.character.hp = 1
    r = engine.resolve_ruling(
        state, ruling(consumes_item="healing potion", healing_formula="40d100"),
        Scripted(8))
    assert not r.blocked and state.character.hp <= 11
    assert not any(i.name == "Potion of Healing" for i in state.character.inventory)


def test_unbacked_healing_ignored():
    state = game("Rogue")
    state.character.hp = 1
    r = engine.resolve_ruling(state, ruling(healing_formula="10d8"), Scripted())
    assert state.character.hp == 1 and r.events[0].kind == "info"


def test_second_wind_once_until_short_rest():
    state = game()
    state.character.hp = 1
    engine.resolve_ruling(state, ruling(healing_formula="10d10"), Scripted(5))
    assert state.character.hp == 7 and "Second Wind (spent)" in state.character.features
    engine.resolve_ruling(state, ruling(healing_formula="1d10"), Scripted())
    assert state.character.hp == 7
    engine.resolve_ruling(state, ruling(rest="short"), Scripted(2))
    assert "Second Wind" in state.character.features


# ------------------------------------------------------------ combat

def test_combat_start_clamps_and_initiative():
    state = game()
    spec = enemy(ac=99, hp=9999, attack_bonus=50, damage="40d100", dex=20)
    r = engine.resolve_ruling(
        state, ruling(new_enemies=[spec] * 10), Scripted(*[10] * 7, *[1] * 6))
    foes = state.combat.enemies
    assert len(foes) == 6 and len({e.name for e in foes}) == 6
    e = foes[0]
    assert (e.ac, e.hp, e.attack_bonus, e.initiative) == (25, 300, 12, 15)
    assert engine.dice.parse(e.damage_formula).maximum <= 14
    assert state.combat.active and state.combat.round == 1
    assert sum(x.kind == "initiative" for x in r.rolls) == 7


def test_invalid_enemy_formula_falls_back():
    state = game()
    fight(state, enemy(damage="rm -rf /"))
    assert state.combat.enemies[0].damage_formula == "1d6"


def test_enemies_attack_in_initiative_order():
    state = game()
    r = engine.resolve_ruling(
        state, ruling(new_enemies=[enemy("Slow"), enemy("Fast")]),
        Scripted(10, 2, 18, 1, 1))
    assert [x.actor for x in r.rolls if x.kind == "attack"] == ["Fast", "Slow"]


def test_attack_hit_by_name_and_round():
    state = game()
    fight(state, enemy("Orc"), enemy("Wolf"))
    r = engine.resolve_ruling(
        state, ruling(roll_type="attack", target="WOLF", damage_formula="1d8+3"),
        Scripted(10, 6, 1, 1))
    assert r.rolls[0].modifier == 5 and r.rolls[0].target_label == "AC"
    assert [e.hp for e in state.combat.enemies] == [20, 11]
    assert state.combat.round == 2


def test_critical_doubles_dice_and_nat_one_misses():
    state = game()
    fight(state, enemy(ac=25, hp=100))
    r = engine.resolve_ruling(
        state, ruling(roll_type="attack", damage_formula="1d8+3"), Scripted(20, 4, 5, 1))
    assert r.rolls[1].dice == [4, 5] and r.rolls[1].total == 12
    r = engine.resolve_ruling(
        state, ruling(roll_type="attack", damage_formula="1d8+3"), Scripted(1, 1))
    assert not r.rolls[0].success and state.combat.enemies[0].hp == 88


def test_damage_clamped_kill_gives_xp_and_ends_combat():
    state = game()
    fight(state, enemy(hp=300), enemy("Rat", hp=1))
    engine.resolve_ruling(
        state, ruling(roll_type="attack", damage_formula="40d100"), random.Random(5))
    assert state.combat.enemies[0].hp >= 300 - 44
    r = engine.resolve_ruling(
        state, ruling(roll_type="attack", target="rat", damage_formula="1d8"),
        Scripted(15, 8, 1))
    assert [e.name for e in state.combat.enemies] == ["Goblin"] and state.character.xp > 0
    state.combat.enemies[0].hp = 1
    r = engine.resolve_ruling(
        state, ruling(roll_type="attack", damage_formula="1d8"), Scripted(15, 8))
    assert not state.combat.active and not state.combat.enemies
    assert any(e.kind == "xp" for e in r.events)


def test_auto_hit_spell():
    state = game("Wizard")
    fight(state)
    engine.resolve_ruling(
        state, ruling(spell_slot_level=1, damage_formula="3d4+3"), Scripted(1, 2, 3, 1))
    assert state.combat.enemies[0].hp == 11


def test_ends_combat_only_on_success():
    state = game()
    fight(state)
    escape = ruling(roll_type="ability_check", ability="dex", dc=15, ends_combat=True)
    engine.resolve_ruling(state, escape, Scripted(2, 1))
    assert state.combat.active
    r = engine.resolve_ruling(state, escape, Scripted(19))
    assert not state.combat.active and len(r.rolls) == 1


def test_no_rest_in_combat():
    state = game()
    fight(state)
    state.character.hp = 2
    r = engine.resolve_ruling(state, ruling(rest="long"), Scripted(1))
    assert state.character.hp == 2 and any("cannot rest" in e.text for e in r.events)


def test_rests_restore():
    state = game("Wizard")
    c = state.character
    c.hp, c.spell_slots[0].used = 1, 2
    engine.resolve_ruling(state, ruling(rest="short"), Scripted(4))
    assert c.hit_dice_remaining == 0 and c.hp > 1 and c.spell_slots[0].used == 2
    engine.resolve_ruling(state, ruling(rest="long"), Scripted())
    assert (c.hp, c.spell_slots[0].used, c.hit_dice_remaining) == (c.max_hp, 0, 1)


# ------------------------------------------------------------ dying

def downed():
    state = game()
    state.character.hp = 1
    r = engine.resolve_ruling(
        state, ruling(new_enemies=[enemy("A"), enemy("B")]), Scripted(10, 15, 5, 19, 3))
    assert sum(x.kind == "attack" for x in r.rolls) == 1
    assert state.character.hp == 0 and "unconscious" in state.character.conditions
    assert not state.combat.active and not state.character.dead
    return state


def test_death_saves_fail_and_dead_cannot_act():
    state = downed()
    engine.resolve_ruling(state, ruling(roll_type="attack"), Scripted(1))
    assert state.character.death_save_failures == 2
    engine.resolve_ruling(state, ruling(), Scripted(5))
    assert state.character.dead
    assert engine.resolve_ruling(state, ruling(), Scripted()).blocked


def test_death_saves_stabilize_and_wake():
    state = downed()
    for _ in range(3):
        r = engine.resolve_ruling(state, ruling(), Scripted(12))
    c = state.character
    assert c.hp == 1 and "unconscious" not in c.conditions
    assert c.death_save_successes == c.death_save_failures == 0
    assert r.rolls[0].kind == "death_save"


def test_death_save_nat_20():
    state = downed()
    engine.resolve_ruling(state, ruling(), Scripted(20))
    assert state.character.hp == 1 and "unconscious" not in state.character.conditions


def test_world_cannot_remove_unconscious_or_add_dead():
    state = downed()
    engine.apply_world_delta(
        state, delta(conditions_removed=["unconscious"], conditions_added=["dead"]))
    assert state.character.conditions == ["unconscious"]


# ------------------------------------------------------------ world and plot

def test_world_clamps():
    state = game()
    r = engine.apply_world_delta(state, delta(
        location="x" * 500, xp_gained=10**9, gold_change=-10**9,
        items=[ItemChange(name="Gem", quantity=999), ItemChange(name="Torch", quantity=-999),
               ItemChange(name="Ghost", quantity=-1)],
        notes=[f"note {i} " + "y" * 300 for i in range(100)]))
    c = state.character
    assert len(state.location) == 80 and c.gold == 0 and c.xp == 500
    assert {i.name: i.quantity for i in c.inventory}["Gem"] == 10
    assert not any(i.name in ("Torch", "Ghost") for i in c.inventory)
    assert all(len(n) <= 120 for n in state.world_notes)
    assert c.level == 2 and any(e.kind == "level_up" for e in r.events)


def test_notes_keep_latest_40():
    state = game()
    for i in range(10):
        engine.apply_world_delta(state, delta(notes=[f"n{i}-{j}" for j in range(8)]))
    assert len(state.world_notes) == 40 and state.world_notes[-1] == "n9-7"


def test_level_up_details():
    state = game("Wizard")
    engine.apply_world_delta(state, delta(xp_gained=500))
    c = state.character
    assert (c.level, c.max_hp, c.hit_dice_remaining, c.proficiency_bonus) == (2, 14, 2, 2)
    assert c.spell_slots[0].max == 3
    for _ in range(12):
        engine.apply_world_delta(state, delta(xp_gained=500))
    assert c.level == 5 and c.proficiency_bonus == 3
    assert [(s.level, s.max) for s in c.spell_slots] == [(1, 4), (2, 3), (3, 2)]


def test_approval():
    state = game()
    change = ApprovalChange(npc="mira", delta=500, reason="r")
    r = engine.apply_world_delta(state, delta(approval=[change, change]))
    assert state.approval["Mira"] == 15
    assert (r.events[0].text, r.events[0].npc, r.events[0].delta) == (
        "Mira approves (+15)", "Mira", 15)
    for _ in range(20):
        engine.apply_world_delta(
            state, delta(approval=[ApprovalChange(npc="Mira", delta=-99, reason="r")]))
    assert state.approval["Mira"] == -100


def test_quests():
    state = game()
    engine.apply_world_delta(state, delta(quests=[
        QuestUpdate(name="the sundered oath", status="failed", note="bad")]))
    assert state.quests[0].status == "active" and state.quests[0].note == "bad"
    for i in range(30):
        engine.apply_world_delta(state, delta(quests=[
            QuestUpdate(name=f"Side {i}", status="active", note="")]))
    assert len(state.quests) == 21
    engine.apply_world_delta(state, delta(quests=[
        QuestUpdate(name="side 3", status="completed", note="done")]))
    assert state.quests[4].status == "completed"


def test_shards_and_clock_halt():
    state = game()
    engine.apply_world_delta(state, delta(shards=[
        ShardUpdate(shard="A Fourth Shard", status="destroyed"),
        ShardUpdate(shard="cinder shard", status="destroyed"),
        ShardUpdate(shard="Drowned", status="claimed")]))
    assert [s.status for s in state.shards] == ["destroyed", "claimed", "hidden"]
    engine.apply_world_delta(state, delta(shards=[
        ShardUpdate(shard="Cinder", status="hidden")]))
    assert state.shards[0].status == "destroyed" and len(state.shards) == 3
    assert engine.apply_plot(state, PlotWhisper(threat_delta=3, whisper=""))
    r = engine.apply_world_delta(state, delta(shards=[
        ShardUpdate(shard="The Hollow Shard", status="bargained")]))
    assert state.quests[0].status == "completed"
    assert any(e.kind == "quest" for e in r.events)
    assert engine.apply_plot(state, PlotWhisper(threat_delta=5, whisper="")) == []
    assert state.threat == 3


def test_threat_clamp_and_eclipse():
    state = game()
    engine.apply_plot(state, PlotWhisper(threat_delta=99, whisper=""))
    assert state.threat == 5
    engine.apply_plot(state, PlotWhisper(threat_delta=-9, whisper=""))
    assert state.threat == 5
    state.threat = 98
    events = engine.apply_plot(state, PlotWhisper(threat_delta=5, whisper=""))
    assert state.threat == 100 and "Blood Eclipse has begun" in events[-1].text
    assert engine.apply_plot(state, PlotWhisper(threat_delta=5, whisper="")) == []


def test_fuzz_invariants():
    rng = random.Random(7)
    for i in range(300):
        cls = rng.choice(list(rules.CLASSES))
        state = engine.new_game("F", "Dwarf", cls)
        state.character.inventory.append(Item(name="Bomb", quantity=3))
        for _ in range(30):
            engine.resolve_ruling(state, ruling(
                roll_type=rng.choice(["none", "attack", "ability_check", "saving_throw"]),
                dc=rng.randint(-50, 50), ability=rng.choice([None, "str", "int"]),
                damage_formula=rng.choice([None, "1d8", "40d100+100", "junk"]),
                fail_damage_formula=rng.choice([None, "2d6"]),
                healing_formula=rng.choice([None, "2d4+2"]),
                spell_slot_level=rng.choice([0, 0, 1, -3, 40]),
                consumes_item=rng.choice([None, "Bomb"]),
                new_enemies=rng.choice([[], [], [enemy(hp=rng.randint(-5, 50))]]),
                ends_combat=rng.random() < 0.1,
                rest=rng.choice(["none", "none", "short", "long"])), rng)
            c = state.character
            assert 0 <= c.hp <= c.max_hp
            assert all(0 <= s.used <= s.max for s in c.spell_slots)
            assert state.combat.active == bool(state.combat.enemies)
            assert all(e.hp > 0 for e in state.combat.enemies)
