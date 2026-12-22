"""HTTP API tests. The orchestrator is faked, so the real API is never called."""

import asyncio

import httpx
import pytest
from fastapi.testclient import TestClient

from app import create_app
from dnd import engine
from dnd.models import DiceRoll, GameEvent, LogEntry, TurnResult
from dnd.orchestrator import DMError
from dnd.persistence import SaveStore


class FakeOrchestrator:
    def __init__(self):
        self.calls = []
        self.error = None
        self.gate = None  # asyncio.Event that holds a turn open
        self.started = None

    async def play_turn(self, state, action):
        self.calls.append(action)
        if self.started:
            self.started.set()
        if self.gate:
            await self.gate.wait()
        if self.error:
            raise self.error
        work = state.model_copy(deep=True)
        work.turn += 1
        roll = DiceRoll(
            kind="check", actor=work.character.name, label="Perception", dice=[4, 17],
            kept=17, modifier=3, total=20, target=15, target_label="DC", success=True,
            advantage="advantage",
        )
        event = GameEvent(kind="approval", text="A fine choice.", npc="Maren", delta=5)
        work.choices = ["Press on"]
        work.log.append(LogEntry(
            turn=work.turn, action=action, narrative="The dark answers.",
            rolls=[roll], events=[event],
        ))
        return TurnResult(
            state=work, narrative="The dark answers.", choices=work.choices,
            rolls=[roll], events=[event],
        )


@pytest.fixture
def fake():
    return FakeOrchestrator()


@pytest.fixture
def store(tmp_path):
    return SaveStore(tmp_path)


@pytest.fixture
def app(fake, store):
    return create_app(orchestrator=fake, store=store)


@pytest.fixture
def client(app):
    with TestClient(app) as test_client:
        yield test_client


def new_body(name="Tav"):
    options = engine.options()
    return {
        "name": name,
        "species": options["species"][0]["name"],
        "class_name": options["classes"][0]["name"],
    }


def make_game(client):
    response = client.post("/api/new", json=new_body())
    assert response.status_code == 200, response.text
    return response.json()["state"]


def test_index_and_static_files(client):
    page = client.get("/")
    assert page.status_code == 200
    assert "viewport-fit=cover" in page.text
    for path in ("app.js", "styles.css", "icons/icon-180.png", "icons/icon-192.png", "icons/icon-512.png"):
        assert client.get("/static/" + path).status_code == 200, path
    manifest = client.get("/static/manifest.webmanifest")
    assert manifest.headers["content-type"].startswith("application/manifest+json")
    assert {icon["sizes"] for icon in manifest.json()["icons"]} == {"180x180", "192x192", "512x512"}


def test_health_reports_missing_key(client, monkeypatch):
    monkeypatch.delenv("ANTHROPIC_API_KEY", raising=False)
    monkeypatch.delenv("ANTHROPIC_AUTH_TOKEN", raising=False)
    monkeypatch.setenv("DND_FAST_MODEL", "fast-x")
    monkeypatch.setenv("DND_NARRATOR_MODEL", "narrator-x")
    assert client.get("/api/health").json() == {
        "api_key_configured": False, "fast_model": "fast-x", "narrator_model": "narrator-x",
    }


def test_options(client):
    data = client.get("/api/options").json()
    assert data["species"] and data["classes"]
    assert {"name", "description", "hit_die"} <= set(data["classes"][0])


def test_new_list_get_delete(client):
    state = make_game(client)
    assert state["log"] and state["choices"]
    saves = client.get("/api/saves").json()
    assert [s["id"] for s in saves] == [state["id"]]
    loaded = client.get(f"/api/game/{state['id']}").json()["state"]
    assert loaded["id"] == state["id"]
    assert client.delete(f"/api/game/{state['id']}").status_code == 200
    assert client.get("/api/saves").json() == []
    assert client.get(f"/api/game/{state['id']}").status_code == 404


