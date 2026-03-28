import pytest
from unittest.mock import MagicMock, patch
from PIL import Image
from models import BubbleBox
from pipeline.detector import detect_bubbles


def _make_image(w=800, h=1200):
    return Image.new("RGB", (w, h), color=(255, 255, 255))


def _mock_model_with_box(x1, y1, x2, y2, conf):
    """Helper : crée un mock de modèle YOLOv8 retournant une seule box."""
    mock_box = MagicMock()
    mock_box.xyxy = [[x1, y1, x2, y2]]
    mock_box.conf = [conf]
    mock_result = MagicMock()
    mock_result.boxes = [mock_box]
    mock_model = MagicMock()
    mock_model.return_value = [mock_result]
    return mock_model


def test_detect_returns_list_of_bubble_boxes():
    with patch("pipeline.detector._get_model", return_value=_mock_model_with_box(100, 200, 300, 400, 0.85)):
        boxes = detect_bubbles(_make_image(), model_path="models_data/detector.pt")
    assert isinstance(boxes, list)
    assert all(isinstance(b, BubbleBox) for b in boxes)


def test_detect_box_coordinates_are_correct():
    with patch("pipeline.detector._get_model", return_value=_mock_model_with_box(50, 60, 250, 180, 0.92)):
        boxes = detect_bubbles(_make_image(), model_path="models_data/detector.pt")
    assert len(boxes) == 1
    assert boxes[0].x == 50
    assert boxes[0].y == 60
    assert boxes[0].w == 200  # 250 - 50
    assert boxes[0].h == 120  # 180 - 60


def test_detect_low_confidence_box_marked_needs_review():
    box = BubbleBox(x=10, y=10, w=100, h=50, confidence=0.45)
    assert box.needs_review is True


def test_detect_empty_image_returns_empty_list():
    mock_result = MagicMock()
    mock_result.boxes = []
    mock_model = MagicMock()
    mock_model.return_value = [mock_result]
    with patch("pipeline.detector._get_model", return_value=mock_model):
        boxes = detect_bubbles(_make_image(), model_path="models_data/detector.pt")
    assert boxes == []
