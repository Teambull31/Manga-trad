# pipeline/orchestrator.py
import base64
import io
from pathlib import Path
from PIL import Image
from models import BubbleData, PageResult
from pipeline.detector import detect_bubbles
from pipeline.ocr import extract_text_and_font
from pipeline.translator import translate_text
from pipeline.inpainter import inpaint_bubbles
from pipeline.renderer import render_translations

CACHE_PATH = Path("cache/translations.json")


def process_page(
    image: Image.Image,
    source_lang: str = "EN",
    target_lang: str = "FR",
    deepl_key: str = "",
    font_path: str = "fonts/animeace.ttf",
    model_path: str = "models_data/detector.pt",
) -> PageResult:
    """
    Pipeline complet : image originale → PageResult avec bulles traduites.
    L'OCR et l'analyse de police ont lieu AVANT l'inpainting.
    """
    # Étape 2 : Détection des bulles
    boxes = detect_bubbles(image, model_path=model_path)

    # Étape 3 : OCR + Font Analysis (sur image originale — avant effacement)
    bubbles: list[BubbleData] = []
    for box in boxes:
        text_en, font_meta, ocr_conf = extract_text_and_font(image, box, source_lang=source_lang.lower())

        # Étape 4 : Traduction
        text_fr = ""
        if text_en:
            text_fr = translate_text(
                text_en,
                source_lang=source_lang,
                target_lang=target_lang,
                api_key=deepl_key,
                cache_path=CACHE_PATH,
            )

        bubble = BubbleData(
            box=box,
            text_en=text_en,
            text_fr=text_fr,
            font=font_meta,
            ocr_confidence=ocr_conf,
        )
        bubbles.append(bubble)

    # Étape 5 : Inpainting (efface le texte original)
    cleaned = inpaint_bubbles(image, boxes)

    # Étape 6 : Rendu du texte FR
    translated = render_translations(cleaned, bubbles, font_path=font_path)

    return PageResult(
        bubbles=bubbles,
        original_b64=_to_b64(image),
        cleaned_b64=_to_b64(cleaned),
        translated_b64=_to_b64(translated),
    )


def _to_b64(image: Image.Image) -> str:
    buf = io.BytesIO()
    image.save(buf, format="PNG")
    return base64.b64encode(buf.getvalue()).decode()
