import numpy as np
from PIL import Image
import cv2
from models import BubbleBox


def inpaint_bubbles(image: Image.Image, boxes: list[BubbleBox]) -> Image.Image:
    """
    Efface le texte original dans chaque bulle et reconstruit le fond.
    Utilise LaMa (deep learning) avec fallback OpenCV si LaMa échoue ou n'est pas installé.
    """
    if not boxes:
        return image.copy()

    mask = _build_mask(image, boxes)

    try:
        return _lama_inpaint(image, mask)
    except Exception:
        return _opencv_inpaint(image, mask)


def _build_mask(image: Image.Image, boxes: list[BubbleBox]) -> np.ndarray:
    """Crée un masque binaire blanc sur les zones de texte à effacer."""
    mask = np.zeros((image.height, image.width), dtype=np.uint8)
    for box in boxes:
        margin = 4
        x1 = max(0, box.x + margin)
        y1 = max(0, box.y + margin)
        x2 = min(image.width, box.x + box.w - margin)
        y2 = min(image.height, box.y + box.h - margin)
        mask[y1:y2, x1:x2] = 255
    return mask


def _lama_inpaint(image: Image.Image, mask: np.ndarray) -> Image.Image:
    """Inpainting via LaMa (iopaint). Raises ImportError if iopaint not installed."""
    from iopaint.model_manager import ModelManager
    from iopaint.schema import HDStrategy

    img_array = np.array(image)
    model = ModelManager(name="lama", device="cpu")
    config = {"hd_strategy": HDStrategy.ORIGINAL, "hd_strategy_crop_margin": 32}
    result = model(img_array, mask, config)
    return Image.fromarray(result)


def _opencv_inpaint(image: Image.Image, mask: np.ndarray) -> Image.Image:
    """Fallback : inpainting OpenCV (Navier-Stokes)."""
    img_array = np.array(image)
    img_bgr = cv2.cvtColor(img_array, cv2.COLOR_RGB2BGR)
    result_bgr = cv2.inpaint(img_bgr, mask, inpaintRadius=3, flags=cv2.INPAINT_NS)
    result_rgb = cv2.cvtColor(result_bgr, cv2.COLOR_BGR2RGB)
    return Image.fromarray(result_rgb)
