from models import BubbleBox, FontMeta, BubbleData, PageResult


def test_bubble_box_needs_review_when_low_confidence():
    box = BubbleBox(x=10, y=20, w=100, h=50, confidence=0.5)
    assert box.needs_review is True


def test_bubble_box_no_review_when_high_confidence():
    box = BubbleBox(x=10, y=20, w=100, h=50, confidence=0.8)
    assert box.needs_review is False


def test_bubble_data_default_status_is_pending():
    box = BubbleBox(x=0, y=0, w=50, h=30, confidence=0.9)
    font = FontMeta(size_px=14, bold=False, color=(0, 0, 0))
    bubble = BubbleData(box=box, text_en="Hello", text_fr="Bonjour", font=font)
    assert bubble.status == "pending"


def test_page_result_contains_bubbles():
    result = PageResult(bubbles=[], original_b64="", cleaned_b64="", translated_b64="")
    assert result.bubbles == []


def test_bubble_data_status_needs_review_when_box_low_confidence():
    box = BubbleBox(x=0, y=0, w=50, h=30, confidence=0.4)  # < 0.6 → needs_review
    font = FontMeta(size_px=14, bold=False, color=(0, 0, 0))
    bubble = BubbleData(box=box, text_en="Hello", text_fr="Bonjour", font=font)
    assert bubble.status == "needs_review"


def test_bubble_data_status_needs_review_when_low_ocr_confidence():
    box = BubbleBox(x=0, y=0, w=50, h=30, confidence=0.9)  # OK
    font = FontMeta(size_px=14, bold=False, color=(0, 0, 0))
    bubble = BubbleData(box=box, text_en="Hello", text_fr="Bonjour", font=font, ocr_confidence=0.5)  # < 0.7
    assert bubble.status == "needs_review"
