"""Promote or roll back a verified pair of immutable images."""

import json
import os
import re
import subprocess
import sys
from time import sleep
from urllib.request import Request, urlopen


def wait_for(read, success, failures, attempts=90):
    for _ in range(attempts):
        status = read()
        if status == success:
            return
        if status in failures:
            raise RuntimeError(f"Rollout failed ({status})")
        sleep(10)
    raise TimeoutError("Rollout did not become ready")


def render(path: str, image: str | None = None) -> dict:
    url = (
        "https://api.render.com/v1/services/"
        + os.environ["RENDER_SERVICE_ID"]
        + "/deploys"
        + path
    )
    headers = {
        "Authorization": "Bearer " + os.environ["RENDER_API_KEY"],
        "Content-Type": "application/json",
    }
    with urlopen(
        Request(
            url, json.dumps({"imageUrl": image}).encode() if image else None, headers
        ),
        timeout=30,
    ) as response:
        return json.load(response)


def azure(app: str, image: str) -> None:
    args = ["--name", app, "--resource-group", os.environ["AZURE_GROUP"]]

    def query(command: str, *extra: str) -> dict:
        return json.loads(
            subprocess.check_output(
                [
                    "az",
                    "containerapp",
                    command,
                    *args,
                    *extra,
                    "--output",
                    "json",
                    "--only-show-errors",
                ],
                timeout=600,
            )
        )["properties"]

    revision = query("update", "--image", image)["latestRevisionName"]

    def status():
        state = query("show")
        if (
            state["latestRevisionName"] != revision
            or state["template"]["containers"][0]["image"] != image
        ):
            return "superseded"
        if (
            state["provisioningState"] == "Succeeded"
            and state["latestReadyRevisionName"] == revision
        ):
            return "ready"
        return state["provisioningState"]

    wait_for(status, "ready", {"Failed", "Canceled", "superseded"})


def deploy(web: str, agent: str, revision: str, *, rollback: bool = False) -> None:
    for ref in (web, agent):
        if not re.fullmatch(r"[a-z0-9./_-]+@sha256:[a-f0-9]{64}", ref):
            raise ValueError("Immutable registry digest required")
    if not re.fullmatch("[a-f0-9]{40}", revision):
        raise ValueError("Expected a commit SHA")
    for name in ("AZURE_WORKER", "AZURE_API"):
        azure(os.environ[name], agent)
    if not rollback:
        subprocess.run(
            [
                "docker",
                "run",
                "--rm",
                "-e",
                "DATABASE_URL",
                web,
                "python",
                "-m",
                "backend.app.db.migrate",
            ],
            check=True,
            timeout=300,
        )
    identifier = render("", web)["id"]
    wait_for(
        lambda: render("/" + identifier)["status"],
        "live",
        {
            "build_failed",
            "update_failed",
            "pre_deploy_failed",
            "canceled",
            "deactivated",
        },
    )
    subprocess.run(
        [sys.executable, "scripts/smoke.py", os.environ["WEB_ORIGIN"], revision],
        check=True,
        timeout=240,
    )


if __name__ == "__main__":
    deploy(
        os.environ["WEB_IMAGE"],
        os.environ["AGENT_IMAGE"],
        os.environ["RELEASE_SHA"],
        rollback=sys.argv[1:] == ["--rollback"],
    )
