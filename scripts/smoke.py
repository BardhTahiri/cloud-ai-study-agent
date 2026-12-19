"""Run against a dedicated synthetic account. No materials or credentials are printed."""

from http.cookiejar import CookieJar
import json
import os
import secrets
import sys
from time import sleep
from urllib.request import Request, build_opener, HTTPCookieProcessor

base, revision = sys.argv[1:]
client = build_opener(HTTPCookieProcessor(CookieJar()))


def request(path: str, data: dict | None = None, method: str | None = None):
    req = Request(
        base + path,
        json.dumps(data).encode() if data else None,
        {"Content-Type": "application/json", "X-Study-Request": "1"},
        method=method,
    )
    with client.open(req, timeout=20) as res:
        if res.status != 204:
            return json.load(res)


assert request("/ready")["revision"] == revision
if base != "http://127.0.0.1:4179" and not base.startswith("https://"):
    raise RuntimeError("Hosted smoke requires HTTPS")
if os.getenv("SMOKE_EMAIL"):
    request(
        "/api/auth/login",
        dict(email=os.environ["SMOKE_EMAIL"], password=os.environ["SMOKE_PASSWORD"]),
    )
else:
    assert base == "http://127.0.0.1:4179"
    request(
        "/api/auth/register",
        dict(
            name="QA",
            email=secrets.token_hex(8) + "@example.org",
            password=secrets.token_hex(),
        ),
    )
task = request(
    "/api/study-tasks",
    dict(
        title="Smoke test",
        provider="offline",
        material_text="CPU scheduling assigns processor time to processes. Round robin uses time slices.",
    ),
)
path = "/api/study-tasks/" + task["id"]
try:
    for _ in range(40):
        sleep(2)
        result = request(path)
        if result["status"] == "completed":
            assert (
                result["result"]["generation"]["tier"] == "offline"
                and result["result"]["quiz"]
            )
            print("Study task passed")
            break
        assert result["status"] != "failed"
    else:
        raise TimeoutError("Study task did not finish")
finally:
    request(path, method="DELETE")
    request("/api/auth/logout", method="POST")
