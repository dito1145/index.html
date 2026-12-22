"""Pipeline tests with a fake client; the engine functions are stubbed per test."""

import asyncio
import json
import random
import types

import pytest

from dnd import engine, orchestrator
from dnd.models import DiceRoll, EngineResult, GameEvent
from dnd.orchestrator import DMError, Orchestrator
from tests.test_agents import RULING, STORY, make_state

DELTA = {
    "location": None, "xp_gained": 5, "gold_change": 0, "items": [], "conditions_added": [],
    "conditions_removed": [], "approval": [], "quests": [], "shards": [], "notes": [],
}
WHISPER = {"threat_delta": 2, "whisper": "A raven watches."}


class FakeClient:
    """Answers by the schema requested. A reply of None fails that agent."""

    def __init__(self, **replies):
        self.replies = {"ruling": RULING, "delta": DELTA, "whisper": WHISPER, "story": STORY, **replies}
        self.prompts = {}
        self.active = self.peak = 0
        self.messages = self
        self.beta = types.SimpleNamespace(messages=self)

    async def create(self, **kwargs):
        fields = kwargs["output_config"]["format"]["schema"]["properties"]
        kind = next(k for k, f in [
            ("ruling", "roll_type"), ("delta", "xp_gained"),
            ("whisper", "threat_delta"), ("story", "narrative"),
        ] if f in fields)
        self.prompts[kind] = kwargs["messages"][0]["content"]
        self.active += 1
        self.peak = max(self.peak, self.active)
        await asyncio.sleep(0)
        self.active -= 1
        reply = self.replies[kind]
        if reply is None:
            raise RuntimeError("boom")
        return types.SimpleNamespace(
            stop_reason="end_turn",
            content=[types.SimpleNamespace(type="text", text=json.dumps(reply))],
        )


@pytest.fixture
def fake_engine(monkeypatch):
    def resolve(state, ruling, rng=None):
        state.character.hp -= 1
        return EngineResult(
            rolls=[DiceRoll(kind="check", actor="Ayla", label="Stealth", dice=[13], kept=13, total=16)],
            events=[GameEvent(kind="hp", text="Ayla takes 1 damage")],
        )

    def apply_world(state, delta, rng=None):
        state.character.xp += delta.xp_gained
        return EngineResult(events=[GameEvent(kind="xp", text="+5 XP")])

    def apply_plot(state, whisper):
        state.threat += whisper.threat_delta
        return [GameEvent(kind="threat", text="The eclipse nears")]

    monkeypatch.setattr(orchestrator.engine, "resolve_ruling", resolve)
    monkeypatch.setattr(orchestrator.engine, "apply_world_delta", apply_world)
    monkeypatch.setattr(orchestrator.engine, "apply_plot", apply_plot)


def play(client, action="I sneak past", state=None):
    return asyncio.run(Orchestrator(client).play_turn(state or make_state(), action))


def test_full_turn(fake_engine):
    state = make_state()
    before = state.model_dump()
    client = FakeClient()
    result = play(client, state=state)

    assert state.model_dump() == before
    assert result.state.turn == 1
    assert (result.state.character.hp, result.state.character.xp, result.state.threat) == (8, 5, 2)
    assert result.state.choices == result.choices == STORY["choices"]
    entry = result.state.log[-1]
    assert (entry.turn, entry.action, entry.narrative) == (1, "I sneak past", "You wait.")
    assert [e.kind for e in entry.events] == ["hp", "xp", "threat"]
    assert entry.rolls == result.rolls
    assert client.peak == 2  # world and plot ran together
    assert "A raven watches." in client.prompts["story"]
    assert '"total":16' in client.prompts["story"]


@pytest.mark.parametrize("broken", ["delta", "whisper"])
def test_side_agent_failure_means_no_change(fake_engine, broken):
    result = play(FakeClient(**{broken: None}))
    kinds = [e.kind for e in result.events]
    if broken == "delta":
        assert result.state.character.xp == 0 and kinds == ["hp", "threat"]
    else:
        assert result.state.threat == 0 and kinds == ["hp", "xp"]


