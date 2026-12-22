"""Draw the app icons (a broken oath ring over an eclipse) with the stdlib only.

Usage: python static/icons/make_icons.py
"""

import math
import struct
import zlib
from pathlib import Path


def colour(x: float, y: float) -> tuple[int, int, int]:
    """Colour at (x, y), both in -1..1. Art stays inside the maskable safe zone."""
    r = math.hypot(x, y)
    # Background: dark leather with a crimson corona.
    glow = max(0.0, 1.0 - abs(r - 0.42) / 0.4) ** 2
    rgb = (14 + 120 * glow, 9 + 18 * glow, 10 + 20 * glow)
    if r < 0.40:  # the eclipsed sun
        rim = math.hypot(x - 0.07, y + 0.07)
        rgb = (12, 6, 8) if rim < 0.39 else (214, 64, 56)
    # The diagonal sundering cuts the ring in two halves that slid apart.
    side = 1 if x + y > 0 else -1
    sx, sy = x - side * 0.035, y + side * 0.035
    if 0.52 < math.hypot(sx, sy) < 0.64 and abs(x + y) > 0.09:
        t = max(0.0, min(1.0, (1 - sx - sy) / 2))
        rgb = (130 + 110 * t, 96 + 94 * t, 48 + 62 * t)
    # A thin shard of light along the break.
    along, across = (x - y) / math.sqrt(2), (x + y) / math.sqrt(2)
    if abs(across) < 0.045 * (1 - abs(along) / 0.74):
        rgb = (250, 232, 190)
    return tuple(int(c) for c in rgb)


def write_png(path: Path, size: int) -> None:
    offsets = (0.25, 0.75)  # 2x2 supersampling
    raw = bytearray()
    for py in range(size):
        raw.append(0)  # filter type: none
        for px in range(size):
            samples = [
                colour((px + ox) / size * 2 - 1, (py + oy) / size * 2 - 1)
                for ox in offsets for oy in offsets
            ]
            raw.extend(sum(channel) // len(samples) for channel in zip(*samples))

    def chunk(tag: bytes, data: bytes) -> bytes:
        return struct.pack(">I", len(data)) + tag + data + struct.pack(">I", zlib.crc32(tag + data))

    header = struct.pack(">IIBBBBB", size, size, 8, 2, 0, 0, 0)  # 8 bit RGB
    path.write_bytes(
        b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", header)
        + chunk(b"IDAT", zlib.compress(bytes(raw), 9)) + chunk(b"IEND", b"")
    )


if __name__ == "__main__":
    for icon_size in (180, 192, 512):
        write_png(Path(__file__).parent / f"icon-{icon_size}.png", icon_size)
