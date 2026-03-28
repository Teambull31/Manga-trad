# Fonts

## Anime Ace (recommended)

Download "Anime Ace" from https://www.fontspace.com/anime-ace-font-f9690
and place the file `animeace.ttf` in this folder.

The font renderer (`pipeline/renderer.py`) will fall back to `ImageFont.load_default()`
if `animeace.ttf` is not found.

## Fallback

DejaVu Sans is available system-wide on Linux and can be used as a fallback:
- `/usr/share/fonts/dejavu-sans-fonts/DejaVuSans.ttf`
