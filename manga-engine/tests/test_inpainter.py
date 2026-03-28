import pytest
from unittest.mock import patch, MagicMock
from PIL import Image
from models import BubbleBox
from pipeline.inpainter import inpaint_bubbles

def _make_page(w=800, h=1200):
    return Image.new("RGB", (w, h), color=(240, 240, 240))

def test_inpaint_returns_pil_image():
    page = _make_page()
    boxes = [BubbleBox(x=100, y=100, w=200, h=80, confidence=0.9)]

    with patch("pipeline.inpainter._lama_inpaint") as mock_lama:
        mock_lama.return_value = page.copy()
        result = inpaint_bubbles(page, boxes)

    assert isinstance(result, Image.Image)

def test_inpaint_same_dimensions_as_input():
    page = _make_page(800, 1200)
    boxes = [BubbleBox(x=50, y=50, w=150, h=60, confidence=0.85)]

    with patch("pipeline.inpainter._lama_inpaint") as mock_lama:
        mock_lama.return_value = page.copy()
        result = inpaint_bubbles(page, boxes)

    assert result.size == page.size

def test_inpaint_no_boxes_returns_original():
    page = _make_page()
    result = inpaint_bubbles(page, [])
    assert result.size == page.size

def test_inpaint_falls_back_to_opencv_on_lama_failure():
    page = _make_page()
    boxes = [BubbleBox(x=100, y=100, w=200, h=80, confidence=0.9)]

    with patch("pipeline.inpainter._lama_inpaint", side_effect=RuntimeError("LaMa failed")):
        with patch("pipeline.inpainter._opencv_inpaint") as mock_cv:
            mock_cv.return_value = page.copy()
            result = inpaint_bubbles(page, boxes)
            mock_cv.assert_called_once()

    assert isinstance(result, Image.Image)
