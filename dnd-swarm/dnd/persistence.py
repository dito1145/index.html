"""JSON save files, one per game, written atomically."""

import os
import re
import tempfile
from pathlib import Path

from dnd.models import GameState

LOG_LIMIT = 60
_ID = re.compile(r"[A-Za-z0-9_-]{1,64}")


class SaveStore:
    def __init__(self, directory: Path):
        self.directory = Path(directory)
        self.directory.mkdir(parents=True, exist_ok=True)

    def _path(self, game_id: str) -> Path:
        if not isinstance(game_id, str) or not _ID.fullmatch(game_id):
            raise KeyError(game_id)
        return self.directory / f"{game_id}.json"

    def save(self, state: GameState) -> None:
        try:
            path = self._path(state.id)
        except KeyError:
            raise ValueError(f"invalid game id: {state.id!r}") from None
        state.log = state.log[-LOG_LIMIT:]
        payload = state.model_dump_json(by_alias=True)
        handle, temp = tempfile.mkstemp(dir=self.directory, prefix=".save-", suffix=".tmp")
        try:
            with os.fdopen(handle, "w", encoding="utf-8") as file:
                file.write(payload)
                file.flush()
                os.fsync(file.fileno())
            os.replace(temp, path)
        finally:
            if os.path.exists(temp):
                os.unlink(temp)

    def load(self, game_id: str) -> GameState:
        path = self._path(game_id)
        try:
            state = GameState.model_validate_json(path.read_text(encoding="utf-8"))
        except (OSError, ValueError):
            raise KeyError(game_id) from None
        if state.id != game_id:
            raise KeyError(game_id)
        return state

    def list(self) -> list[dict]:
        found = []
        for path in self.directory.glob("*.json"):
            try:
                modified = path.stat().st_mtime_ns
                state = self.load(path.stem)
            except (KeyError, OSError):
                continue
            char = state.character
            found.append((modified, {
                "id": state.id, "name": char.name, "class_name": char.class_name,
                "species": char.species, "level": char.level, "location": state.location,
                "turn": state.turn,
            }))
        found.sort(key=lambda pair: pair[0], reverse=True)
        return [entry for _, entry in found]

    def delete(self, game_id: str) -> bool:
        try:
            self._path(game_id).unlink()
        except (KeyError, OSError):
            return False
        return True
