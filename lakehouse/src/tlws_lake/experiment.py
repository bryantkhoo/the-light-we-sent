"""A radius-only research baseline. Nothing here is an approved game property."""

import json
import math
import tempfile
from collections import defaultdict
from pathlib import Path

from .config import checksum, contents, digest

MODEL_ID = "mass-radius/1"
ALPHA = 0.10
SEED = 2200
COLUMNS = ["planet_id", "host_key", "host_match", "mass_method", "properties"]


def group(host):
    # A later snapshot can add a planet without sending its siblings to a different split.
    bucket = int(digest(("host/1:" + host).encode())[:8], 16) % 100
    return "train" if bucket < 70 else "calibrate" if bucket < 85 else "test"


def examples(rows):
    partitions = defaultdict(list)
    for row in sorted(rows, key=lambda r: r["planet_id"]):
        if not row["host_key"] or row["host_match"] == "ambiguous":
            continue
        properties = dict(row["properties"])
        radius = properties["pl_rade"]
        mass = properties["pl_bmasse"]
        if radius["status"] != "reported" or radius["limit"] or not radius["value"]:
            continue
        if mass["value"] is None:
            partition = "inference"
        elif mass["status"] == "reported" and row["mass_method"] == "Mass" and not mass["limit"]:
            partition = group(row["host_key"])
        else:
            continue
        partitions[partition].append(
            (row["planet_id"], row["host_key"], radius["value"], mass["value"])
        )
    return partitions


def arrays(records):
    import numpy as np

    return np.log10([[r] for _, _, r, _ in records]), np.log10([m for _, _, _, m in records])


def per_host(records, errors):
    # The entire host is the unit of calibration. A multi-planet host gets one vote.
    result = defaultdict(float)
    for (_, host, _, _), residual in zip(records, errors, strict=True):
        result[host] = max(result[host], abs(float(residual)))
    return sorted(result.values())


def evaluate(model, parts):
    import numpy as np

    x, y = arrays(parts["train"])
    model.fit(x, y)
    cal_x, cal_y = arrays(parts["calibrate"])
    scores = per_host(parts["calibrate"], cal_y - model.predict(cal_x))
    rank = math.ceil((len(scores) + 1) * (1 - ALPHA))
    if not 1 <= rank <= len(scores):
        raise ValueError("Too few independent calibration hosts")
    half = scores[rank - 1]
    test_x, test_y = arrays(parts["test"])
    predicted = model.predict(test_x)
    error = test_y - predicted
    by_host = per_host(parts["test"], error)
    metrics = {
        "rmse_dex": float(np.sqrt(np.mean(error**2))),
        "median_error_factor": float(10 ** np.median(np.abs(error))),
        "host_coverage": sum(v <= half for v in by_host) / len(by_host),
        "planet_coverage": float(np.mean(np.abs(error) <= half)),
        "interval_factor": float(10**half),
    }
    residuals = [
        {
            "planet_id": r[0],
            "host_key": r[1],
            "earth_radii": r[2],
            "earth_masses": r[3],
            "estimate_earth_masses": float(10**p),
        }
        for r, p in zip(parts["test"], predicted, strict=True)
    ]
    output = []
    for planet_id, _, radius, _ in parts["inference"]:
        xstar = math.log10(radius)
        if x.min() <= xstar <= x.max():
            est = float(10 ** model.predict([[xstar]])[0])
            output.append(
                {
                    "planet_id": planet_id,
                    "status": "estimated",
                    "mass_earth": est,
                    "lower_earth": est / metrics["interval_factor"],
                    "upper_earth": est * metrics["interval_factor"],
                }
            )
    return metrics, residuals, output


def model_data(snap, version):
    from deltalake import DeltaTable

    table = DeltaTable(str(snap.root / "delta/gold/planet_profiles"), version=version)
    return table.to_pyarrow_table(
        columns=COLUMNS, filters=[("snapshot", "=", snap.id)], engine="datafusion"
    ).to_pylist()


def track(rows, snap, version, client, experiment_id):
    import joblib
    import sklearn
    from sklearn.ensemble import RandomForestRegressor
    from sklearn.linear_model import LinearRegression

    if snap.program != "survey":
        raise ValueError("Use the independent survey snapshot")
    parts = examples(rows)
    split = {k: {"planets": len(p), "hosts": len({r[1] for r in p})} for k, p in parts.items()}
    code = checksum(Path(__file__))
    tags = {"snapshot": snap.id, "recipe": MODEL_ID, "code_sha256": code, "approval": "research only"}
    run = client.create_run(experiment_id, tags=tags, run_name="Radius to mass · " + snap.id[:10])
    run_id = run.info.run_id
    summary = {
        "snapshot": snap.id,
        "version": version,
        "run": run_id,
        "recipe": MODEL_ID,
        "code": code,
        "sklearn": sklearn.__version__,
        "split": split,
        "target_coverage": 1 - ALPHA,
        "models": {},
    }
    try:
        for k, v in {
            "seed": SEED,
            "snapshot": snap.id,
            "delta_version": version,
            "sklearn": sklearn.__version__,
            "split": "host/1 stable 70/15/15",
            "target_coverage": 1 - ALPHA,
            "predictor": "log10(reported Earth radii)",
            "response": "log10(reported Earth masses)",
        }.items():
            client.log_param(run_id, k, v)
        models = {
            "power_law": LinearRegression(),
            "forest": RandomForestRegressor(
                n_estimators=160, min_samples_leaf=8, random_state=SEED, n_jobs=1
            ),
        }
        with tempfile.TemporaryDirectory() as tmp:
            folder = Path(tmp)
            for label, model in models.items():
                metrics, errors, estimates = evaluate(model, parts)
                metrics["inferred"] = len(estimates)
                summary["models"][label] = metrics
                for k, v in metrics.items():
                    client.log_metric(run_id, label + "_" + k, v)
                (folder / (label + ".json")).write_bytes(
                    contents(
                        dict(
                            params=model.get_params(),
                            intervals="split conformal · maximum residual per host",
                            estimates=estimates,
                            held_out=errors,
                            status="research only",
                        )
                    )
                )
                joblib.dump(model, folder / (label + ".joblib"), compress=4)
            summary["decision"] = (
                "No promotion. The game reads reported properties and labelled catalogue estimates only."
            )
            (folder / "report.json").write_bytes(contents(summary))
            client.log_artifacts(run_id, str(folder))
        client.set_terminated(run_id)
    except Exception:
        client.set_terminated(run_id, status="FAILED")
        raise
    return summary


def run_local(snap, version):
    from mlflow.tracking import MlflowClient

    root = snap.root / "mlflow"
    root.mkdir(exist_ok=True)
    uri = "sqlite:///" + str(root / "tracking.db")
    client = MlflowClient(tracking_uri=uri)
    name = "First Light / Mass from radius"
    old = client.get_experiment_by_name(name)
    experiment_id = (
        old.experiment_id
        if old
        else client.create_experiment(name, artifact_location=(root / "artifacts").as_uri())
    )
    # An unchanged approved input and model recipe does not need retraining.
    previous = root / f"{snap.id}.json"
    if previous.exists():
        cached = json.loads(previous.read_bytes())
        if (
            cached["code"] == checksum(Path(__file__))
            and cached["version"] == version
            and client.get_run(cached["run"]).info.status == "FINISHED"
        ):
            return cached
    summary = track(model_data(snap, version), snap, version, client, experiment_id)
    previous.write_bytes(contents(summary))
    return summary
