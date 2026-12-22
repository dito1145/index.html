"""Runtime configuration. Values are read at call time so tests can override them."""

import os
from pathlib import Path

from dotenv import load_dotenv

ROOT = Path(__file__).resolve().parent.parent
load_dotenv(ROOT / ".env")


def fast_model() -> str:
    """Rules Arbiter, World & State, and Plot Director."""
    return os.getenv("DND_FAST_MODEL", "claude-haiku-4-5")


def narrator_model() -> str:
    return os.getenv("DND_NARRATOR_MODEL", "claude-sonnet-5-6")


def save_dir() -> Path:
    return Path(os.getenv("DND_SAVE_DIR", str(ROOT / "saves")))


def api_key_configured() -> bool:
    key = os.getenv("ANTHROPIC_API_KEY", "")
    return bool(key and key != "sk-ant-your-key-here") or bool(os.getenv("ANTHROPIC_AUTH_TOKEN"))
