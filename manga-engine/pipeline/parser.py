from pathlib import Path
from PIL import Image
import zipfile
import io

SUPPORTED_IMAGE = {".jpg", ".jpeg", ".png"}
SUPPORTED_ARCHIVE = {".cbz"}
SUPPORTED_PDF = {".pdf"}


def parse_input(path: Path | str) -> list[Image.Image]:
    """Normalise n'importe quel format d'entrée en liste d'images PIL RGB."""
    path = Path(path)
    suffix = path.suffix.lower()

    if suffix in SUPPORTED_IMAGE:
        return [_load_image(path)]

    if suffix in SUPPORTED_ARCHIVE:
        return _parse_cbz(path)

    if suffix == ".cbr":
        return _parse_cbr(path)

    if suffix == ".pdf":
        return _parse_pdf(path)

    raise ValueError(f"Format non supporté : {suffix}")


def _load_image(path: Path) -> Image.Image:
    return Image.open(path).convert("RGB")


def _parse_cbz(path: Path) -> list[Image.Image]:
    images = []
    with zipfile.ZipFile(path, "r") as z:
        names = sorted(n for n in z.namelist() if Path(n).suffix.lower() in SUPPORTED_IMAGE)
        for name in names:
            data = z.read(name)
            images.append(Image.open(io.BytesIO(data)).convert("RGB"))
    return images


def _parse_cbr(path: Path) -> list[Image.Image]:
    import rarfile
    images = []
    with rarfile.RarFile(path, "r") as r:
        names = sorted(n for n in r.namelist() if Path(n).suffix.lower() in SUPPORTED_IMAGE)
        for name in names:
            data = r.read(name)
            images.append(Image.open(io.BytesIO(data)).convert("RGB"))
    return images


def _parse_pdf(path: Path) -> list[Image.Image]:
    import fitz  # PyMuPDF
    images = []
    doc = fitz.open(str(path))
    for page in doc:
        pix = page.get_pixmap(dpi=150)
        img = Image.frombytes("RGB", [pix.width, pix.height], pix.samples)
        images.append(img)
    doc.close()
    return images
