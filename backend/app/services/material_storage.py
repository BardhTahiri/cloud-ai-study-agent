"""Private PDF storage. Never send the container credential to clients or logs."""

from http.client import HTTPSConnection, HTTPException as ProtocolError
from urllib.parse import urlsplit
from uuid import UUID

from fastapi import HTTPException

from backend.app.core.config import settings
from backend.app.services.asset_service import _resolve_storage_path


def _blob(method: str, key: str, content: bytes | None = None) -> bytes:
    uri = urlsplit(settings.material_container_sas)
    if (
        uri.scheme != "https"
        or not uri.hostname
        or not uri.hostname.endswith(".blob.core.windows.net")
        or not uri.query
        or not uri.path.strip("/")
    ):
        raise HTTPException(503, "Private storage is not configured correctly.")
    conn = HTTPSConnection(uri.hostname, timeout=30)
    headers = {"x-ms-version": "2023-11-03"}
    if method == "PUT":
        headers.update(
            {
                "x-ms-blob-type": "BlockBlob",
                "Content-Type": "application/pdf",
                "If-None-Match": "*",
            }
        )
    try:
        conn.request(
            method, f"{uri.path.rstrip('/')}/{key}?{uri.query}", content, headers
        )
        reply = conn.getresponse()
        if reply.status == 404 and method == "DELETE":
            return b""
        if reply.status == 404 and method == "GET":
            raise HTTPException(404, "File not found.")
        if reply.status != {"PUT": 201, "GET": 200, "DELETE": 202}[method]:
            raise HTTPException(503, "Private storage is unavailable.")
        result = reply.read(25_000_001)
        if len(result) > 25_000_000:
            raise HTTPException(503, "Stored file exceeds the download limit.")
        return result
    except (OSError, ProtocolError):
        raise HTTPException(503, "Private storage is unavailable.") from None
    finally:
        conn.close()


def store(material_id: str, content: bytes) -> None:
    key = f"materials/{UUID(material_id)}.pdf"
    if settings.material_container_sas:
        _blob("PUT", key, content)
        return
    path = _resolve_storage_path(key)
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("xb") as file:
        file.write(content)


def read(material_id: str) -> bytes:
    key = f"materials/{UUID(material_id)}.pdf"
    if settings.material_container_sas:
        return _blob("GET", key)
    path = _resolve_storage_path(key)
    if not path.is_file():
        raise HTTPException(404, "File not found.")
    return path.read_bytes()


def delete(material_id: str) -> None:
    key = f"materials/{UUID(material_id)}.pdf"
    if settings.material_container_sas:
        _blob("DELETE", key)
    else:
        _resolve_storage_path(key).unlink(missing_ok=True)
