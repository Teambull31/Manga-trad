from PIL import Image, ImageDraw, ImageFont
from models import BubbleData

FALLBACK_FONT = "fonts/animeace.ttf"
MIN_FONT_SIZE = 8


def render_translations(
    cleaned_image: Image.Image,
    bubbles: list[BubbleData],
    font_path: str = FALLBACK_FONT,
) -> Image.Image:
    """
    Place le texte traduit FR dans chaque bulle de l'image nettoyée.
    Utilise les métadonnées typographiques capturées avant l'inpainting.
    """
    result = cleaned_image.copy()
    draw = ImageDraw.Draw(result)

    for bubble in bubbles:
        if not bubble.text_fr:
            continue
        _draw_bubble_text(draw, bubble, font_path)

    return result


def _draw_bubble_text(draw: ImageDraw.Draw, bubble: BubbleData, font_path: str) -> None:
    box = bubble.box
    text = bubble.text_fr
    color = bubble.font.color
    target_size = bubble.font.size_px

    font_size = target_size
    while font_size >= MIN_FONT_SIZE:
        font = _load_font(font_path, font_size)
        wrapped = _wrap_text(text, font, box.w - 8)
        total_height = _text_block_height(wrapped, font)
        if total_height <= box.h - 8:
            break
        font_size -= 1
    else:
        font = _load_font(font_path, MIN_FONT_SIZE)
        wrapped = _truncate_text(text, font, box.w - 8, box.h - 8)

    _draw_centered(draw, wrapped, font, box, color)


def _load_font(font_path: str, size: int) -> ImageFont.FreeTypeFont:
    try:
        return ImageFont.truetype(font_path, size)
    except (IOError, OSError):
        return ImageFont.load_default()


def _wrap_text(text: str, font: ImageFont.FreeTypeFont, max_width: int) -> list[str]:
    words = text.split()
    lines = []
    current = ""
    for word in words:
        test = f"{current} {word}".strip()
        bbox = font.getbbox(test)
        if bbox[2] <= max_width:
            current = test
        else:
            if current:
                lines.append(current)
            current = word
    if current:
        lines.append(current)
    return lines


def _text_block_height(lines: list[str], font: ImageFont.FreeTypeFont) -> int:
    if not lines:
        return 0
    bbox = font.getbbox("Ay")
    line_height = bbox[3] - bbox[1] + 2
    return line_height * len(lines)


def _truncate_text(
    text: str, font: ImageFont.FreeTypeFont, max_width: int, max_height: int
) -> list[str]:
    lines = _wrap_text(text, font, max_width)
    result = []
    used_height = 0
    bbox = font.getbbox("Ay")
    line_height = bbox[3] - bbox[1] + 2
    for line in lines:
        if used_height + line_height > max_height:
            if result:
                result[-1] = result[-1][:-1] + "…"
            break
        result.append(line)
        used_height += line_height
    return result


def _draw_centered(
    draw: ImageDraw.Draw,
    lines: list[str],
    font: ImageFont.FreeTypeFont,
    box: "BubbleBox",
    color: tuple[int, int, int],
) -> None:
    bbox = font.getbbox("Ay")
    line_height = bbox[3] - bbox[1] + 2
    total_height = line_height * len(lines)
    y = box.y + (box.h - total_height) // 2

    for line in lines:
        bbox = font.getbbox(line)
        text_width = bbox[2] - bbox[0]
        x = box.x + (box.w - text_width) // 2
        draw.text((x, y), line, font=font, fill=color)
        y += line_height
