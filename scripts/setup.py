"""Generate a local configuration once, without reading any existing secrets."""

from pathlib import Path
from secrets import token_hex

path = Path(".env")
try:
    with path.open("x", encoding="utf8") as config:
        config.write(
            f"POSTGRES_PASSWORD={token_hex(24)}\n"
            "APP_DB_USER=study_runtime\n"
            f"APP_DB_PASSWORD={token_hex(24)}\n"
            f"AGENT_API_KEY={token_hex(32)}\n"
            "TASK_QUEUE_MODE=local\nVITE_OFFLINE_DEMO=true\n"
        )
except FileExistsError:
    print("Existing .env preserved.")
