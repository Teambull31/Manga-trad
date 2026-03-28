from functools import lru_cache
import numpy as np
from PIL import Image
import easyocr
from models import BubbleBox, FontMeta


@lru_cache(maxsize=4)
def _get_reader(lang: str) -> easyocr.Reader:
    """Charge le reader EasyOCR une fois par langue."""
    return easyocr.Reader([lang], gpu=False, verbose=False)


def extract_text_and_font(
    image: Image.Image,
    box: BubbleBox,
    source_lang: str = "en",
) -> tuple[str, FontMeta, float]:
    """
    Extrait le texte et les métadonnées typographiques d'une bulle.
    Doit être appelé AVANT l'inpainting.

    Returns:
        (texte extrait, FontMeta, score de confiance OCR)
    """
    cropped = image.crop((box.x, box.y, box.x + box.w, box.y + box.h))
    img_array = np.array(cropped)

    reader = _get_reader(source_lang)
    results = reader.readtext(img_array)

    if not results:
        font = _estimate_font(cropped)
        return "", font, 0.0

    texts = [r[1] for r in results]
    confidences = [r[2] for r in results]
    full_text = " ".join(texts)
    avg_confidence = sum(confidences) / len(confidences)

    font = _estimate_font(cropped)
    return full_text, font, avg_confidence


def _estimate_font(cropped: Image.Image) -> FontMeta:
    """
    Estime les caractéristiques typographiques à partir de l'image.
    """
    img_array = np.array(cropped.convert("L"))

    dark_mask = img_array < 100
    if dark_mask.any():
        text_color: tuple[int, int, int] = (0, 0, 0)
    else:
        text_color = (255, 255, 255)

    estimated_size = max(8, cropped.height // 3)

    contrast = int(img_array.max()) - int(img_array.min())
    is_bold = contrast > 200

    return FontMeta(size_px=estimated_size, bold=is_bold, color=text_color)
