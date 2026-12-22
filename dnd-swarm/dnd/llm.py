"""Thin wrapper around the Anthropic SDK: one call, one validated Pydantic object.

Also the home of DMError and of the dash sanitizer, because every model-supplied
string enters the app through here.
"""

import logging
import re
from typing import Any, Optional, TypeVar

import anthropic
from pydantic import BaseModel

from dnd import config

log = logging.getLogger(__name__)

TIMEOUT_SECONDS = 60.0
MAX_RETRIES = 1  # SDK transport retries; kept low so a phone request does not hang
FALLBACK_BETA = "server-side-fallback-2026-07-01"
# Models that accept output_config.effort and server-side fallbacks="default".
_TUNABLE_PREFIXES = ("claude-sonnet-5-6", "claude-sonnet-5-5", "claude-opus-5")

M = TypeVar("M", bound=BaseModel)


class DMError(Exception):
    """A turn failed. `message` is safe to show the player."""

    def __init__(self, message: str, status: int = 502):
        super().__init__(message)
        self.message = message
        self.status = status


_KEY_MESSAGE = "The Dungeon Master has no working API key. Check ANTHROPIC_API_KEY in .env."
_GARBLED_MESSAGE = "The Dungeon Master lost the thread. Please try that action again."


# ---------------------------------------------------------------- sanitizing

# En dash, em dash, figure dash, horizontal bar, two-em and three-em dashes.
_DASHES = "\u2012\u2013\u2014\u2015\u2e3a\u2e3b"
_LEADING = re.compile(rf"(?m)^[ \t]*[{_DASHES}]+[ \t]*")
_RANGE = re.compile("(?<=\\d)[ \t]*[\u2012\u2013][ \t]*(?=\\d)")
_BEFORE_PUNCT = re.compile(
    rf"[ \t]*[{_DASHES}]+(?=[ \t]*(?:$|[\n.,;:!?)\]\"\u201d\u2019]|'(?!\w)))"
)
_TIGHT_EN = re.compile("(?<=\\w)[\u2012\u2013](?=\\w)")
_ANY = re.compile(rf"[ \t]*[{_DASHES}]+[ \t]*")


def clean_text(text: str) -> str:
    """Replace em and en dashes with ASCII punctuation."""
    text = _LEADING.sub("", text)
    text = _RANGE.sub("-", text)
    text = _BEFORE_PUNCT.sub("-", text)
    text = _TIGHT_EN.sub("-", text)
    return _ANY.sub(", ", text)


def _clean(value: Any) -> Any:
    if isinstance(value, str):
        return clean_text(value)
    if isinstance(value, list):
        return [_clean(v) for v in value]
    if isinstance(value, dict):
        return {k: _clean(v) for k, v in value.items()}
    return value


def clean_model(obj: M) -> M:
    """A copy of a Pydantic object with every string sanitized."""
    return type(obj).model_validate(_clean(obj.model_dump()))


# ---------------------------------------------------------------- calling

class LLM:
    def __init__(self, client: Optional[anthropic.AsyncAnthropic] = None):
        self._client = client

    def _get_client(self) -> anthropic.AsyncAnthropic:
        if self._client is None:
            if not config.api_key_configured():
                raise DMError(_KEY_MESSAGE, 503)
            self._client = anthropic.AsyncAnthropic(
                timeout=TIMEOUT_SECONDS, max_retries=MAX_RETRIES
            )
        return self._client

    async def structured(
        self, *, model: str, system: str, prompt: str, schema: type[M], max_tokens: int
    ) -> M:
        """Call `model` and return a sanitized `schema` instance.

        An unusable reply (refusal, truncation, schema failure, bad JSON) is
        discarded and requested once more.
        """
        for attempt in (1, 2):
            response = await self._send(model, system, prompt, schema, max_tokens)
            if response.stop_reason != "end_turn":
                log.warning(
                    "%s: unusable stop_reason=%s (attempt %d)",
                    schema.__name__, response.stop_reason, attempt,
                )
                continue
            try:
                return clean_model(schema.model_validate_json(_reply_text(response)))
            except ValueError:  # includes pydantic.ValidationError
                log.warning("%s: reply did not match the schema (attempt %d)", schema.__name__, attempt)
        raise DMError(_GARBLED_MESSAGE, 502)

    async def _send(self, model: str, system: str, prompt: str, schema: type[BaseModel], max_tokens: int):
        output_config: dict[str, Any] = {
            "format": {"type": "json_schema", "schema": anthropic.transform_schema(schema)}
        }
        request: dict[str, Any] = {
            "model": model,
            "max_tokens": max_tokens,
            "system": system,
            "messages": [{"role": "user", "content": prompt}],
            "output_config": output_config,
        }
        try:
            client = self._get_client()
            # create() rather than parse(): parse() raises on truncated JSON
            # before stop_reason can be inspected.
            if model.startswith(_TUNABLE_PREFIXES):
                output_config["effort"] = "low"
                return await client.beta.messages.create(
                    betas=[FALLBACK_BETA], fallbacks="default", **request
                )
            return await client.messages.create(**request)
        except DMError:
            raise
        except (anthropic.AuthenticationError, anthropic.PermissionDeniedError) as exc:
            _log_failure(exc)
            raise DMError(_KEY_MESSAGE, 503) from exc
        except anthropic.RateLimitError as exc:
            _log_failure(exc)
            raise DMError("The Dungeon Master is rate limited. Wait a moment and try again.", 429) from exc
        except anthropic.NotFoundError as exc:
            _log_failure(exc)
            raise DMError("The configured AI model is not available. Check the model settings.", 502) from exc
        except anthropic.APIStatusError as exc:
            _log_failure(exc)
            raise DMError("The Dungeon Master is unavailable right now. Please try again.", 502) from exc
        except anthropic.APITimeoutError as exc:
            _log_failure(exc)
            raise DMError("The Dungeon Master took too long to answer. Please try again.", 502) from exc
        except anthropic.APIConnectionError as exc:
            _log_failure(exc)
            raise DMError("Could not reach the Dungeon Master. Check the connection and try again.", 502) from exc
        except anthropic.CredentialsError as exc:
            _log_failure(exc)
            raise DMError(_KEY_MESSAGE, 503) from exc
        except anthropic.AnthropicError as exc:
            _log_failure(exc)
            raise DMError("The Dungeon Master is unavailable right now. Please try again.", 502) from exc
        except TypeError as exc:
            # The SDK raises TypeError when it cannot resolve any credentials.
            if "authentication" not in str(exc).lower():
                raise
            raise DMError(_KEY_MESSAGE, 503) from exc


def _log_failure(exc: Exception) -> None:
    # Type, status and request id only: API bodies and headers stay out of the logs.
    log.warning(
        "Anthropic call failed: %s status=%s request_id=%s",
        type(exc).__name__,
        getattr(exc, "status_code", None),
        getattr(exc, "request_id", None),
    )


def _reply_text(response: Any) -> str:
    """Text of the reply. After a server-side fallback, only the fallback model's text."""
    blocks = list(response.content)
    for i in range(len(blocks) - 1, -1, -1):
        if blocks[i].type == "fallback":
            blocks = blocks[i + 1:]
            break
    return "".join(b.text for b in blocks if b.type == "text")
