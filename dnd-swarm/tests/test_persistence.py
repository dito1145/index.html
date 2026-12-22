import os

import pytest

from dnd import engine
from dnd.models import LogEntry
from dnd.persistence import SaveStore


def test_round_trip_and_trim(tmp_path):
    store = SaveStore(tmp_path / "saves")
    state = engine.new_game("Tess", "Elf", "Cleric")
    state.log += [LogEntry(turn=i, action="a", narrative="n") for i in range(1, 100)]
    store.save(state)
    loaded = store.load(state.id)
    assert loaded == state and len(loaded.log) == 60 and loaded.log[-1].turn == 99
    assert '"str":' in (tmp_path / "saves" / f"{state.id}.json").read_text()
    assert [p.suffix for p in (tmp_path / "saves").iterdir()] == [".json"]


@pytest.mark.parametrize("bad", ["", "..", "../x", "a/b", "/etc/passwd", "x\n", "nope", None])
def test_load_and_delete_bad_ids(tmp_path, bad):
    store = SaveStore(tmp_path / "saves")
    (tmp_path / "x.json").write_text("{}")
    with pytest.raises(KeyError):
        store.load(bad)
    assert store.delete(bad) is False
    assert (tmp_path / "x.json").exists()


def test_save_rejects_bad_id(tmp_path):
    state = engine.new_game("T", "Elf", "Bard")
    state.id = "../escape"
    with pytest.raises(ValueError):
        SaveStore(tmp_path / "s").save(state)


def test_list_order_skips_corrupt_and_delete(tmp_path):
    store = SaveStore(tmp_path)
    first, second = (engine.new_game(n, "Human", "Monk") for n in ("A", "B"))
    store.save(first)
    store.save(second)
    os.utime(tmp_path / f"{first.id}.json", (1000, 1000))
    (tmp_path / "broken.json").write_text("{not json")
    (tmp_path / "binary.json").write_bytes(b"\xff\xfe")
    listed = store.list()
    assert [e["name"] for e in listed] == ["B", "A"]
    assert set(listed[0]) == {"id", "name", "class_name", "species", "level", "location", "turn"}
    with pytest.raises(KeyError):
        store.load("broken")
    assert store.delete(first.id) is True and store.delete(first.id) is False


def test_failed_write_keeps_old_save(tmp_path, monkeypatch):
    store = SaveStore(tmp_path)
    state = engine.new_game("A", "Human", "Monk")
    store.save(state)
    state.turn = 9
    monkeypatch.setattr(os, "replace", lambda *a: (_ for _ in ()).throw(OSError("disk")))
    with pytest.raises(OSError):
        store.save(state)
    assert store.load(state.id).turn == 0 and len(list(tmp_path.iterdir())) == 1
