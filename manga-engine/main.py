# main.py
import base64
import io
import os
from pathlib import Path
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, field_validator
from PIL import Image

from pipeline.orchestrator import process_page
from pipeline.translator import translate_text

load_dotenv()

app = FastAPI(title="manga-engine", version="1.0.0")

DEEPL_KEY = os.getenv("DEEPL_API_KEY", "")
FONT_PATH = "fonts/animeace.ttf"
MODEL_PATH = "models_data/detector.pt"


class ProcessRequest(BaseModel):
    image_b64: str
    source_lang: str = "EN"
    target_lang: str = "FR"

    @field_validator("image_b64")
    @classmethod
    def validate_base64(cls, v: str) -> str:
        try:
            base64.b64decode(v, validate=True)
        except Exception:
            raise ValueError("image_b64 n'est pas un base64 valide")
        return v


class TranslateRequest(BaseModel):
    text: str
    source_lang: str = "EN"
    target_lang: str = "FR"


@app.get("/status")
def status():
    return {
        "status": "ok",
        "version": "1.0.0",
        "deepl_configured": bool(DEEPL_KEY),
    }


@app.post("/process")
def process(req: ProcessRequest):
    try:
        img_data = base64.b64decode(req.image_b64)
        image = Image.open(io.BytesIO(img_data)).convert("RGB")
    except Exception as e:
        raise HTTPException(status_code=422, detail=f"Image invalide : {e}")

    result = process_page(
        image,
        source_lang=req.source_lang,
        target_lang=req.target_lang,
        deepl_key=DEEPL_KEY,
        font_path=FONT_PATH,
        model_path=MODEL_PATH,
    )

    return {
        "bubbles": [
            {
                "box": {"x": b.box.x, "y": b.box.y, "w": b.box.w, "h": b.box.h},
                "text_en": b.text_en,
                "text_fr": b.text_fr,
                "status": b.status,
                "ocr_confidence": b.ocr_confidence,
                "font": {
                    "size_px": b.font.size_px,
                    "bold": b.font.bold,
                    "color": list(b.font.color),
                },
            }
            for b in result.bubbles
        ],
        "original_b64": result.original_b64,
        "cleaned_b64": result.cleaned_b64,
        "translated_b64": result.translated_b64,
    }


@app.post("/translate")
def translate(req: TranslateRequest):
    text_fr = translate_text(
        req.text,
        source_lang=req.source_lang,
        target_lang=req.target_lang,
        api_key=DEEPL_KEY,
    )
    return {"text_fr": text_fr}


if __name__ == "__main__":
    import uvicorn
    host = os.getenv("ENGINE_HOST", "127.0.0.1")
    port = int(os.getenv("ENGINE_PORT", "8742"))
    uvicorn.run("main:app", host=host, port=port, reload=False)
