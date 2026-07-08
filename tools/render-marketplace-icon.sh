#!/usr/bin/env bash
# Render tools/marketplace-icon.svg -> icon.png (128x128) for the Marketplace
# gallery. VS Code requires a PNG here; SVG is not accepted.
#
# The SVG is a full-bleed terracotta square (no white anywhere). After
# rasterising, we cut rounded, fully-transparent corners with a Pillow alpha
# mask so the icon sits cleanly on any theme (no white corners on dark themes,
# no white halo at the rounded edge).
#
# Run from the repo root:
#   python3 tools/generate-icons.py   # (re)writes tools/marketplace-icon.svg
#   tools/render-marketplace-icon.sh
set -euo pipefail
cd "$(dirname "$0")/.."
SVG=tools/marketplace-icon.svg
OUT=icon.png
tmp=$(mktemp -d)
raw="$tmp/raw.png"

# 1) rasterise the opaque full-bleed square at 4x for a clean downscale
if command -v rsvg-convert >/dev/null 2>&1; then
  rsvg-convert -w 512 -h 512 "$SVG" -o "$raw"
elif command -v magick >/dev/null 2>&1; then
  magick -background none "$SVG" -resize 512x512 "$raw"
elif command -v qlmanage >/dev/null 2>&1; then
  qlmanage -t -s 512 -o "$tmp" "$SVG" >/dev/null 2>&1
  mv "$tmp/$(basename "$SVG").png" "$raw"
else
  echo "no SVG rasteriser found (need rsvg-convert, magick, or qlmanage)" >&2
  exit 1
fi

# 2) resize to 128 and cut rounded transparent corners (needs Pillow)
python3 - "$raw" "$OUT" <<'PY'
import sys
from PIL import Image, ImageDraw
raw, out = sys.argv[1], sys.argv[2]
size, radius = 128, 28
im = Image.open(raw).convert("RGBA").resize((size, size), Image.LANCZOS)
mask = Image.new("L", (size, size), 0)
ImageDraw.Draw(mask).rounded_rectangle([0, 0, size - 1, size - 1], radius=radius, fill=255)
im.putalpha(mask)
im.save(out)
print("wrote", out)
PY
rm -rf "$tmp"
