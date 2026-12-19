"""Launch a disposable production-image stack, exercise it, then remove only this project."""

from pathlib import Path
import os
import secrets
import subprocess
import sys

env = dict(
    os.environ,
    CHECK_PASSWORD=secrets.token_hex(),
    CHECK_RUNTIME=secrets.token_hex(),
    CHECK_KEY=secrets.token_hex(),
)
compose = [
    "docker",
    "compose",
    "--env-file",
    os.devnull,
    "-p",
    "studycheck" + secrets.token_hex(5),
    "-f",
    "compose.checks.yml",
]


def run(*args: str) -> None:
    subprocess.run([*compose, *args], env=env, check=True)


try:
    run("up", "--wait", "--wait-timeout", "120")
    # Rehearse a populated pre-ledger upgrade separately from the empty DB.
    run("exec", "-T", "db", "createdb", "-U", "postgres", "legacy")
    legacy = [
        *compose,
        "exec",
        "-T",
        "db",
        "psql",
        "-v",
        "ON_ERROR_STOP=1",
        "-U",
        "postgres",
        "legacy",
    ]
    baseline = "\n".join(
        path.read_text(encoding="utf8")
        for path in sorted(Path("database/migrations").glob("*.sql"))[:5]
    )
    subprocess.run(
        legacy,
        input=baseline
        + "\nINSERT INTO courses(id,name,created_at) VALUES ('old','OS',now());",
        text=True,
        check=True,
        env=env,
    )
    upgrade_env = dict(
        env, DATABASE_URL=f"postgresql://postgres:{env['CHECK_PASSWORD']}@db/legacy"
    )
    subprocess.run(
        [*compose, "run", "--rm", "--no-deps", "-e", "DATABASE_URL", "migrate"],
        env=upgrade_env,
        check=True,
    )
    assert (
        subprocess.check_output(
            [
                *legacy,
                "-Atc",
                "SELECT count(*) FROM courses WHERE id='old' AND owner_id IS NULL",
            ],
            env=env,
            text=True,
        ).strip()
        == "1"
    )
    run("run", "--rm", "--no-deps", "migrate")
    subprocess.run(
        [
            sys.executable,
            "scripts/smoke.py",
            "http://127.0.0.1:4179",
            env.get("TAG", "local"),
        ],
        check=True,
    )
    if "--browser" in sys.argv:
        for test in ("verify-landing", "verify-history"):
            subprocess.run(["node", f"frontend/scripts/{test}.mjs"], check=True)
except subprocess.CalledProcessError:
    run("ps", "-a")
    raise
finally:
    run("down", "--volumes")
