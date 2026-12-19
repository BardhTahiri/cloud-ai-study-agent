from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.responses import FileResponse


def serve_client(app: FastAPI, directory: str) -> None:
    root = Path(directory).resolve()

    @app.get("/{path:path}", include_in_schema=False)
    def client(path: str) -> FileResponse:
        if path.split("/")[0] == "api":
            raise HTTPException(404)
        target = (root / path).resolve()
        if not target.is_relative_to(root):
            raise HTTPException(404)
        if target.is_file():
            return FileResponse(target)
        if path in {"", "register", "login", "workspace"}:
            return FileResponse(
                root / "index.html", headers={"Cache-Control": "no-cache"}
            )
        raise HTTPException(404)
