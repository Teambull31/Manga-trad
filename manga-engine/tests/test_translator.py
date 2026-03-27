import pytest
import json
import os
from unittest.mock import patch, MagicMock
from pathlib import Path
from pipeline.translator import translate_text, _hash_text

def test_hash_is_deterministic():
    assert _hash_text("Hello world") == _hash_text("Hello world")

def test_hash_differs_for_different_texts():
    assert _hash_text("Hello") != _hash_text("World")

def test_translate_calls_deepl_api(tmp_path):
    cache_file = tmp_path / "translations.json"
    cache_file.write_text("{}")

    with patch("pipeline.translator.deepl.Translator") as MockTranslator:
        mock_instance = MagicMock()
        mock_result = MagicMock()
        mock_result.text = "Bonjour !"
        mock_instance.translate_text.return_value = mock_result
        MockTranslator.return_value = mock_instance

        result = translate_text(
            "Hello!",
            source_lang="EN",
            target_lang="FR",
            api_key="fake_key",
            cache_path=cache_file,
        )

    assert result == "Bonjour !"
    mock_instance.translate_text.assert_called_once()

def test_translate_uses_cache_on_second_call(tmp_path):
    cache_file = tmp_path / "translations.json"
    cache_file.write_text("{}")

    with patch("pipeline.translator.deepl.Translator") as MockTranslator:
        mock_instance = MagicMock()
        mock_result = MagicMock()
        mock_result.text = "Bonjour !"
        mock_instance.translate_text.return_value = mock_result
        MockTranslator.return_value = mock_instance

        translate_text("Hello!", source_lang="EN", target_lang="FR",
                      api_key="fake_key", cache_path=cache_file)
        translate_text("Hello!", source_lang="EN", target_lang="FR",
                      api_key="fake_key", cache_path=cache_file)

    assert mock_instance.translate_text.call_count == 1

def test_translate_empty_text_returns_empty():
    result = translate_text("", source_lang="EN", target_lang="FR",
                           api_key="fake_key", cache_path=Path("/tmp/t.json"))
    assert result == ""
