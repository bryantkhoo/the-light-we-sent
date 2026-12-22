"""Validate both targets with the installed CLI, a loopback identity and synthetic workspace paths."""

import json
import os
import subprocess
import tempfile
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from urllib.parse import parse_qs, urlparse
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[1]
IDENTITIES = {
    role: f"{i:08d}-0000-4000-8000-{i:012d}"
    for i, role in enumerate(["ingest", "transform", "publish"], 1)
}


class Identity(BaseHTTPRequestHandler):
    def log_message(self, fmt, *args):
        pass

    def do_GET(self):
        path = urlparse(self.path).path
        code = 200
        if path == "/.well-known/databricks-config":
            body = {"oidc_endpoint": "http://127.0.0.1:" + str(self.server.server_port) + "/oidc"}
        elif path in ("/api/2.0/preview/scim/v2/Me", "/api/2.0/scim/v2/Me"):
            body = {
                "id": "80000",
                "active": True,
                "displayName": "Fixture",
                "userName": "offline@example.com",
            }
        elif path == "/api/2.0/workspace/get-status":
            name = parse_qs(urlparse(self.path).query)["path"][0]
            body = {"object_type": "DIRECTORY", "path": name, "object_id": 101}
        elif path == "/api/2.0/permissions/directories/101":
            body = {"access_control_list": []}
        else:
            print("Unrecognised workspace request", path, flush=True)
            self.send_error(404)
            return
        response = json.dumps(body).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(response)))
        self.end_headers()
        self.wfile.write(response)


def check_resources(result, target):
    resources = result["resources"]
    assert result["bundle"]["target"] == target
    assert result["workspace"]["root_path"].endswith("/" + target)
    data = resources["pipelines"]["receipts"]
    assert data["serverless"] and not data.get("continuous")
    assert data["catalog"] == "ark_" + target and data["schema"] == "quality"
    assert data["run_as"]["service_principal_name"] == IDENTITIES["ingest"]
    assert data["edition"] == "ADVANCED"
    jobs = resources["jobs"]
    roles = {"intake": "ingest", "build": "transform", "release": "publish"}
    assert set(jobs) == set(roles)
    for name, job in jobs.items():
        assert job["run_as"]["service_principal_name"] == IDENTITIES[roles[name]]
        assert job["max_concurrent_runs"] == 1
        assert not any(key in job for key in ["schedule", "continuous", "trigger", "triggers"])
        assert not job.get("queue", {}).get("enabled")
        assert 0 < int(job["timeout_seconds"]) <= 5700
        (cluster,) = job["job_clusters"]
        config = cluster["new_cluster"]
        assert config["policy_id"] == "POLICY_FIXTURE" and config["num_workers"] == 1
        assert config["spark_version"] == "17.3.x-scala2.13"
        assert config["data_security_mode"] == "USER_ISOLATION"
        assert config["custom_tags"] == {"Project": "the-light-we-sent", "Catalog": "ark_" + target}
        for task in job["tasks"]:
            assert not task.get("max_retries")
            assert 0 < int(task["timeout_seconds"]) <= int(job["timeout_seconds"])
            if "python_wheel_task" in task:
                runner = task["python_wheel_task"]
                assert runner["entry_point"] == "lake_task" and runner["package_name"] == "tlws_lake"
                assert "--target=" + target in runner["parameters"]
    assert jobs["intake"]["permissions"] == [
        {"service_principal_name": IDENTITIES["transform"], "level": "CAN_MANAGE_RUN"},
        {"level": "IS_OWNER", "user_name": "offline@example.com"},
    ]
    assert "permissions" not in jobs["release"]
    assert len(jobs["release"]["tasks"]) == 1
    assert "notebook_task" in jobs["release"]["tasks"][0]
    assert {p["name"]: p.get("default", "") for p in jobs["release"]["parameters"]} == {
        "action": "stage",
        "prefix": "",
        "snapshot": "",
        "generation": "",
    }
    dependencies = {
        task["task_key"]: [dep["task_key"] for dep in task.get("depends_on", [])]
        for name in ["build", "intake"]
        for task in jobs[name]["tasks"]
    }
    assert dependencies == {
        "intake": [],
        "transform": ["intake"],
        "prepare": ["transform"],
        "acquire": [],
        "verify_receipts": ["acquire"],
    }


def check_target(port, home, target):
    inputs = {
        **IDENTITIES,
        "catalog": "ark_" + target,
        "node_type": "Standard_D4ds_v5",
        "policy": "POLICY_FIXTURE",
        "release_account": "fixture" + target + "assets",
        "credential": "ark_" + target + "_blob",
    }
    env = {
        "PATH": os.environ["PATH"],
        "HOME": home,
        "DATABRICKS_CONFIG_FILE": str(Path(home) / "empty"),
        "DATABRICKS_HOST": f"http://127.0.0.1:{port}",
        "DATABRICKS_TOKEN": "offline-validation-only",
        "DATABRICKS_AUTH_TYPE": "pat",
        "DATABRICKS_CLI_DISABLE_TELEMETRY": "true",
        "NO_PROXY": "127.0.0.1",
        **{"BUNDLE_VAR_" + k: v for k, v in inputs.items()},
    }
    result = subprocess.run(
        ["databricks", "bundle", "validate", "--strict", "-o", "json", "-t", target],
        cwd=ROOT,
        env=env,
        stdout=subprocess.PIPE,
        text=True,
        timeout=60,
    )
    result.check_returncode()
    check_resources(json.loads(result.stdout), target)
    print(target, "· strict CLI validation and resource checks passed")


def main():
    if not __debug__:
        raise SystemExit("Run with assertions enabled")
    (wheel,) = (ROOT / "dist").glob("tlws_lake-*.whl")
    with ZipFile(wheel) as archive:
        (entry,) = [p for p in archive.namelist() if p.endswith(".dist-info/entry_points.txt")]
        assert b"lake_task = tlws_lake.jobs:main" in archive.read(entry)
        for source in (ROOT / "src/tlws_lake").glob("*"):
            if source.is_file():
                assert archive.read("tlws_lake/" + source.name) == source.read_bytes()
    notebook = ROOT / "databricks/release.py"
    compile(notebook.read_text(), str(notebook), "exec")
    with (
        tempfile.TemporaryDirectory() as home,
        ThreadingHTTPServer(("127.0.0.1", 0), Identity) as server,
    ):
        worker = Thread(target=server.serve_forever, daemon=True)
        worker.start()
        try:
            for target in ["dev", "demo"]:
                check_target(server.server_port, home, target)
        finally:
            server.shutdown()
            worker.join()


if __name__ == "__main__":
    main()
