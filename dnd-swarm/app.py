"""HTTP API and static phone UI for The Sundered Oath.

Run with: uvicorn app:app --host 0.0.0.0 --port 8000
"""

import asyncio
import mimetypes
from pathlib import Path
from typing import Annotated

from fastapi import FastAPI, HTTPException, Request
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, StringConstraints

from dnd import config, engine
from dnd.orchestrator import DMError, Orchestrator
from dnd.persistence import SaveStore

STATIC = Path(__file__).resolve().parent / "static"
mimetypes.add_type("application/manifest+json", ".webmanifest")

Text = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=60)]
Action = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=500)]


class NewGameRequest(BaseModel):
    name: Text
    species: Text
    class_name: Text


class ActionRequest(BaseModel):
    action: Action


def create_app(orchestrator=None, store=None) -> FastAPI:
    """Build the app. Tests pass a fake orchestrator and a temporary store."""
    app = FastAPI(title="The Sundered Oath")
    app.state.orchestrator = orchestrator
    app.state.store = store
    # One lock per game id. Single process only, which is how this app is run.
    locks: dict[str, asyncio.Lock] = {}

    def saves() -> SaveStore:
        if app.state.store is None:
            app.state.store = SaveStore(config.save_dir())
        return app.state.store

    def dm():
        # Created on first use so the UI and saves work without an API key.
        if app.state.orchestrator is None:
            app.state.orchestrator = Orchestrator()
        return app.state.orchestrator

    def load(game_id: str):
        try:
            return saves().load(game_id)
        except KeyError:
            raise HTTPException(404, "That saved adventure does not exist.") from None

    def lock_for(game_id: str) -> asyncio.Lock:
        """Return the game's lock, rejecting the request if a turn holds it."""
        lock = locks.setdefault(game_id, asyncio.Lock())
        if lock.locked():
            raise HTTPException(409, "The DM is still resolving your last action.")
        return lock

    @app.exception_handler(DMError)
    async def dm_error(_: Request, exc: DMError):
        return JSONResponse({"detail": exc.message}, status_code=exc.status)

    @app.get("/api/health")
    def health():
        return {
            "api_key_configured": config.api_key_configured(),
            "fast_model": config.fast_model(),
            "narrator_model": config.narrator_model(),
        }

    @app.get("/api/options")
    def options():
        return engine.options()

    # The handlers below are async on purpose: they run on the event loop, so
    # they cannot interleave with the save step of a turn.
    @app.get("/api/saves")
    async def list_saves():
        return saves().list()

    @app.post("/api/new")
    async def new_game(body: NewGameRequest):
        try:
            state = engine.new_game(body.name, body.species, body.class_name)
        except ValueError as exc:
            raise HTTPException(422, str(exc)) from None
        saves().save(state)
        return {"state": state.model_dump(mode="json", by_alias=True)}

    @app.get("/api/game/{game_id}")
    async def get_game(game_id: str):
        return {"state": load(game_id).model_dump(mode="json", by_alias=True)}

    @app.post("/api/game/{game_id}/action")
    async def play(game_id: str, body: ActionRequest):
        load(game_id)  # 404 before a lock is created for an unknown id
        async with lock_for(game_id):
            result = await dm().play_turn(load(game_id), body.action)
            saves().save(result.state)
        return result.model_dump(mode="json", by_alias=True)

    @app.delete("/api/game/{game_id}")
    async def delete_game(game_id: str):
        load(game_id)
        # Held so an in-flight turn cannot save the game back after deletion.
        async with lock_for(game_id):
            if not saves().delete(game_id):
                raise HTTPException(404, "That saved adventure does not exist.")
        return {"deleted": True}

    @app.get("/")
    def index():
        return FileResponse(STATIC / "index.html", headers={"Cache-Control": "no-cache"})

    app.mount("/static", StaticFiles(directory=STATIC), name="static")
    return app


app = create_app()
