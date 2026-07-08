#!/usr/bin/env python3
"""Generate the extension's SVG icon set (Claude brand terracotta + white glyphs).

Run from repo root: python3 tools/generate-icons.py
Icons land in ./icons/. Idempotent — overwrites existing files.
"""
import os
import re

OUT = os.path.join(os.path.dirname(__file__), "..", "icons")

TERRA = "#D97757"        # Claude brand terracotta
TERRA_DARK = "#B85C3D"   # folded corner / accents
GLYPH = "#FFF4EC"        # warm white glyphs
GRAY = "#90A4AE"         # neutral fallback icons

# Folder shapes are drawn tall — filling ~y2..22 of the 24 viewBox — because
# VS Code renders the whole viewBox contained into a fixed 16px box, so less
# empty margin = a visibly larger icon at explorer size (there is no icon-size
# setting to lean on).
FOLDER_CLOSED = "M11 2H3C1.9 2 1 2.9 1 4v16c0 1.1.9 2 2 2h18c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2h-9L11 2z"
FOLDER_OPEN = ("M21 21H3c-1.1 0-2-.9-2-2V5c0-1.1.9-2 2-2h6l2 2h8c1.1 0 2 .9 2 2v2H3.7l-2 12h.03"
               "l.01-.03L4 9.5h20l-2.3 10.02C21.5 20.4 21.3 21 21 21z")
DOC = "M14 2H6c-1.1 0-2 .9-2 2v16c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V8l-6-6z"
DOC_FOLD = "M14 2v6h6z"

# Official Claude starburst — Wikimedia Commons "Claude AI symbol.svg", CC0
# (as published on anthropic.com). 100x100 viewBox, unlike the 24x24 glyphs.
OFFICIAL_SPARK = (
    "m19.6 66.5 19.7-11 .3-1-.3-.5h-1l-3.3-.2-11.2-.3L14 53l-9.5-.5-2.4-.5L0 49"
    "l.2-1.5 2-1.3 2.9.2 6.3.5 9.5.6 6.9.4L38 49.1h1.6l.2-.7-.5-.4-.4-.4L29 41"
    "l-10.6-7-5.6-4.1-3-2-1.5-2-.6-4.2 2.7-3 3.7.3.9.2 3.7 2.9 8 6.1L37 36"
    "l1.5 1.2.6-.4.1-.3-.7-1.1L33 25l-6-10.4-2.7-4.3-.7-2.6c-.3-1-.4-2-.4-3"
    "l3-4.2L28 0l4.2.6L33.8 2l2.6 6 4.1 9.3L47 29.9l2 3.8 1 3.4.3 1h.7v-.5"
    "l.5-7.2 1-8.7 1-11.2.3-3.2 1.6-3.8 3-2L61 2.6l2 2.9-.3 1.8-1.1 7.7"
    "L59 27.1l-1.5 8.2h.9l1-1.1 4.1-5.4 6.9-8.6 3-3.5L77 13l2.3-1.8h4.3"
    "l3.1 4.7-1.4 4.9-4.4 5.6-3.7 4.7-5.3 7.1-3.2 5.7.3.4h.7l12-2.6 6.4-1.1"
    "7.6-1.3 3.5 1.6.4 1.6-1.4 3.4-8.2 2-9.6 2-14.3 3.3-.2.1.2.3 6.4.6 2.8.2"
    "h6.8l12.6 1 3.3 2 1.9 2.7-.3 2-5.1 2.6-6.8-1.6-16-3.8-5.4-1.3h-.8v.4"
    "l4.6 4.5 8.3 7.5L89 80.1l.5 2.4-1.3 2-1.4-.2-9.2-7-3.6-3-8-6.8h-.5v.7"
    "l1.8 2.7 9.8 14.7.5 4.5-.7 1.4-2.6 1-2.7-.6-5.8-8-6-9-4.7-8.2-.5.4"
    "-2.9 30.2-1.3 1.5-3 1.2-2.5-2-1.4-3 1.4-6.2 1.6-8 1.3-6.4 1.2-7.9.7-2.6"
    "v-.2H49L43 72l-9 12.3-7.2 7.6-1.7.7-3-1.5.3-2.8L24 86l10-12.8 6-7.9 4-4.6"
    "-.1-.5h-.3L17.2 77.4l-4.7.6-2-2 .2-3 1-1 8-5.5Z"
)

