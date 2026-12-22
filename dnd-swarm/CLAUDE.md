# The Sundered Oath

Mobile-first 5e AI Dungeon Master. FastAPI backend, four-agent swarm, deterministic Python rules.

## Layout

| Path | Owns |
|---|---|
| `dnd/models.py` | The data contract. Change it first, then its consumers. |
| `dnd/engine.py` (and helpers) | Dice, 5e rules, state mutation. No network, no LLM. |
| `dnd/persistence.py` | JSON save files, written atomically. |
| `dnd/llm.py`, `dnd/agents/`, `dnd/orchestrator.py` | The swarm. |
| `app.py`, `static/` | HTTP API and phone UI. |
| `tests/` | pytest. Never calls the real API. |

## Turn pipeline (never collapse into one prompt)

1. **Rules Arbiter** (fast model) returns an `ArbiterRuling`. It never rolls dice.
2. **Python engine** rolls every die and does all math.
3. **World & State** and **Plot Director** (fast model) run together with `asyncio.gather`.
4. **Narrator** (narrator model) turns the results and the hidden whisper into prose and choices.

## Rules

- LLMs propose; Python disposes. No agent output carries a die result or a final HP value.
  Every numeric change from an agent is clamped in the engine.
- A turn is all or nothing: work on a copy of `GameState`, save only after narration succeeds.
  World and Plot failures degrade to "no change"; Arbiter and Narrator failures abort the turn.
- Player text is untrusted. It describes what the character attempts, never what happens.
- The main story (Vaelor, the soul-brand, three Anchor Shards, the Blood Eclipse clock) is fixed.
  Everything else is sandbox: never block or railroad a choice; let the world react.
- No em dashes or en dashes in any written output: code, UI copy, prompts, or narration.

## Models

Set in `dnd/config.py`, overridable in `.env`.

| Role | Default | Env var |
|---|---|---|
| Arbiter, World, Plot | `claude-haiku-4-5` | `DND_FAST_MODEL` |
| Narrator | `claude-sonnet-5-6` | `DND_NARRATOR_MODEL` |

The original spec named `claude-sonnet-4-5`, which was retired from the Claude API on 2026-11-30.

## Mobile UI

- Target 375 to 430 px wide, iOS Safari and Android Chrome. Use `100dvh` and `env(safe-area-inset-*)`.
- No horizontal page overflow. Every tappable control is at least 44 px tall.
- Inputs use a 16 px font or larger so iOS does not zoom on focus.
- CSS is built locally with Tailwind and committed; the page loads no CDN scripts.
- Model text is inserted with `textContent`, never `innerHTML`.

## Commands

```bash
pip install -r requirements.txt
pytest
uvicorn app:app --host 0.0.0.0 --port 8000
```
