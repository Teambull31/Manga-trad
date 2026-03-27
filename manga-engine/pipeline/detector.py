from functools import lru_cache
from pathlib import Path
from PIL import Image
import numpy as np
from ultralytics import YOLO
from models import BubbleBox


@lru_cache(maxsize=1)
def _get_model(model_path: str) -> YOLO:
    """Charge le modèle une seule fois en mémoire."""
    return YOLO(model_path)


def detect_bubbles(image: Image.Image, model_path: str = "models_data/detector.pt") -> list[BubbleBox]:
    """
    Détecte les zones de texte/bulles dans une image manga.
    Retourne une liste de BubbleBox avec coordonnées et score de confiance.
    """
    model = _get_model(model_path)
    img_array = np.array(image)
    results = model(img_array, verbose=False)

    boxes = []
    for result in results:
        for box in result.boxes:
            x1, y1, x2, y2 = [int(v) for v in box.xyxy[0]]
            conf = float(box.conf[0])
            boxes.append(BubbleBox(
                x=x1,
                y=y1,
                w=x2 - x1,
                h=y2 - y1,
                confidence=conf,
            ))

    return boxes
