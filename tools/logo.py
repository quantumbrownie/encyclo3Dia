"""Draws the logo, e to the power of 3D, and the icons. The e is a globe: its bar is the equator, and a moon sits at its open end.

    pip install fonttools brotli uharfbuzz
    python3 tools/logo.py

Writes site/img/logo.svg, site/img/icon.svg and docs/logo-light.svg. With "touch" after it, it prints
the drawing for site/img/icon-180.png instead, to be saved as a 180 by 180 PNG.
"""
import io
import math
import pathlib
import sys

import uharfbuzz as hb
from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

ROOT = pathlib.Path(__file__).resolve().parent.parent
FONT = ROOT / 'site/vendor/archivo-latin.woff2'
WEIGHT, WIDTH, SIZE, BASELINE = 640, 116, 60, 46
SKY = '#071022'
DARK = {'ink': '#f1f6ff', 'globe': '#9cc3ff', 'moon': '#ffd84a'}
LIGHT = {'ink': '#0a0d14', 'globe': '#2f66cf', 'moon': '#f5b400'}

# line = the outline, bar = the equator, moon = its radius, at and end = where the moon and the outline's end sit, in degrees
LOGO = {'line': .3, 'bar': .23, 'moon': .215, 'at': 38, 'end': 75}  # as heavy as the 3D beside it
TAB = {'line': .32, 'bar': .25, 'moon': .25, 'at': 40, 'end': 82}    # bold, to stay clear at 16 pixels
SAG, GAP = .32, .09


def globe(colours, line, bar, moon, at, end):
    """The e, in a circle of radius 1 round the origin."""
    r = 1 - line / 2
    on = lambda deg: (r * math.cos(math.radians(deg)), r * math.sin(math.radians(deg)))
    (mx, my), (ex, ey) = on(at), on(end)
    box = 'x="-1.1" y="-1.1" width="2.2" height="2.2"'
    stroke = f'fill="none" stroke="{colours["globe"]}"'
    return (f'<mask id="m" maskUnits="userSpaceOnUse" {box}><rect {box} fill="#fff"/><circle cx="{mx:.3f}" cy="{my:.3f}" r="{moon + GAP:.3f}"/></mask>'
            f'<g mask="url(#m)"><path d="M{-r:.3f} 0A{r:.3f} {SAG} 0 0 0 {r:.3f} 0" {stroke} stroke-width="{bar}"/>'
            f'<path d="M{r:.3f} 0A{r:.3f} {r:.3f} 0 1 0 {ex:.3f} {ey:.3f}" {stroke} stroke-width="{line}" stroke-linecap="round"/></g>'
            f'<circle cx="{mx:.3f}" cy="{my:.3f}" r="{moon}" fill="{colours["moon"]}"/>')


def letters(text, left):
    """The letters as paths, with the first one's edge at left. Returns the paths and the right edge."""
    font = instantiateVariableFont(TTFont(FONT), {'wght': WEIGHT, 'wdth': WIDTH})
    font.flavor = None
    data = io.BytesIO()
    font.save(data)
    buf = hb.Buffer()
    buf.add_str(text)
    buf.guess_segment_properties()
    hb.shape(hb.Font(hb.Face(data.getvalue())), buf, {'liga': False})
    glyphs, scale, x, out, right = font.getGlyphSet(), SIZE / font['head'].unitsPerEm, None, [], 0
    for info, pos in zip(buf.glyph_infos, buf.glyph_positions):
        glyph = glyphs[font.getGlyphName(info.codepoint)]
        bounds = BoundsPen(glyphs)
        glyph.draw(bounds)
        if x is None:
            x = left - bounds.bounds[0] * scale
        pen = SVGPathPen(glyphs, lambda v: f'{v:.2f}'.rstrip('0').rstrip('.'))
        glyph.draw(TransformPen(pen, (scale, 0, 0, -scale, x + pos.x_offset * scale, BASELINE)))
        out.append(pen.getCommands())
        right = x + bounds.bounds[2] * scale
        x += pos.x_advance * scale + 1
    return ''.join(out), right


def drawing(colours):
    """The logo, and its width. It is 80 high, from 2 to 82."""
    paths, right = letters('3D', 79)
    return (f'<g transform="translate(38 44) scale(36)">{globe(colours, **LOGO)}</g><path d="{paths}" fill="{colours["ink"]}"/>', right + 2)


def logo(colours):
    shapes, width = drawing(colours)
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 2 {width:.1f} 80">{shapes}</svg>\n'


def icon(shapes, place, corner):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" rx="{corner}" fill="{SKY}"/>'
            f'<g transform="{place}">{shapes}</g></svg>\n')


if sys.argv[1:] == ['touch']:
    shapes, width = drawing(DARK)
    size = 74 / width
    print(icon(shapes, f'translate({50 - width / 2 * size:.2f} {50 - 42 * size:.2f}) scale({size:.4f})', 0), end='')
else:
    (ROOT / 'site/img/logo.svg').write_text(logo(DARK))
    (ROOT / 'docs/logo-light.svg').write_text(logo(LIGHT))
    (ROOT / 'site/img/icon.svg').write_text(icon(globe(DARK, **TAB), 'translate(50 50) scale(40)', 22))
