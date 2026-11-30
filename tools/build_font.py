"""Builds assets/fonts/pixel.woff2 from the glyphs of the MOTD preview.

Needs Node.js, fontTools and brotli (pip install fonttools brotli).
Run from the project root:  python tools/build_font.py
"""
import json
import pathlib
import subprocess

from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen

ROOT = pathlib.Path(__file__).resolve().parent.parent
PIXEL = 100          # font units per pixel; one em is 10 pixels
BASELINE_ROW = 7     # rows 0..6 sit above the baseline, row 7 below it
OVERLAP = 2          # hides hairline seams between neighbouring pixels

SCRIPT = (
    "import { GLYPHS, SPACE_ADVANCE } from './js/modules/motd-preview/font.js';"
    "process.stdout.write(JSON.stringify({ space: SPACE_ADVANCE, glyphs: [...GLYPHS] }));"
)
source = json.loads(subprocess.run(
    ['node', '--input-type=module', '-e', SCRIPT],
    cwd=ROOT, capture_output=True, check=True, encoding='utf-8',
).stdout)


def draw(rows):
    pen = TTGlyphPen(None)
    for row_index, row in enumerate(rows):
        column = 0
        while column < len(row):
            if row[column] != '#':
                column += 1
                continue
            start = column
            while column < len(row) and row[column] == '#':
                column += 1
            left, right = start * PIXEL, column * PIXEL + OVERLAP
            top = (BASELINE_ROW - row_index) * PIXEL
            bottom = top - PIXEL - OVERLAP
            # clockwise, as TrueType expects for outer contours
            pen.moveTo((left, bottom))
            pen.lineTo((left, top))
            pen.lineTo((right, top))
            pen.lineTo((right, bottom))
            pen.closePath()
    return pen.glyph()


order = ['.notdef', 'space']
cmap = {0x20: 'space', 0xA0: 'space'}
glyphs = {'.notdef': draw(['#####', '#...#', '#...#', '#...#', '#...#', '#...#', '#####']), 'space': draw([])}
metrics = {'.notdef': (6 * PIXEL, 0), 'space': (source['space'] * PIXEL, 0)}

for char, glyph in source['glyphs']:
    name = f'uni{ord(char):04X}'
    order.append(name)
    cmap[ord(char)] = name
    glyphs[name] = draw(glyph['rows'])
    metrics[name] = (glyph['advance'] * PIXEL, 0)

builder = FontBuilder(10 * PIXEL, isTTF=True)
builder.setupGlyphOrder(order)
builder.setupCharacterMap(cmap)
builder.setupGlyf(glyphs)
table = builder.font['glyf']
for name in order:
    metrics[name] = (metrics[name][0], getattr(table[name], 'xMin', 0))
builder.setupHorizontalMetrics(metrics)
builder.setupHorizontalHeader(ascent=800, descent=-200)
builder.setupNameTable({'familyName': 'Server Editor Pixel', 'styleName': 'Regular'})
builder.setupOS2(sTypoAscender=800, sTypoDescender=-200, sTypoLineGap=0, usWinAscent=900, usWinDescent=200,
                 sCapHeight=700, sxHeight=500)
builder.setupPost()
# fixed timestamps keep rebuilds byte identical
builder.setupHead(unitsPerEm=10 * PIXEL, created=0, modified=0)
builder.font.recalcTimestamp = False
builder.font.flavor = 'woff2'
target = ROOT / 'assets' / 'fonts' / 'pixel.woff2'
builder.save(target)
print(f'{target.relative_to(ROOT)}: {len(order)} glyphs, {target.stat().st_size} bytes')
