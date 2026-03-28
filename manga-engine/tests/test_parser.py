import pytest
from pathlib import Path
from PIL import Image
from pipeline.parser import parse_input

FIXTURES = Path("tests/fixtures")


def test_parse_png_returns_one_image():
    images = parse_input(FIXTURES / "sample_page.png")
    assert len(images) == 1
    assert isinstance(images[0], Image.Image)


def test_parse_jpg_returns_one_image():
    images = parse_input(FIXTURES / "sample_page.jpg")
    assert len(images) == 1


def test_parse_cbz_returns_multiple_images():
    images = parse_input(FIXTURES / "sample.cbz")
    assert len(images) == 2
    assert all(isinstance(img, Image.Image) for img in images)


def test_parse_images_are_rgb():
    images = parse_input(FIXTURES / "sample_page.png")
    assert images[0].mode == "RGB"


def test_parse_unsupported_format_raises():
    with pytest.raises(ValueError, match="Format non supporté"):
        parse_input(Path("tests/fixtures/fake.xyz"))
