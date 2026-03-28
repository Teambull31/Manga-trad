from dataclasses import dataclass
from typing import Literal


# Seuils de confiance (ajustables empiriquement)
BUBBLE_CONFIDENCE_THRESHOLD = 0.6  # En dessous : bulle à revoir
OCR_CONFIDENCE_THRESHOLD = 0.7     # En dessous : texte OCR à revoir


@dataclass
class BubbleBox:
    x: int
    y: int
    w: int
    h: int
    confidence: float

    @property
    def needs_review(self) -> bool:
        return self.confidence < BUBBLE_CONFIDENCE_THRESHOLD


@dataclass
class FontMeta:
    size_px: int
    bold: bool
    color: tuple[int, int, int]  # RGB (r, g, b)


@dataclass
class BubbleData:
    box: BubbleBox
    text_en: str
    text_fr: str
    font: FontMeta
    status: Literal["pending", "needs_review", "validated"] = "pending"
    ocr_confidence: float = 1.0

    def __post_init__(self):
        if self.box.needs_review or self.ocr_confidence < OCR_CONFIDENCE_THRESHOLD:
            self.status = "needs_review"


@dataclass
class PageResult:
    bubbles: list[BubbleData]
    original_b64: str   # image originale encodée base64
    cleaned_b64: str    # image après inpainting
    translated_b64: str # image finale avec texte FR
