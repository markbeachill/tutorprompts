"""Draws desktop/build/icon.png (1024 x 1024) with the Python standard library only:
a dark blue rounded square with a white page and three lines of 'writing'.
Run from the repository root: python3 desktop/scripts/make-icon.py"""
import struct
import zlib
from pathlib import Path

N = 1024
BG = (31, 58, 95)
PAGE = (255, 255, 255)
INK = (31, 58, 95)
ACCENT = (230, 160, 40)


def inside_round_rect(x, y, x0, y0, x1, y1, r):
    if not (x0 <= x < x1 and y0 <= y < y1):
        return False
    cx = min(max(x, x0 + r), x1 - r - 1)
    cy = min(max(y, y0 + r), y1 - r - 1)
    return (x - cx) ** 2 + (y - cy) ** 2 <= r * r


rows = []
for y in range(N):
    row = bytearray([0])
    for x in range(N):
        px = (0, 0, 0, 0)
        if inside_round_rect(x, y, 64, 64, 960, 960, 180):
            px = BG + (255,)
            if inside_round_rect(x, y, 272, 200, 752, 824, 36):
                px = PAGE + (255,)
                for i, (ly, lw) in enumerate([(330, 340), (430, 340), (530, 340), (630, 220)]):
                    if inside_round_rect(x, y, 342, ly, 342 + lw, ly + 40, 20):
                        px = (ACCENT if i == 3 else INK) + (255,)
        row.extend(px)
    rows.append(bytes(row))


def chunk(kind, data):
    return struct.pack(">I", len(data)) + kind + data + struct.pack(">I", zlib.crc32(kind + data) & 0xFFFFFFFF)


png = b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", N, N, 8, 6, 0, 0, 0))
png += chunk(b"IDAT", zlib.compress(b"".join(rows), 9)) + chunk(b"IEND", b"")
out = Path(__file__).resolve().parent.parent / "build" / "icon.png"
out.write_bytes(png)
print(f"Wrote {out} ({len(png)} bytes)")
