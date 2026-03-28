import pytest
from PIL import Image
from models import BubbleBox, FontMeta, BubbleData
from pipeline.renderer import render_translations

def _make_page(w=800, h=1200):
    return Image.new("RGB", (w, h), color=(255, 255, 255))

def _make_bubble(text_fr="Bonjour !", x=100, y=100, w=200, h=80):
    box = BubbleBox(x=x, y=y, w=w, h=h, confidence=0.9)
    font = FontMeta(size_px=16, bold=False, color=(0, 0, 0))
    return BubbleData(box=box, text_en="Hello!", text_fr=text_fr, font=font)

def test_render_returns_pil_image():
    page = _make_page()
    bubbles = [_make_bubble()]
    result = render_translations(page, bubbles, font_path="fonts/animeace.ttf")
    assert isinstance(result, Image.Image)

def test_render_same_size_as_input():
    page = _make_page(800, 1200)
    bubbles = [_make_bubble()]
    result = render_translations(page, bubbles, font_path="fonts/animeace.ttf")
    assert result.size == page.size

def test_render_no_bubbles_returns_same_image():
    page = _make_page()
    result = render_translations(page, [], font_path="fonts/animeace.ttf")
    assert result.size == page.size

def test_render_long_text_does_not_crash():
    page = _make_page()
    long_text = "Ce texte est vraiment très long et ne rentre probablement pas dans la bulle."
    bubbles = [_make_bubble(text_fr=long_text, w=100, h=40)]
    result = render_translations(page, bubbles, font_path="fonts/animeace.ttf")
    assert isinstance(result, Image.Image)