GLYPHS = {
    # 24x24 glyph paths, drawn white on top of the base shape
    "spark": OFFICIAL_SPARK,
    "bolt": "M13 2L4 14h6l-1 8 9-12h-6l1-8z",
    "person": ("M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4z"
               "m0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"),
    "terminal": "M3.6 5.4L5 4l8 8-8 8-1.4-1.4L10.2 12 3.6 5.4zM12 18h9v2.4h-9z",
    "hook": ("M17 3a2 2 0 1 1 1 3.73V13a6 6 0 0 1-12 0v-2h3v2a3 3 0 0 0 6 0V6.73"
             "A2 2 0 0 1 17 3z"),
    "puzzle": ("M20.5 11H19V7a2 2 0 0 0-2-2h-4V3.5a2.5 2.5 0 0 0-5 0V5H4a2 2 0 0 0-2 2"
               "v3.8h1.5a2.7 2.7 0 0 1 0 5.4H2V20a2 2 0 0 0 2 2h3.8v-1.5a2.7 2.7 0 0 1 5.4 0"
               "V22H17a2 2 0 0 0 2-2v-4h1.5a2.5 2.5 0 0 0 0-5z"),
    "sync": ("M12 4V1L8 5l4 4V6c3.31 0 6 2.69 6 6 0 1.01-.25 1.97-.7 2.8l1.46 1.46"
             "A7.93 7.93 0 0 0 20 12c0-4.42-3.58-8-8-8zm0 14c-3.31 0-6-2.69-6-6 0-1.01.25-1.97.7-2.8"
             "L5.24 7.74A7.93 7.93 0 0 0 4 12c0 4.42 3.58 8 8 8v3l4-4-4-4v3z"),
    "gear": ("M12 15.5A3.5 3.5 0 0 1 8.5 12 3.5 3.5 0 0 1 12 8.5a3.5 3.5 0 0 1 3.5 3.5"
             " 3.5 3.5 0 0 1-3.5 3.5m7.43-2.53c.04-.32.07-.64.07-.97 0-.33-.03-.66-.07-1"
             "l2.11-1.63c.19-.15.24-.42.12-.64l-2-3.46c-.12-.22-.39-.31-.61-.22l-2.49 1"
             "c-.52-.39-1.06-.73-1.69-.98l-.37-2.65A.5.5 0 0 0 14 2h-4c-.25 0-.46.18-.5.42"
             "l-.37 2.65c-.63.25-1.17.59-1.69.98l-2.49-1c-.22-.09-.49 0-.61.22l-2 3.46"
             "c-.13.22-.07.49.12.64L4.57 11c-.04.34-.07.67-.07 1 0 .33.03.65.07.97"
             "l-2.11 1.66c-.19.15-.25.42-.12.64l2 3.46c.12.22.39.3.61.22l2.49-1.01"
             "c.52.4 1.06.74 1.69.99l.37 2.65c.04.24.25.42.5.42h4c.25 0 .46-.18.5-.42"
             "l.37-2.65c.63-.26 1.17-.59 1.69-.99l2.49 1.01c.22.08.49 0 .61-.22l2-3.46"
             "c.12-.22.07-.49-.12-.64l-2.11-1.66z"),
    "block": ("M12 9a5 5 0 1 0 .001 10.001A5 5 0 0 0 12 9zm0 2a3 3 0 0 1 3 3"
              "c0 .56-.15 1.08-.42 1.53l-4.1-4.11c.44-.26.96-.42 1.52-.42z"
              "m-2.58 1.47l4.11 4.1c-.45.27-.97.43-1.53.43a3 3 0 0 1-3-3"
              "c0-.56.16-1.08.42-1.53z"),
    "plug": ("M16 7V3h-2v4h-4V3H8v4H6v6l3.5 3.5V21h5v-4.5L18 13V7h-2z"),
    "branch": ("M13 14c-3.36 0-4.46 1.35-4.82 2.24 1.07.46 1.82 1.52 1.82 2.76"
               "a3 3 0 0 1-3 3 3 3 0 0 1-3-3c0-1.31.83-2.42 2-2.83V7.83"
               "C4.83 7.42 4 6.31 4 5a3 3 0 0 1 3-3 3 3 0 0 1 3 3"
               "c0 1.31-.83 2.42-2 2.83v5.29c.88-.62 2.16-1.12 4-1.12"
               " 2.67 0 3.56-1.34 3.85-2.23-1.08-.45-1.85-1.52-1.85-2.77"
               "a3 3 0 0 1 3-3 3 3 0 0 1 3 3c0 1.31-.83 2.42-2 2.83"
               "C17.71 11.57 16.5 14 13 14M7 18a1 1 0 0 0-1 1 1 1 0 0 0 1 1"
               " 1 1 0 0 0 1-1 1 1 0 0 0-1-1M7 4a1 1 0 0 0-1 1 1 1 0 0 0 1 1"
               " 1 1 0 0 0 1-1 1 1 0 0 0-1-1m10 2a1 1 0 0 0-1 1 1 1 0 0 0 1 1"
               " 1 1 0 0 0 1-1 1 1 0 0 0-1-1z"),
    "box": ("M3 3h18v4H3V3m1 5h16v13H4V8m5.5 3a.5.5 0 0 0-.5.5V13h6v-1.5"
            "a.5.5 0 0 0-.5-.5h-5z"),
    "clock": ("M12 20a8 8 0 0 0 8-8 8 8 0 0 0-8-8 8 8 0 0 0-8 8 8 8 0 0 0 8 8"
              "m0-18a10 10 0 0 1 10 10 10 10 0 0 1-10 10C6.47 22 2 17.5 2 12"
              "A10 10 0 0 1 12 2m.5 5v5.25L17 14.92l-.75 1.23L11 13V7h1.5z"),
    "check": "M9 20.42 2.79 14.21 5.62 11.38 9 14.77 18.88 4.88 21.71 7.71 9 20.42z",
}


