from __future__ import annotations

import hashlib
import re
import warnings
from dataclasses import dataclass, field
from io import BytesIO

from fastapi import HTTPException, UploadFile
from PIL import Image


MAX_PDF_IMAGES = 24
MAX_IMAGE_BYTES = 25_000_000
MAX_IMAGE_DIMENSION = 1800
MIN_IMAGE_WIDTH = 160
MIN_IMAGE_HEIGHT = 100
MIN_IMAGE_AREA = 30_000
DEFAULT_REQUESTED_IMAGES = 3
MAX_REQUESTED_IMAGES = 6
IMAGE_TERMS = r"(?:images?|pictures?|figures?|diagrams?|charts?|graphs?|illustrations?|visuals?)"
COUNT_TOKEN = r"(?:[1-9]\d*|one|two|three|four|five|six)"
IMAGE_TERM_PATTERN = re.compile(
    rf"\b{IMAGE_TERMS}\b",
    re.IGNORECASE,
)
NEGATIVE_IMAGE_PATTERN = re.compile(
    r"\b(?:no|without)\s+(?:important\s+)?(?:images?|pictures?|figures?|diagrams?|charts?|graphs?|visuals?)\b"
    r"|\bdo\s+not\s+(?:include|add|show|use)\s+(?:any\s+)?"
    r"(?:images?|pictures?|figures?|diagrams?|charts?|graphs?|visuals?)\b",
    re.IGNORECASE,
)
COUNT_BEFORE_IMAGE_PATTERN = re.compile(
    rf"\b(?P<count>{COUNT_TOKEN})\b\s+"
    rf"(?:(?:of|the|most|very|key|important|relevant|useful|best|pdf|source)\s+){{0,6}}"
    rf"{IMAGE_TERMS}\b",
    re.IGNORECASE,
)
COUNT_AFTER_IMAGE_PATTERN = re.compile(
    rf"\b{IMAGE_TERMS}\b\s*"
    rf"(?:(?:(?::|=|-|,)\s*)|(?:(?:count|limit|total|up\s+to|maximum|max|around|about|exactly)\s+)){{1,3}}"
    rf"(?P<count>{COUNT_TOKEN})\b",
    re.IGNORECASE,
)
NUMBER_WORDS = {"one": 1, "two": 2, "three": 3, "four": 4, "five": 5, "six": 6}


@dataclass(frozen=True)
class ExtractedImage:
    content: bytes
    extension: str
    media_type: str
    width: int
    height: int
    page_number: int
    nearby_text: str


@dataclass(frozen=True)
class ExtractedMaterial:
    text: str
    images: list[ExtractedImage]
    pages: list[str] = field(default_factory=list)


async def extract_text_from_upload(file: UploadFile) -> str:
    return (await extract_material_from_upload(file)).text


async def extract_material_from_upload(
    file: UploadFile,
    *,
    include_pdf_images: bool = False,
) -> ExtractedMaterial:
    content = await file.read(25_000_001)
    if len(content) > 25_000_000:
        raise HTTPException(413,"Files must be at most 25 MB.")
    filename = file.filename or "uploaded-material"

    if filename.lower().endswith(".pdf"):
        return _extract_pdf_material(content, include_images=include_pdf_images)

    return ExtractedMaterial(text=clean_extracted_text(_decode_text(content)), images=[])


def _extract_pdf_text(content: bytes) -> str:
    return _extract_pdf_material(content, include_images=False).text


def _extract_pdf_material(content: bytes, *, include_images: bool) -> ExtractedMaterial:
    images: list[ExtractedImage] = []
    try:
        from pypdf import PdfReader

        if not content.startswith(b"%PDF-"):
            raise HTTPException(422,"Invalid PDF signature.")
        reader = PdfReader(BytesIO(content))
        if reader.is_encrypted:
            raise HTTPException(422,"Unlock the PDF before uploading.")
        if len(reader.pages)>300:
            raise HTTPException(422,"Please select a PDF with at most 300 pages.")
        pages: list[str] = []
        seen_hashes: set[str] = set()
        for page_number, page in enumerate(reader.pages, start=1):
            page_text = clean_extracted_text(page.extract_text() or "")
            pages.append(page_text)
            if sum(map(len,pages))>1_000_000:
                raise HTTPException(413,"PDF contains too much text.")
            if include_images and len(images) < MAX_PDF_IMAGES:
                images.extend(
                    _extract_page_images(
                        page,
                        page_number=page_number,
                        nearby_text=page_text[:1200],
                        seen_hashes=seen_hashes,
                        remaining=MAX_PDF_IMAGES - len(images),
                    )
                )

        text = "\n".join(page for page in pages if page)
        if text:
            return ExtractedMaterial(text=clean_extracted_text(text), images=images,pages=pages)
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(422,"This PDF could not be read.") from exc
    raise HTTPException(422,"No readable text. Scanned PDFs require OCR before upload.")


