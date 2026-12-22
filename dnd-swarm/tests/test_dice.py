import random

import pytest

from dnd import dice


@pytest.mark.parametrize("expr,expected", [
    ("1d8+3", (1, 8, 3)), ("2d6", (2, 6, 0)), ("1d4-1", (1, 4, -1)),
    ("8d6", (8, 6, 0)), (" 1D20 + 2 ", (1, 20, 2)), ("40d100", (40, 100, 0)),
])
def test_parse_valid(expr, expected):
    assert tuple(dice.parse(expr)) == expected


@pytest.mark.parametrize("expr", [
    "", "d6", "0d6", "41d6", "999d6", "1d7", "1d0", "1d6+101", "1d6+1d4", "1d6*2",
    "__import__('os')", "1d6; 1", "5", "-1d6", "1d6+", "\u0661d6", "1d6" + " " * 40, None, 6,
])
def test_parse_rejects(expr):
    with pytest.raises(ValueError):
        dice.parse(expr)


def test_roll_is_bounded_and_seeded():
    for seed in range(200):
        raw, total = dice.roll("3d6+2", random.Random(seed))
        assert len(raw) == 3 and all(1 <= d <= 6 for d in raw)
        assert total == sum(raw) + 2
    assert dice.roll("8d6", random.Random(1)) == dice.roll("8d6", random.Random(1))


def test_total_never_negative():
    assert dice.roll("1d4-100", random.Random(0))[1] == 0