def test_engine_apply_failure_leaves_no_partial_change(fake_engine, monkeypatch):
    def half_apply(state, delta, rng=None):
        state.character.gold = 999
        raise ValueError("bad")

    monkeypatch.setattr(orchestrator.engine, "apply_world_delta", half_apply)
    result = play(FakeClient())
    assert result.state.character.gold == 0 and result.state.threat == 2


@pytest.mark.parametrize("broken", ["ruling", "story"])
def test_arbiter_or_narrator_failure_aborts(fake_engine, broken):
    state = make_state()
    before = state.model_dump()
    with pytest.raises(Exception) as err:
        play(FakeClient(**{broken: {"wrong": 1}}), state=state)
    assert isinstance(err.value, DMError) and err.value.status == 502
    assert state.model_dump() == before


def test_action_is_capped_and_outputs_have_no_long_dashes(fake_engine):
    story = {"narrative": "Dark\u2014cold.", "choices": ["Run\u2014now", "Hide", "Fight"]}
    client = FakeClient(story=story)
    result = play(client, "a" * 900 + "\u2014")
    assert len(result.state.log[-1].action) == 500
    assert not set("\u2013\u2014") & set(result.model_dump_json())


# ------------------------------------------------------------ against the real engine

def real_turn(client, state, action="x", seed=1):
    return asyncio.run(Orchestrator(client).play_turn(state, action, random.Random(seed)))


def hero(class_name="Fighter"):
    return engine.new_game("Ayla", "Human", class_name, random.Random(0))


def test_real_engine_fight():
    goblin = {"name": "Goblin\u2014Scout", "ac": 12, "hp": 7, "attack_bonus": 3,
              "damage_formula": "1d6+1", "dex_modifier": 2}
    ruling = {**RULING, "roll_type": "attack", "ability": "str", "target": "Goblin, Scout",
              "damage_formula": "1d8+3", "new_enemies": [goblin]}
    state = hero()
    result = real_turn(FakeClient(ruling=ruling), state, "I swing at the goblin")

    assert state.turn == 0 and not state.combat.active
    assert result.state.turn == 1 and len(result.state.log) == 2
    assert {"initiative", "attack"} <= {r.kind for r in result.rolls}
    assert any(e.kind == "threat" for e in result.events)
    assert result.state.threat == 2 and result.state.character.xp >= 5
    assert not set("\u2013\u2014") & set(result.model_dump_json())


def test_real_engine_potion_heals_and_is_used_once():
    ruling = {**RULING, "consumes_item": "Potion of Healing", "healing_formula": "2d4+2"}
    state = hero()
    state.character.hp = 1
    used = {**DELTA, "xp_gained": 0}
    result = real_turn(FakeClient(ruling=ruling, delta=used), state)

    assert result.state.character.hp > 1
    assert "Potion of Healing" not in [i.name for i in result.state.character.inventory]
    assert any(r.kind == "healing" for r in result.rolls)


def test_real_engine_blocked_action_reaches_the_narrator():
    client = FakeClient(ruling={**RULING, "consumes_item": "Wand of Wishes"})
    result = real_turn(client, hero())
    assert "You do not have Wand of Wishes." in client.prompts["story"]
    assert result.state.turn == 1


def test_real_engine_death_save_at_zero_hp():
    state = hero()
    state.character.hp = 0
    result = real_turn(FakeClient(), state)
    assert [r.kind for r in result.rolls] == ["death_save"]


def test_dead_character_makes_no_api_calls():
    state = hero()
    state.character.dead = True
    client = FakeClient()
    result = real_turn(client, state)

    assert client.prompts == {}
    assert result.choices == [] and result.state.choices == []
    assert result.state.turn == 1 and result.state.log[-1].narrative == result.narrative
    assert state.turn == 0


def test_dying_this_turn_leaves_no_choices():
    state = hero()
    state.character.hp = 0
    state.character.death_save_failures = 2
    for seed in range(50):
        result = real_turn(FakeClient(), state, seed=seed)
        if result.state.character.dead:
            assert result.choices == [] and result.state.choices == []
            return
    pytest.fail("no seed killed the character")
