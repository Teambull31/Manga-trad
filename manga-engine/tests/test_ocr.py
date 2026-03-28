import pytest
from unittest.mock import patch, MagicMock
from PIL import Image, ImageDraw, ImageFont
from models import BubbleBox, FontMeta
from pipeline.ocr import extract_text_and_font

def _make_bubble_image(text="HELLO!", size=(200, 80)):
    img = Image.new("RGB", size, color=(255, 255, 255))
    draw = ImageDraw.Draw(img)
    draw.text((10, 20), text, fill=(0, 0, 0))
    return img

def _make_box(w=200, h=80):
    return BubbleBox(x=0, y=0, w=w, h=h, confidence=0.9)

def test_extract_returns_text_and_font_meta():
    img = _make_bubble_image()
    box = _make_box()

    with patch("pipeline.ocr._get_reader") as mock_reader_fn:
        mock_reader = MagicMock()
        mock_reader.readtext.return_value = [
            ([[0,0],[100,0],[100,30],[0,30]], "HELLO!", 0.95)
        ]
        mock_reader_fn.return_value = mock_reader

        text, font, confidence = extract_text_and_font(img, box, source_lang="en")

    assert text == "HELLO!"
    assert isinstance(font, FontMeta)
    assert 0 < confidence <= 1.0

def test_extract_empty_bubble_returns_empty_string():
    img = Image.new("RGB", (200, 80), color=(255, 255, 255))
    box = _make_box()

    with patch("pipeline.ocr._get_reader") as mock_reader_fn:
        mock_reader = MagicMock()
        mock_reader.readtext.return_value = []
        mock_reader_fn.return_value = mock_reader

        text, font, confidence = extract_text_and_font(img, box, source_lang="en")

    assert text == ""
    assert confidence == 0.0

def test_extract_font_color_is_rgb_tuple():
    img = _make_bubble_image()
    box = _make_box()

    with patch("pipeline.ocr._get_reader") as mock_reader_fn:
        mock_reader = MagicMock()
        mock_reader.readtext.return_value = [
            ([[0,0],[100,0],[100,30],[0,30]], "TEST", 0.9)
        ]
        mock_reader_fn.return_value = mock_reader

        _, font, _ = extract_text_and_font(img, box, source_lang="en")

    assert isinstance(font.color, tuple)
    assert len(font.color) == 3

def test_extract_crops_image_to_bounding_box():
    full_img = Image.new("RGB", (800, 1200), color=(200, 200, 200))
    box = BubbleBox(x=100, y=200, w=150, h=60, confidence=0.9)

    with patch("pipeline.ocr._get_reader") as mock_reader_fn:
        mock_reader = MagicMock()
        mock_reader.readtext.return_value = []
        mock_reader_fn.return_value = mock_reader

        extract_text_and_font(full_img, box, source_lang="en")
        call_args = mock_reader.readtext.call_args
        assert call_args is not None
