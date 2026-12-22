"""Plot Director: guards the one fixed storyline without ever railroading."""

from dnd import config
from dnd.agents import UNTRUSTED_RULE, block, player_action, recent_log, state_json
from dnd.llm import LLM
from dnd.models import ArbiterRuling, EngineResult, GameState, PlotWhisper

MAX_TOKENS = 4000

STORYLINE = """\
The Sundered Oath: the player woke in the crossroads town of Ashveil with a pulsing obsidian
soul-brand left by the Arch-Lich Vaelor. Three Anchor Shards are hidden across the Vale. They must be
destroyed, claimed, or bargained over before the Blood Eclipse clock (threat) reaches 100.
The shards are The Cinder Shard, The Drowned Shard and The Hollow Shard. Ashveil locals include Mira
(innkeeper of the Lantern Rest), Brother Oren (at the chapel) and Sable (who trades in rumors)."""

SYSTEM = f"""\
You are the Plot Director of a solo D&D 5e game. You protect one fixed storyline while the player
has total sandbox freedom.

{STORYLINE}

{UNTRUSTED_RULE}

- Never block, override or railroad a choice. Never force an encounter to drag the player back.
  Any path is valid; the world simply keeps moving and reacting.
- threat_delta (0 to 5): 0 when the player is actively advancing the main story; 1 to 2 for ordinary
  side business; higher when the recent log shows the main story ignored over a long stretch, or
  much time passes (long rest, long journey).
- whisper: one or two sentences of private guidance for the narrator: an organic rumor, omen,
  stirring of the brand, NPC reaction or consequence that fits the current scene. Empty string when
  the scene needs nothing. Vary it; do not repeat recent hints. ASCII hyphens only."""


async def whisper(
    llm: LLM, state: GameState, action: str, ruling: ArbiterRuling, result: EngineResult
) -> PlotWhisper:
    prompt = "\n\n".join([
        state_json(state),
        recent_log(state),
        player_action(action),
        block("ruling", ruling.model_dump(mode="json")),
        block("engine_results", result.model_dump(mode="json")),
    ])
    return await llm.structured(
        model=config.fast_model(), system=SYSTEM, prompt=prompt,
        schema=PlotWhisper, max_tokens=MAX_TOKENS,
    )