def parse_requested_image_count(prompt: str) -> int:
    if not IMAGE_TERM_PATTERN.search(prompt) or NEGATIVE_IMAGE_PATTERN.search(prompt):
        return 0

    matches = [
        *COUNT_BEFORE_IMAGE_PATTERN.finditer(prompt),
        *COUNT_AFTER_IMAGE_PATTERN.finditer(prompt),
    ]
    if not matches:
        return DEFAULT_REQUESTED_IMAGES

    raw_count = min(matches, key=lambda match: match.start()).group("count").lower()
    count = NUMBER_WORDS.get(raw_count, int(raw_count) if raw_count.isdigit() else DEFAULT_REQUESTED_IMAGES)
    return max(1, min(count, MAX_REQUESTED_IMAGES))


def _extract_page_images(
    page,
    *,
    page_number: int,
    nearby_text: str,
    seen_hashes: set[str],
    remaining: int,
) -> list[ExtractedImage]:
    extracted: list[ExtractedImage] = []
    try:
        page_images = page.images
    except Exception:
        return extracted

    for image_file in page_images:
        if len(extracted) >= remaining:
            break
        try:
            normalized = _normalize_image(image_file.data)
        except Exception:
            continue
        if normalized is None:
            continue

        content, extension, media_type, width, height = normalized
        digest = hashlib.sha256(content).hexdigest()
        if digest in seen_hashes:
            continue
        seen_hashes.add(digest)
        extracted.append(
            ExtractedImage(
                content=content,
                extension=extension,
                media_type=media_type,
                width=width,
                height=height,
                page_number=page_number,
                nearby_text=nearby_text,
            )
        )
    return extracted


def _normalize_image(content: bytes) -> tuple[bytes, str, str, int, int] | None:
    if not content or len(content) > MAX_IMAGE_BYTES:
        return None

    with warnings.catch_warnings():
        warnings.simplefilter("error", Image.DecompressionBombWarning)
        with Image.open(BytesIO(content)) as source:
            source.load()
            if (
                source.width < MIN_IMAGE_WIDTH
                or source.height < MIN_IMAGE_HEIGHT
                or source.width * source.height < MIN_IMAGE_AREA
            ):
                return None

            image = source.copy()
            image.thumbnail((MAX_IMAGE_DIMENSION, MAX_IMAGE_DIMENSION), Image.Resampling.LANCZOS)
            output = BytesIO()
            has_alpha = image.mode in {"RGBA", "LA"} or "transparency" in image.info
            if has_alpha:
                image.convert("RGBA").save(output, format="PNG", optimize=True)
                extension, media_type = ".png", "image/png"
            elif (source.format or "").upper() in {"JPEG", "JPG"}:
                image.convert("RGB").save(output, format="JPEG", quality=88, optimize=True)
                extension, media_type = ".jpg", "image/jpeg"
            else:
                image.convert("RGB").save(output, format="PNG", optimize=True)
                extension, media_type = ".png", "image/png"

    return output.getvalue(), extension, media_type, image.width, image.height


def _decode_text(content: bytes) -> str:
    for encoding in ("utf-8", "latin-1"):
        try:
            return content.decode(encoding)
        except UnicodeDecodeError:
            continue
    return content.decode("utf-8", errors="ignore")


def clean_extracted_text(text: str) -> str:
    """Normalize PDF/text extraction output before validation and storage."""

    safe_text = text.encode("utf-8", errors="ignore").decode("utf-8", errors="ignore")
    safe_text = safe_text.replace("\x00", " ")
    safe_text = re.sub(r"[\x01-\x08\x0b\x0c\x0e-\x1f\x7f]", " ", safe_text)
    return re.sub(r"[ \t]+", " ", safe_text).strip()