# Simple Icons "Claude" starburst (24x24, monochrome) — used dark-on-terracotta
# for non-standard dirs inside .claude/. Source copy: tools/claude-symbol-dark.svg
_dark_svg = open(os.path.join(os.path.dirname(__file__), "claude-symbol-dark.svg")).read()
GLYPHS["spark24"] = re.search(r'd="([^"]+)"', _dark_svg).group(1)

DARK = "#3D2E28"  # warm charcoal for the dark glyph variant

# native viewBox size of each glyph path (default 24)
GLYPH_SIZE = {"spark": 100}


def svg(body):
    return ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">'
            + body + "</svg>\n")


def glyph_group(glyph, x, y, size_px, fill=GLYPH):
    """Place a glyph path scaled to size_px with its box corner at (x, y)."""
    scale = size_px / GLYPH_SIZE.get(glyph, 24)
    return (f'<g transform="translate({x},{y}) scale({scale:.4g})">'
            f'<path fill="{fill}" d="{GLYPHS[glyph]}"/></g>')


def folder(glyph, open_=False, color=TERRA, glyph_fill=GLYPH):
    base = FOLDER_OPEN if open_ else FOLDER_CLOSED
    # glyph fills most of the folder body — must stay legible at 16px
    g = ""
    if glyph:
        g = (glyph_group(glyph, 7.6, 10.8, 9, fill=glyph_fill) if open_
             else glyph_group(glyph, 6.6, 7.4, 11.5, fill=glyph_fill))
    return svg(f'<path fill="{color}" d="{base}"/>' + g)


def doc(glyph, color=TERRA):
    g = glyph_group(glyph, 6.7, 9.9, 10.6) if glyph else ""
    return svg(f'<path fill="{color}" d="{DOC}"/>'
               f'<path fill="{TERRA_DARK}" d="{DOC_FOLD}"/>' + g)


def spark_file():
    """Pure official starburst, terracotta, slight padding — for CLAUDE.md."""
    return svg(glyph_group("spark", 2, 2, 20, fill=TERRA))


def clawd():
    """Clawd — the blocky Claude Code mascot; marks installed skill folders.

    Redrawn as vector from the well-known raster: terracotta body with side
    arms, four legs, closed >< eyes.
    """
    eye = 'stroke="#1F1F1F" stroke-width="1.6" fill="none" stroke-linecap="round" stroke-linejoin="round"'
    parts = [
        f'<rect x="4" y="3.5" width="16" height="13" rx="1.5" fill="{TERRA}"/>',
        f'<rect x="1.6" y="7" width="2.4" height="4.5" rx=".6" fill="{TERRA}"/>',
        f'<rect x="20" y="7" width="2.4" height="4.5" rx=".6" fill="{TERRA}"/>',
        f'<rect x="5.6" y="16" width="2.2" height="4.6" fill="{TERRA}"/>',
        f'<rect x="8.9" y="16" width="2.2" height="4.6" fill="{TERRA}"/>',
        f'<rect x="12.9" y="16" width="2.2" height="4.6" fill="{TERRA}"/>',
        f'<rect x="16.2" y="16" width="2.2" height="4.6" fill="{TERRA}"/>',
        f'<path d="M6.8 7.2l2.5 1.6-2.5 1.6" {eye}/>',
        f'<path d="M17.2 7.2l-2.5 1.6 2.5 1.6" {eye}/>',
    ]
    return svg("".join(parts))


