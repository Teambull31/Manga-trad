# tests/test_orchestrator.py
import pytest
from unittest.mock import patch, MagicMock
from PIL import Image
from models import BubbleBox, FontMeta, BubbleData, PageResult
from pipeline.orchestrator import process_page

def _make_page():
    return Image.new("RGB", (800, 1200), color=(255, 255, 255))

def _make_bubble_data():
    box = BubbleBox(x=10, y=10, w=100, h=50, confidence=0.85)
    font = FontMeta(size_px=14, bold=False, color=(0, 0, 0))
    return BubbleData(box=box, text_en="Hello!", text_fr="Bonjour !", font=font)

def test_process_page_returns_page_result():
    page = _make_page()
    bubble = _make_bubble_data()

    with patch("pipeline.orchestrator.detect_bubbles", return_value=[bubble.box]), \
         patch("pipeline.orchestrator.extract_text_and_font", return_value=("Hello!", bubble.font, 0.9)), \
         patch("pipeline.orchestrator.translate_text", return_value="Bonjour !"), \
         patch("pipeline.orchestrator.inpaint_bubbles", return_value=page.copy()), \
         patch("pipeline.orchestrator.render_translations", return_value=page.copy()):

        result = process_page(page, source_lang="EN", target_lang="FR",
                             deepl_key="fake", font_path="fonts/animeace.ttf")

    assert isinstance(result, PageResult)

def test_process_page_result_has_bubbles():
    page = _make_page()

    with patch("pipeline.orchestrator.detect_bubbles", return_value=[
        BubbleBox(x=10, y=10, w=100, h=50, confidence=0.85)
    ]), \
         patch("pipeline.orchestrator.extract_text_and_font", return_value=(
             "Test", FontMeta(size_px=14, bold=False, color=(0,0,0)), 0.9
         )), \
         patch("pipeline.orchestrator.translate_text", return_value="Essai"), \
         patch("pipeline.orchestrator.inpaint_bubbles", return_value=page.copy()), \
         patch("pipeline.orchestrator.render_translations", return_value=page.copy()):

        result = process_page(page, source_lang="EN", target_lang="FR",
                             deepl_key="fake", font_path="fonts/animeace.ttf")

    assert len(result.bubbles) == 1
    assert result.bubbles[0].text_en == "Test"
    assert result.bubbles[0].text_fr == "Essai"

def test_process_page_images_are_base64_strings():
    page = _make_page()

    with patch("pipeline.orchestrator.detect_bubbles", return_value=[]), \
         patch("pipeline.orchestrator.inpaint_bubbles", return_value=page.copy()), \
         patch("pipeline.orchestrator.render_translations", return_value=page.copy()):

        result = process_page(page, source_lang="EN", target_lang="FR",
                             deepl_key="fake", font_path="fonts/animeace.ttf")

    assert isinstance(result.original_b64, str)
    assert isinstance(result.translated_b64, str)