def test_abilities_serialize_with_short_names(client, fake):
    state = make_game(client)
    url = f"/api/game/{state['id']}"
    turn = client.post(url + "/action", json={"action": "look"}).json()
    for payload in (state, client.get(url).json()["state"], turn["state"]):
        assert set(payload["character"]["abilities"]) == {"str", "dex", "con", "int", "wis", "cha"}


def test_turn_is_saved(client, fake):
    state = make_game(client)
    response = client.post(f"/api/game/{state['id']}/action", json={"action": "  look around  "})
    assert response.status_code == 200
    body = response.json()
    assert set(body) == {"state", "narrative", "choices", "rolls", "events"}
    assert body["rolls"][0]["dice"] == [4, 17]
    assert fake.calls == ["look around"]
    saved = client.get(f"/api/game/{state['id']}").json()["state"]
    assert saved["turn"] == state["turn"] + 1
    assert saved["log"][-1]["action"] == "look around"


@pytest.mark.parametrize("body", [{}, {"action": ""}, {"action": "   "}, {"action": "x" * 501}, {"action": 5}])
def test_bad_action_is_422(client, fake, body):
    state = make_game(client)
    assert client.post(f"/api/game/{state['id']}/action", json=body).status_code == 422
    assert fake.calls == []


def test_action_of_500_chars_is_accepted(client):
    state = make_game(client)
    assert client.post(f"/api/game/{state['id']}/action", json={"action": "x" * 500}).status_code == 200


@pytest.mark.parametrize("change", [{"name": " "}, {"species": "Toaster"}, {"class_name": "Accountant"}])
def test_bad_new_game_is_422(client, change):
    assert client.post("/api/new", json={**new_body(), **change}).status_code == 422
    assert client.get("/api/saves").json() == []


def test_unknown_game_is_404(client, fake):
    assert client.get("/api/game/nope").status_code == 404
    assert client.delete("/api/game/nope").status_code == 404
    assert client.post("/api/game/nope/action", json={"action": "hi"}).status_code == 404
    assert fake.calls == []


def test_dm_error_keeps_the_old_save(client, fake):
    state = make_game(client)
    fake.error = DMError("The DM is unavailable.", 503)
    response = client.post(f"/api/game/{state['id']}/action", json={"action": "look"})
    assert response.status_code == 503
    assert response.json() == {"detail": "The DM is unavailable."}
    assert client.get(f"/api/game/{state['id']}").json()["state"]["turn"] == state["turn"]
    # The lock was released.
    fake.error = None
    assert client.post(f"/api/game/{state['id']}/action", json={"action": "look"}).status_code == 200


def test_concurrent_turn_and_delete_are_409(app, fake, store):
    state = engine.new_game(**new_body())
    other = engine.new_game(**new_body("Shadow"))
    store.save(state)
    store.save(other)

    async def scenario():
        fake.gate, fake.started = asyncio.Event(), asyncio.Event()
        transport = httpx.ASGITransport(app=app)
        async with httpx.AsyncClient(transport=transport, base_url="http://test") as http:
            url = f"/api/game/{state.id}"
            first = asyncio.create_task(http.post(url + "/action", json={"action": "one"}))
            await asyncio.wait_for(fake.started.wait(), 5)
            second = await asyncio.wait_for(http.post(url + "/action", json={"action": "two"}), 5)
            delete = await asyncio.wait_for(http.delete(url), 5)
            # A different game is not blocked by this one.
            elsewhere = asyncio.create_task(
                http.post(f"/api/game/{other.id}/action", json={"action": "three"}))
            fake.gate.set()
            return await first, second, delete, await elsewhere

    first, second, delete, elsewhere = asyncio.run(scenario())
    assert (first.status_code, second.status_code, delete.status_code, elsewhere.status_code) == (200, 409, 409, 200)
    assert sorted(fake.calls) == ["one", "three"]
    assert store.load(state.id).turn == state.turn + 1
