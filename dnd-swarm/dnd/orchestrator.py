"""Runs one turn through the swarm: Arbiter, engine, World + Plot, Narrator."""

import asyncio
import logging
import random
from typing import Optional

from anthropic import AsyncAnthropic

from dnd import engine
from dnd.agents import arbiter, narrator, plot, world
from dnd.llm import LLM, DMError, clean_text
from dnd.models import GameState, LogEntry, TurnResult

__all__ = ["DMError", "Orchestrator", "MAX_ACTION_CHARS"]

log = logging.getLogger(__name__)

MAX_ACTION_CHARS = 500
IDLE_ACTION = "I wait and watch."
EPILOGUE = (
    "Your story has ended. The brand lies cold on your chest, and the Vale goes on without you. "
    "Begin a new adventure to take up the oath again."
)


class Orchestrator:
    def __init__(self, client: Optional[AsyncAnthropic] = None):
        self.llm = LLM(client)  # creates the client on first use

    async def play_turn(
        self, state: GameState, action: str, rng: Optional[random.Random] = None
    ) -> TurnResult:
        """Play one turn on a copy of `state`. Raises DMError; never mutates or saves."""
        action = clean_text(action.strip()[:MAX_ACTION_CHARS]).strip()[:MAX_ACTION_CHARS] or IDLE_ACTION
        work = state.model_copy(deep=True)
        if work.character.dead:  # nothing left to adjudicate: no API calls
            return _finish(work, action, EPILOGUE, choices=[], rolls=[], events=[])

        ruling = await arbiter.rule(self.llm, work, action)
        resolved = engine.resolve_ruling(work, ruling, rng)

        # Both agents read the same post-mechanics state; changes are applied afterwards.
        delta, hint = await asyncio.gather(
            _optional("world", world.update(self.llm, work, action, ruling, resolved)),
            _optional("plot", plot.whisper(self.llm, work, action, ruling, resolved)),
        )

        rolls = list(resolved.rolls)
        events = list(resolved.events)
        whisper = ""
        if delta is not None:
            work, changes = _apply_safely("world", work, lambda s: engine.apply_world_delta(s, delta, rng))
            if changes is not None:
                rolls += changes.rolls
                events += changes.events
        if hint is not None:
            whisper = hint.whisper
            work, plot_events = _apply_safely("plot", work, lambda s: engine.apply_plot(s, hint))
            events += plot_events or []

        events = [e.model_copy(update={"text": clean_text(e.text)}) for e in events]
        blocked = clean_text(resolved.blocked) if resolved.blocked else None

        story = await narrator.narrate(
            self.llm, work, action, ruling, rolls, events, blocked, whisper
        )

        choices = [] if work.character.dead else story.choices
        return _finish(work, action, story.narrative, choices, rolls, events)


def _finish(work, action, narrative, choices, rolls, events) -> TurnResult:
    """Record the turn on the working copy."""
    work.turn += 1
    work.choices = list(choices)
    work.log.append(LogEntry(
        turn=work.turn, action=action, narrative=narrative, rolls=rolls, events=events,
    ))
    return TurnResult(
        state=work, narrative=narrative, choices=choices, rolls=rolls, events=events,
    )


async def _optional(name: str, call):
    """Await an agent whose failure only means "no change"."""
    try:
        return await call
    except Exception as exc:  # noqa: BLE001 - a side agent must never abort the turn
        log.warning("%s agent failed, no change this turn: %s", name, type(exc).__name__)
        return None


def _apply_safely(name: str, state: GameState, apply):
    """Apply to a copy, so a failure part way through leaves the state untouched."""
    candidate = state.model_copy(deep=True)
    try:
        outcome = apply(candidate)
    except Exception:  # noqa: BLE001
        log.exception("applying the %s changes failed, discarding them", name)
        return state, None
    return candidate, outcome
