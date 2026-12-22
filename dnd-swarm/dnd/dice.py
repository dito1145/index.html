"""Bounded dice parsing and rolling. Formulas come from an LLM, so be strict."""

import random
import re
from typing import NamedTuple

MAX_COUNT = 40
MAX_BONUS = 100
ALLOWED_SIDES = (4, 6, 8, 10, 12, 20, 100)

_PATTERN = re.compile(r"([0-9]{1,2})[dD]([0-9]{1,3})(?:\s*([+-])\s*([0-9]{1,3}))?")


class Formula(NamedTuple):
    count: int
    sides: int
    bonus: int = 0

    @property
    def maximum(self) -> int:
        return self.count * self.sides + self.bonus

    def __str__(self) -> str:
        text = f"{self.count}d{self.sides}"
        return f"{text}{self.bonus:+d}" if self.bonus else text


def parse(expr: str) -> Formula:
    """Parse "NdS", "NdS+B" or "NdS-B". Raise ValueError for anything else."""
    if not isinstance(expr, str) or len(expr) > 20:
        raise ValueError(f"not a dice formula: {expr!r:.40}")
    match = _PATTERN.fullmatch(expr.strip())
    if not match:
        raise ValueError(f"not a dice formula: {expr!r}")
    count, sides = int(match[1]), int(match[2])
    bonus = int(match[4] or 0) * (-1 if match[3] == "-" else 1)
    if not 1 <= count <= MAX_COUNT:
        raise ValueError(f"dice count out of range: {count}")
    if sides not in ALLOWED_SIDES:
        raise ValueError(f"unsupported die: d{sides}")
    if abs(bonus) > MAX_BONUS:
        raise ValueError(f"bonus out of range: {bonus}")
    return Formula(count, sides, bonus)


def roll_die(sides: int, rng: random.Random) -> int:
    return rng.randint(1, sides)


def roll(expr: str, rng: random.Random | None = None) -> tuple[list[int], int]:
    """Roll a formula. Returns (raw dice, total); the total is never below 0."""
    formula = parse(expr)
    rng = rng or random.Random()
    dice = [roll_die(formula.sides, rng) for _ in range(formula.count)]
    return dice, max(0, sum(dice) + formula.bonus)
