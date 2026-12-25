"""Baut aus js/font.js zwei Webschriften: Ruettel (8x8) und RuettelHoch (8x16)."""
import re, sys, pathlib
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
wurzel = pathlib.Path(__file__).resolve().parent.parent
src = (wurzel / 'js/font.js').read_text()
block = src[src.index('{') + 1:src.index('};')]
gl = {}
for m in re.finditer(r"""(?:'(.)'|"(.)")\s*:\s*'([0-9A-F ]{16,18})'""", block):
    gl[m.group(1) or m.group(2)] = m.group(3).replace(' ', '')
gl['▶'] = '6070787C78706000'
print(len(gl), 'Zeichen')
U = 128
def baue(name, sx, datei):
    order, cmap, glyphs, met = ['.notdef'], {}, {}, {}
    p = TTGlyphPen(None); glyphs['.notdef'] = p.glyph(); met['.notdef'] = (int(8 * U * sx), 0)
    for ch, h in gl.items():
        n = 'u%04X' % ord(ch); order.append(n); cmap[ord(ch)] = n
        if ch.isalpha() and ch.lower() != ch: cmap[ord(ch.lower())] = n
        p = TTGlyphPen(None); w = U * sx
        h = gl.get({'Ä': 'A', 'Ö': 'O', 'Ü': 'U'}.get(ch, ch))
        for y in range(8):
            b = int(h[y * 2:y * 2 + 2], 16); x = 0
            while x < 8:
                if b & (128 >> x):
                    s = x
                    while x < 8 and b & (128 >> x): x += 1
                    y1 = (7 - y) * U; y0 = y1 - U
                    p.moveTo((int(s * w), y0)); p.lineTo((int(s * w), y1)); p.lineTo((int(x * w), y1)); p.lineTo((int(x * w), y0)); p.closePath()
                else: x += 1
        if ch in 'ÄÖÜ':  # Punkte ueber der Zelle, Grundbuchstabe in voller Hoehe
            for i in (1, 5):
                p.moveTo((int(i * w), 8 * U)); p.lineTo((int(i * w), 9 * U)); p.lineTo((int((i + 2) * w), 9 * U)); p.lineTo((int((i + 2) * w), 8 * U)); p.closePath()
        glyphs[n] = p.glyph(); met[n] = (int(8 * w), 0)
    fb = FontBuilder(8 * U, isTTF=True)
    fb.setupGlyphOrder(order); fb.setupCharacterMap(cmap); fb.setupGlyf(glyphs)
    fb.setupHorizontalMetrics({k: (v[0], fb.font['glyf'][k].xMin if hasattr(fb.font['glyf'][k], 'xMin') else 0) for k, v in met.items()})
    fb.setupHorizontalHeader(ascent=7 * U, descent=-U); fb.setupNameTable({'familyName': name, 'styleName': 'Regular'})
    fb.setupOS2(sTypoAscender=7 * U, sTypoDescender=-U, usWinAscent=9 * U, usWinDescent=U); fb.setupPost()
    fb.font.flavor = 'woff2'; fb.save(wurzel / 'fonts' / datei)
baue('Ruettel', 1, 'ruettel.woff2'); baue('RuettelHoch', .5, 'ruettel-hoch.woff2')
