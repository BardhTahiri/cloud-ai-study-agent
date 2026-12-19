from unittest.mock import Mock
import pytest
from scripts import deploy


def test_wait(monkeypatch):
    monkeypatch.setattr(deploy, "sleep", lambda _: None)
    deploy.wait_for(Mock(side_effect=["building", "live"]), "live", {"failed"})
    with pytest.raises(TimeoutError):
        deploy.wait_for(lambda: "building", "live", {"failed"}, 2)
    with pytest.raises(RuntimeError):
        deploy.wait_for(lambda: "failed", "live", {"failed"})


@pytest.mark.parametrize("rollback", [True, False])
def test_release(monkeypatch, rollback):
    for key in ["AZURE_WORKER", "AZURE_API", "WEB_ORIGIN"]:
        monkeypatch.setenv(key, key)
    azure = Mock()
    run = Mock()
    monkeypatch.setattr(deploy, "azure", azure)
    monkeypatch.setattr(deploy.subprocess, "run", run)
    monkeypatch.setattr(
        deploy, "render", Mock(side_effect=[{"id": "deploy"}, {"status": "live"}])
    )
    digest = "repo/image@sha256:" + "a" * 64
    deploy.deploy(digest, digest, "b" * 40, rollback=rollback)
    assert azure.call_count == 2
    assert run.call_count == (1 if rollback else 2)
    assert "scripts/smoke.py" in run.call_args.args[0]
    with pytest.raises(ValueError):
        deploy.deploy("repo/image:latest", digest, "b" * 40)
