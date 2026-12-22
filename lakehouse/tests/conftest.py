"""Exercise the real Azure SDK over loopback. There is no fallback to a real account."""

import os
import secrets
import shutil
import socket
import subprocess
import time
from base64 import b64encode

import pytest

from tlws_lake.blobs import Blobs


@pytest.fixture
def azurite(tmp_path):
    command = shutil.which("azurite-blob")
    if not command:
        pytest.skip("Install azurite-blob on PATH to test conditional Blob writes")
    sdk = pytest.importorskip("azure.storage.blob")
    key = b64encode(secrets.token_bytes(32)).decode()
    with socket.socket() as sock:
        sock.bind(("127.0.0.1", 0))
        port = sock.getsockname()[1]
    server = subprocess.Popen(
        [
            command,
            "--blobHost",
            "127.0.0.1",
            "--blobPort",
            str(port),
            "--skipApiVersionCheck",
            "--silent",
            "--inMemoryPersistence",
            "--disableTelemetry",
        ],
        env={"PATH": os.environ["PATH"], "AZURITE_ACCOUNTS": f"testtlws:{key}"},
        cwd=tmp_path,
    )
    try:
        for _ in range(150):
            if server.poll() is not None:
                raise RuntimeError("Azurite stopped")
            try:
                with socket.create_connection(("127.0.0.1", port), timeout=0.1):
                    break
            except OSError:
                time.sleep(0.05)
        else:
            raise RuntimeError("Azurite did not start")
        with sdk.ContainerClient(
            account_url=f"http://127.0.0.1:{port}/testtlws",
            container_name="releases",
            credential=key,
            retry_total=0,
        ) as client:
            client.create_container()
            yield Blobs(client)
    finally:
        server.terminate()
        try:
            server.wait(timeout=5)
        except subprocess.TimeoutExpired:
            server.kill()
            server.wait()
