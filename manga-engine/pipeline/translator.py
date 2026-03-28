import hashlib
import json
import time
from pathlib import Path
import deepl

CACHE_PATH = Path("cache/translations.json")


def _hash_text(text: str) -> str:
    return hashlib.md5(text.encode()).hexdigest()


def _load_cache(cache_path: Path) -> dict:
    if cache_path.exists():
        return json.loads(cache_path.read_text())
    return {}


def _save_cache(cache: dict, cache_path: Path) -> None:
    cache_path.parent.mkdir(parents=True, exist_ok=True)
    cache_path.write_text(json.dumps(cache, ensure_ascii=False, indent=2))


def translate_text(
    text: str,
    source_lang: str = "EN",
    target_lang: str = "FR",
    api_key: str = "",
    cache_path: Path = CACHE_PATH,
    max_retries: int = 3,
) -> str:
    """
    Traduit un texte via DeepL API avec cache local.
    source_lang et target_lang suivent les codes DeepL (ex: "EN", "FR", "JA", "KO", "ZH").
    """
    if not text.strip():
        return ""

    cache_key = f"{source_lang}:{target_lang}:{_hash_text(text)}"
    cache = _load_cache(cache_path)

    if cache_key in cache:
        return cache[cache_key]

    translator = deepl.Translator(api_key)

    for attempt in range(max_retries):
        try:
            result = translator.translate_text(
                text,
                source_lang=source_lang,
                target_lang=target_lang,
            )
            translated = result.text
            cache[cache_key] = translated
            _save_cache(cache, cache_path)
            return translated
        except deepl.TooManyRequestsException:
            if attempt < max_retries - 1:
                time.sleep(2 ** attempt)
            else:
                raise
