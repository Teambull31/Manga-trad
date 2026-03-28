# tests/test_api.py
import pytest
import base64
import json
from unittest.mock import patch, MagicMock
from PIL import Image
import io
from httpx import AsyncClient, ASGITransport
from models import BubbleBox, FontMeta, BubbleData, PageResult

def _make_b64_image():
    img = Image.new("RGB", (100, 100), color=(255, 255, 255))
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    return base64.b64encode(buf.getvalue()).decode()

@pytest.fixture
def mock_page_result():
    box = BubbleBox(x=10, y=10, w=80, h=40, confidence=0.9)
    font = FontMeta(size_px=14, bold=False, color=(0, 0, 0))
    bubble = BubbleData(box=box, text_en="Hi", text_fr="Salut", font=font)
    return PageResult(
        bubbles=[bubble],
        original_b64=_make_b64_image(),
        cleaned_b64=_make_b64_image(),
        translated_b64=_make_b64_image(),
    )

@pytest.mark.asyncio
async def test_status_returns_ok():
    from main import app
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        resp = await client.get("/status")
    assert resp.status_code == 200
    data = resp.json()
    assert data["status"] == "ok"

@pytest.mark.asyncio
async def test_process_returns_page_result(mock_page_result):
    from main import app
    with patch("main.process_page", return_value=mock_page_result):
        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
            resp = await client.post("/process", json={
                "image_b64": _make_b64_image(),
                "source_lang": "EN",
                "target_lang": "FR",
            })
    assert resp.status_code == 200
    data = resp.json()
    assert "bubbles" in data
    assert "translated_b64" in data

@pytest.mark.asyncio
async def test_translate_text_endpoint():
    from main import app
    with patch("main.translate_text", return_value="Bonjour"):
        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
            resp = await client.post("/translate", json={
                "text": "Hello",
                "source_lang": "EN",
                "target_lang": "FR",
            })
    assert resp.status_code == 200
    assert resp.json()["text_fr"] == "Bonjour"

@pytest.mark.asyncio
async def test_process_invalid_base64_returns_422():
    from main import app
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        resp = await client.post("/process", json={
            "image_b64": "not_valid_base64!!!",
            "source_lang": "EN",
            "target_lang": "FR",
        })
    assert resp.status_code == 422
