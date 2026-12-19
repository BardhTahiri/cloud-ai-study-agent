import json
from pathlib import Path
from backend.app.main import app

Path("frontend/openapi.json").write_text(json.dumps(app.openapi()), encoding="utf8")
