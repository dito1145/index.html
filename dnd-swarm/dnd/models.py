"""Shared data contract between the engine, the agents, and the web layer.

Two kinds of model live here:
  * LLM output models (ArbiterRuling, WorldDelta, PlotWhisper). These are sent to
    the API as strict JSON schemas, so they avoid free-form dicts.
  * Game models (GameState and friends), owned and mutated only by Python.

No LLM output ever carries a die result or a final HP number. Agents propose
formulas and intentions; the engine rolls and applies them.
"""

from typing import Literal, Optional

from pydantic import BaseModel, Field

Ability = Literal["str", "dex", "con", "int", "wis", "cha"]
Advantage = Literal["normal", "advantage", "disadvantage"]
RollType = Literal["none", "ability_check", "skill_check", "saving_throw", "attack"]
ShardStatus = Literal["hidden", "located", "destroyed", "claimed", "bargained"]


# ---------------------------------------------------------------- Rules Arbiter

class EnemySpec(BaseModel):
    """A hostile creature that has just entered a fight."""
    name: str
    ac: int
    hp: int
    attack_bonus: int
    damage_formula: str = Field(description="Dice expression such as 1d6+2")
    dex_modifier: int


class ArbiterRuling(BaseModel):
    reasoning: str = Field(description="One sentence")
    roll_type: RollType
    skill: Optional[str] = Field(description="5e skill name in lowercase, or null")
    ability: Optional[Ability]
    proficient: bool
    advantage: Advantage
    dc: Optional[int] = Field(description="DC for checks and saves, null for attacks and no roll")
    target: Optional[str] = Field(description="Enemy name being attacked, or null")
    damage_formula: Optional[str] = Field(
        description="Attacks and damaging spells: dice only plus flat bonus, e.g. 1d8+3"
    )
    fail_damage_formula: Optional[str] = Field(
        description="Damage the player takes if this check or save fails, e.g. a trap"
    )
    spell_slot_level: int = Field(description="Slot level spent, 0 for none or cantrips")
    healing_formula: Optional[str] = Field(description="Healing on the player, or null")
    consumes_item: Optional[str] = Field(description="Inventory item used up, or null")
    new_enemies: list[EnemySpec] = Field(description="Creatures that turn hostile on this action")
    ends_combat: bool = Field(description="True if this action flees or peacefully ends a fight")
    rest: Literal["none", "short", "long"]


# ------------------------------------------------------------ World & State

class ItemChange(BaseModel):
    name: str
    quantity: int = Field(description="Positive to gain, negative to lose")


class ApprovalChange(BaseModel):
    npc: str
    delta: int
    reason: str


class QuestUpdate(BaseModel):
    name: str
    status: Literal["active", "completed", "failed"]
    note: str


class ShardUpdate(BaseModel):
    shard: str
    status: ShardStatus


class WorldDelta(BaseModel):
    location: Optional[str]
    xp_gained: int
    gold_change: int
    items: list[ItemChange]
    conditions_added: list[str]
    conditions_removed: list[str]
    approval: list[ApprovalChange]
    quests: list[QuestUpdate]
    shards: list[ShardUpdate]
    notes: list[str] = Field(description="New lasting world facts worth remembering")


# ------------------------------------------------------------ Plot Director

class PlotWhisper(BaseModel):
    threat_delta: int = Field(description="How far the Blood Eclipse clock moves, 0 to 5")
    whisper: str = Field(description="Hidden guidance for the narrator, may be empty")


# ------------------------------------------------------------ Narrator

class Narration(BaseModel):
    narrative: str = Field(description="2 to 3 tight second-person paragraphs")
    choices: list[str] = Field(description="3 to 4 short quick actions")


# ------------------------------------------------------------ Engine output

class DiceRoll(BaseModel):
    kind: Literal["check", "save", "attack", "damage", "initiative", "death_save", "healing"]
    actor: str
    label: str
    dice: list[int] = Field(description="Every raw die rolled, including a discarded d20")
    kept: Optional[int] = Field(default=None, description="The d20 used; null for damage/healing")
    sides: int = 20
    modifier: int = 0
    total: int
    target: Optional[int] = None
    target_label: Optional[Literal["DC", "AC"]] = None
    success: Optional[bool] = None
    critical: bool = False
    fumble: bool = False
    advantage: Advantage = "normal"
    formula: str = ""


EventKind = Literal[
    "approval", "hp", "xp", "level_up", "gold", "item", "condition", "quest",
    "shard", "threat", "location", "combat", "death", "rest", "info",
]


class GameEvent(BaseModel):
    kind: EventKind
    text: str
    npc: Optional[str] = None
    delta: Optional[int] = None


class EngineResult(BaseModel):
    rolls: list[DiceRoll] = Field(default_factory=list)
    events: list[GameEvent] = Field(default_factory=list)
    blocked: Optional[str] = Field(default=None, description="Why the action could not happen")


# ------------------------------------------------------------ Game state

class AbilityScores(BaseModel):
    str_: int = Field(alias="str")
    dex: int
    con: int
    int_: int = Field(alias="int")
    wis: int
    cha: int

    model_config = {"populate_by_name": True, "serialize_by_alias": True}


class Item(BaseModel):
    name: str
    quantity: int = 1


class SpellSlot(BaseModel):
    level: int
    max: int
    used: int = 0


class Character(BaseModel):
    name: str
    species: str
    class_name: str
    level: int = 1
    xp: int = 0
    abilities: AbilityScores
    hp: int
    max_hp: int
    ac: int
    proficiency_bonus: int = 2
    skill_proficiencies: list[str] = Field(default_factory=list)
    save_proficiencies: list[Ability] = Field(default_factory=list)
    spell_slots: list[SpellSlot] = Field(default_factory=list)
    spells: list[str] = Field(default_factory=list)
    features: list[str] = Field(default_factory=list)
    gold: int = 0
    inventory: list[Item] = Field(default_factory=list)
    conditions: list[str] = Field(default_factory=list)
    hit_dice_remaining: int = 1
    death_save_successes: int = 0
    death_save_failures: int = 0
    dead: bool = False


class Enemy(BaseModel):
    name: str
    ac: int
    hp: int
    max_hp: int
    attack_bonus: int
    damage_formula: str
    initiative: int = 0


class Combat(BaseModel):
    active: bool = False
    round: int = 0
    player_initiative: int = 0
    enemies: list[Enemy] = Field(default_factory=list)


class Quest(BaseModel):
    name: str
    status: Literal["active", "completed", "failed"] = "active"
    note: str = ""
    main: bool = False


class Shard(BaseModel):
    name: str
    status: ShardStatus = "hidden"


class LogEntry(BaseModel):
    turn: int
    action: str
    narrative: str
    rolls: list[DiceRoll] = Field(default_factory=list)
    events: list[GameEvent] = Field(default_factory=list)


class GameState(BaseModel):
    id: str
    turn: int = 0
    character: Character
    location: str
    threat: int = 0
    combat: Combat = Field(default_factory=Combat)
    quests: list[Quest] = Field(default_factory=list)
    shards: list[Shard] = Field(default_factory=list)
    approval: dict[str, int] = Field(default_factory=dict)
    world_notes: list[str] = Field(default_factory=list)
    choices: list[str] = Field(default_factory=list)
    log: list[LogEntry] = Field(default_factory=list)


class TurnResult(BaseModel):
    state: GameState
    narrative: str
    choices: list[str]
    rolls: list[DiceRoll]
    events: list[GameEvent]
