"""Rebuild the offline color palette and contrast-letter strip from Unity assets.
The Sloan-derived strip retains the font licence (see ../assets/NOTICE.md).
Requires Python 3 and Pillow.
"""
import json
import re
from pathlib import Path
from PIL import Image

WEB = Path(__file__).resolve().parents[1]
ASSETS = WEB.parent / "Assets"
colors = json.loads((ASSETS / "StreamingAssets/colors.json").read_text())
(WEB / "data/palette.js").write_text(
    "globalThis.VSTPalette = " + json.dumps([colors[str(i)] for i in range(1, 89)], separators=(",", ":")) + ";\n",
    encoding="utf-8")
sdf = (ASSETS / "Materials/Sloan SDF.asset").read_text()
pixels = bytes.fromhex(re.search(r"_typelessdata: ([0-9a-fA-F]+)", sdf)[1])
atlas = Image.frombytes("L", (1024, 1024), pixels)
chars = dict((int(c), int(i)) for c, i in re.findall(r"m_Unicode: (\d+)\s+m_GlyphIndex: (\d+)", sdf))
strip = Image.new("L", (100 * 26, 90), 255)
for i in range(26):
    match = re.search(r"  - m_Index: " + str(chars[65+i]) + r"\n.*?m_GlyphRect:\s+m_X: (\d+)\s+m_Y: (\d+)\s+m_Width: (\d+)\s+m_Height: (\d+)", sdf, re.S)
    x, y, width, height = map(int, match.groups())
    assert width <= 100 and height == 90
    glyph = atlas.crop((x, y, x+width, y+height)).transpose(Image.Transpose.FLIP_TOP_BOTTOM)
    strip.paste(glyph.point(lambda v: max(0, min(255, 128 - (v-128)*12))), (100*i + (100-width)//2, 0))
strip.save(WEB / "assets/sloan-strip.png", optimize=True)
