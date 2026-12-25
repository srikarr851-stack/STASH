#!/usr/bin/env python3
"""Turn the real typefaces into SVG path outlines so we can compose the brand
art with no font dependencies, then emit the SVG sources for tools/render-logo.mjs.

Usage: /tmp/fontenv/bin/python tools/make-logo.py
"""
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.varLib.instancer import instantiateVariableFont
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
FONTS = ROOT / "android/app/src/main/assets/fonts"
OUT = ROOT / "branding"
OUT.mkdir(exist_ok=True)


def text_path(font_path, text, size, letterspacing=0.0, weight=None):
    font = TTFont(font_path)
    if weight is not None:
        try:
            font = instantiateVariableFont(font, {"wght": weight})
        except Exception:
            pass
    glyphs = font.getGlyphSet()
    cmap = font.getBestCmap()
    upem = font["head"].unitsPerEm
    scale = size / upem
    x = 0.0
    parts = []
    for ch in text:
        name = cmap.get(ord(ch))
        if name is None:
            x += size * 0.3
            continue
        pen = SVGPathPen(glyphs)
        glyphs[name].draw(pen)
        d = pen.getCommands()
        if d:
            parts.append(f'<g transform="translate({x:.2f} 0) scale({scale:.5f} {-scale:.5f})"><path d="{d}"/></g>')
        x += glyphs[name].width * scale + letterspacing
    return "".join(parts), x


def logo_mark(view=64):
    """The mark itself: juice drop + bolt cut-out + aura arcs (same geometry
    that ships in the adaptive icon and the favicon)."""
    return f"""
  <rect x="4" y="4" width="56" height="56" rx="17" fill="#14141A" stroke="#2A2A32" stroke-width="1"/>
  <path d="M32 12c0 0 15 16 15 23.4A15 15 0 0 1 17 35.4C17 28 32 12 32 12Z" fill="url(#lime)"/>
  <path d="M34 24.5 25.5 37h6.2l-1.8 8.4L39 33.2h-6.3Z" fill="#0E0E10"/>
  <circle cx="32" cy="32" r="27.2" fill="none" stroke="#FF3D9A" stroke-opacity=".6" stroke-width="1.3"
          stroke-dasharray="42 130" stroke-linecap="round" transform="rotate(-38 32 32)"/>
  <circle cx="53.6" cy="20" r="2.3" fill="#FF3D9A"/>
  <circle cx="10.4" cy="45.6" r="1.7" fill="#3DF5FF"/>"""


defs = """
  <defs>
    <linearGradient id="lime" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#E6FF9C"/><stop offset=".55" stop-color="#C6FF3D"/><stop offset="1" stop-color="#7FB916"/>
    </linearGradient>
    <linearGradient id="cyanish" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#3DF5FF" stop-opacity=".9"/><stop offset="1" stop-color="#3DF5FF" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="limeSoft" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#C6FF3D" stop-opacity=".16"/><stop offset="1" stop-color="#C6FF3D" stop-opacity="0"/>
    </linearGradient>
  </defs>"""

# ---------- 1. the icon on its own ----------
icon = f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="1024" height="1024">{defs}
  <rect width="64" height="64" fill="#0E0E10"/>
  {logo_mark()}
</svg>"""
(OUT / "stash-icon.svg").write_text(icon)

# ---------- 2. the presentation card ----------
word, word_w = text_path(FONTS / "SpaceGrotesk-Variable.ttf", "STASH", 136, letterspacing=-4, weight=650)
tag, _ = text_path(FONTS / "IBMPlexMono-Medium.ttf", "PHONE ENHANCER", 19, letterspacing=6)
sub, _ = text_path(FONTS / "SpaceGrotesk-Variable.ttf", "three superpowers, one thin app", 34, weight=420)
mono_l, _ = text_path(FONTS / "IBMPlexMono-Medium.ttf", "JUICE DROP · AURA RING · EDGE SHELF", 17, letterspacing=3.4)
mono_r, mono_rw = text_path(FONTS / "IBMPlexMono-SemiBold.ttf", "76%", 58)
mono_rl, mono_rlw = text_path(FONTS / "IBMPlexMono-Medium.ttf", "CHARGING", 13, letterspacing=3.2)

card = f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" width="1600" height="1000">{defs}
  <rect width="1600" height="1000" fill="#0E0E10"/>
  <g opacity=".7">
    <circle cx="1300" cy="140" r="380" fill="url(#limeSoft)"/>
    <circle cx="140" cy="900" r="320" fill="url(#cyanish)" opacity=".10"/>
  </g>
  <g stroke="#2A2A32" stroke-width="1">
    <line x1="80" y1="286" x2="1520" y2="286"/>
    <line x1="80" y1="760" x2="1520" y2="760"/>
    <line x1="1180" y1="120" x2="1180" y2="286"/>
  </g>

  <!-- the mark, oversized, sticker-tilted -->
  <g transform="translate(96 120) scale(7.4) rotate(-4 32 32)">
    {logo_mark()}
  </g>

  <!-- wordmark built from real glyph outlines -->
  <g transform="translate(660 240)" fill="#F4F4F6">{word}</g>
  <g transform="translate(664 300)" fill="#8B8B96">{tag}</g>
  <g transform="translate(660 396)" fill="#F4F4F6" opacity=".92">{sub}</g>
  <g transform="translate(660 452)" fill="#C6FF3D" opacity=".8">{mono_l}</g>

  <!-- palette chips -->
  <g transform="translate(660 540)">
    <rect width="104" height="52" rx="15" fill="#C6FF3D"/>
    <rect x="118" width="104" height="52" rx="15" fill="#FF3D9A"/>
    <rect x="236" width="104" height="52" rx="15" fill="#3DF5FF"/>
    <rect x="354" width="104" height="52" rx="15" fill="#18181C" stroke="#2A2A32"/>
  </g>

  <!-- little ring preview card -->
  <g transform="translate(1150 430)">
    <rect width="340" height="330" rx="30" fill="#18181C" stroke="#2A2A32"/>
    <circle cx="170" cy="176" r="94" fill="none" stroke="#24242C" stroke-width="16"/>
    <circle cx="170" cy="176" r="94" fill="none" stroke="#C6FF3D" stroke-width="16" stroke-linecap="round"
            stroke-dasharray="449 591" transform="rotate(-90 170 176)"/>
    <circle cx="170" cy="176" r="36" fill="#08080A" stroke="#3DF5FF" stroke-opacity=".25"/>
    <g transform="translate({170 - mono_rw / 2:.1f} 140)" fill="#F4F4F6">{mono_r}</g>
    <g transform="translate({170 - mono_rlw / 2:.1f} 194)" fill="#C6FF3D" opacity=".9">{mono_rl}</g>
    <g transform="translate(24 28)" fill="#8B8B96" opacity=".8">
      {text_path(FONTS / "IBMPlexMono-Medium.ttf", "AURA RING", 12, letterspacing=3)[0]}
    </g>
  </g>

  <!-- footer -->
  <g transform="translate(80 840)" fill="#5F5F6B">
    {text_path(FONTS / "IBMPlexMono-Medium.ttf", "COM.STASH.APP  ·  NO INTERNET  ·  NO ANALYTICS  ·  ON-DEVICE ONLY", 17, letterspacing=2.4)[0]}
  </g>
</svg>"""
(OUT / "stash-logo-card.svg").write_text(card)
print("wrote", OUT / "stash-icon.svg", OUT / "stash-logo-card.svg")