ICONS = {
    # folders: <name>.svg + <name>-open.svg
    # .claude gets the same pure starburst as CLAUDE.md (not a folder shape)
    "folder-claude": spark_file(),
    "folder-claude-open": spark_file(),
    "folder-claude-skills": folder("bolt"),
    "folder-claude-skills-open": folder("bolt", open_=True),
    "folder-claude-agents": folder("person"),
    "folder-claude-agents-open": folder("person", open_=True),
    "folder-claude-commands": folder("terminal"),
    "folder-claude-commands-open": folder("terminal", open_=True),
    "folder-claude-hooks": folder("hook"),
    "folder-claude-hooks-open": folder("hook", open_=True),
    "folder-claude-plugins": folder("puzzle"),
    "folder-claude-plugins-open": folder("puzzle", open_=True),
    "folder-claude-workflows": folder("sync"),
    "folder-claude-workflows-open": folder("sync", open_=True),
    "folder-claude-worktrees": folder("branch"),
    "folder-claude-worktrees-open": folder("branch", open_=True),
    "folder-claude-archive": folder("box"),
    "folder-claude-archive-open": folder("box", open_=True),
    "folder-claude-history": folder("clock"),
    "folder-claude-history-open": folder("clock", open_=True),
    "folder-claude-internals": folder("gear"),
    "folder-claude-internals-open": folder("gear", open_=True),
    "folder-claude-plans": folder("check"),
    "folder-claude-plans-open": folder("check", open_=True),
    # non-standard dirs inside .claude/ — dark starburst instead of white
    "folder-claude-custom": folder("spark24", glyph_fill=DARK),
    "folder-claude-custom-open": folder("spark24", open_=True, glyph_fill=DARK),
    # installed skill folders (.claude/skills/<name>) — the Claude Code mascot
    "folder-skill-item": clawd(),
    # files
    "file-claude": spark_file(),
    "file-skill": doc("bolt"),
    "file-claude-settings": doc("gear"),
    "file-claude-ignore": doc("block"),
    "file-mcp": svg(f'<path fill="{TERRA}" d="{GLYPHS["plug"]}"/>'),
    # neutral fallbacks for the standalone (no base theme) case
    "file": svg(f'<path fill="{GRAY}" d="{DOC}"/>'),
    "folder": folder(None, color=GRAY),
    "folder-open": folder(None, open_=True, color=GRAY),
}

os.makedirs(OUT, exist_ok=True)
for name, content in ICONS.items():
    with open(os.path.join(OUT, name + ".svg"), "w") as f:
        f.write(content)
print(f"wrote {len(ICONS)} icons to {os.path.abspath(OUT)}")


def marketplace_icon():
    """128x128 gallery/Marketplace icon: white official starburst on a
    full-bleed terracotta square. The square is intentionally NOT rounded here
    — tools/render-marketplace-icon.sh rasterises this (all terracotta, no
    white anywhere) and then cuts rounded, fully-transparent corners with a
    Pillow alpha mask, so the icon has no white background to clash with dark
    themes and no white halo at the rounded edge."""
    glyph = 92
    off = (128 - glyph) / 2
    scale = glyph / GLYPH_SIZE["spark"]
    return (
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">'
        f'<rect width="128" height="128" fill="{TERRA}"/>'
        f'<g transform="translate({off},{off}) scale({scale:.4g})">'
        f'<path fill="{GLYPH}" d="{OFFICIAL_SPARK}"/></g>'
        "</svg>\n"
    )


_mk = os.path.join(os.path.dirname(__file__), "marketplace-icon.svg")
with open(_mk, "w") as f:
    f.write(marketplace_icon())
print(f"wrote marketplace icon svg to {os.path.abspath(_mk)}")
