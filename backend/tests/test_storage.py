from unittest.mock import Mock
from uuid import uuid4

import pytest
from fastapi import HTTPException
from backend.app.services import material_storage as storage


def test_private_blob_lifecycle(monkeypatch):
    connection = Mock()
    monkeypatch.setattr(storage, "HTTPSConnection", lambda *args, **kwargs: connection)
    monkeypatch.setattr(
        storage.settings,
        "material_container_sas",
        "https://test.blob.core.windows.net/private?sig=synthetic",
    )
    key = str(uuid4())
    reply = connection.getresponse.return_value
    reply.read.return_value = b""
    reply.status = 201
    storage.store(key, b"pdf")
    assert connection.request.call_args.args[3]["x-ms-blob-type"] == "BlockBlob"
    reply.status = 200
    reply.read.return_value = b"pdf"
    assert storage.read(key) == b"pdf"
    reply.status = 202
    storage.delete(key)
    assert [call.args[0] for call in connection.request.call_args_list] == [
        "PUT",
        "GET",
        "DELETE",
    ]
    reply.status = 403
    with pytest.raises(HTTPException) as error:
        storage.read(key)
    assert error.value.status_code == 503 and "synthetic" not in str(error.value)
