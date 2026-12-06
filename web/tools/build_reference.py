"""Regenerate the browser's reference distributions from the repository dataset."""

import argparse
import csv
import json
import math
from collections import defaultdict
from pathlib import Path


WEB = Path(__file__).resolve().parents[1]
SOURCE = WEB.parent / "Dataset" / "summary.csv"
OUTPUT = WEB / "data" / "reference.js"
LIGHTS = {"1": "normal", "0": "low"}
DEVICES = ("eyes", "Quest 3", "Quest Pro", "Vision Pro")
METRICS = {"logMAR": "logMAR", "logCS": "logCS", "TES": "errorScore"}


def quantile(sorted_values, p):
    index = (len(sorted_values) - 1) * p
    left = math.floor(index)
    fraction = index - left
    return sorted_values[left] + fraction * (sorted_values[math.ceil(index)] - sorted_values[left])


def summarize(values):
    values = sorted(values)
    q1, median, q3 = (quantile(values, p) for p in (0.25, 0.5, 0.75))
    spread = 1.5 * (q3 - q1)
    inside = [x for x in values if q1 - spread <= x <= q3 + spread]
    return {
        "n": len(values),
        "q1": q1,
        "median": median,
        "q3": q3,
        "low": inside[0],
        "high": inside[-1],
        "outliers": [x for x in values if x < inside[0] or x > inside[-1]],
        "values": values,
    }


def build():
    values = defaultdict(list)
    seen = set()
    with SOURCE.open(encoding="utf-8-sig", newline="") as f:
        for r in csv.DictReader(f):
            light, device = LIGHTS[r["light"]], r["Condition"]
            identity = (light, device, r["ID"])
            if not r["ID"] or device not in DEVICES or identity in seen:
                raise ValueError(f"Missing ID, unknown device or duplicate observation: {identity!r}")
            seen.add(identity)
            for metric, column in METRICS.items():
                x = float(r[column])
                if not math.isfinite(x):
                    raise ValueError(f"Non-finite score for {identity!r}, {column}")
                values[light, metric, device].append(x)
    groups = {
        light: {
            metric: [
                {"device": device, **summarize(values[light, metric, device])}
                for device in DEVICES
            ]
            for metric in METRICS
        }
        for light in LIGHTS.values()
    }
    payload = {
        "source": "Dataset/summary.csv",
        "observations": len(seen),
        "participants": len({entry[2] for entry in seen}),
        "groups": groups,
    }
    return (
        "// Generated from Dataset/summary.csv by web/tools/build_reference.py.\n"
        "globalThis.VSTReference = " + json.dumps(payload, indent=2, allow_nan=False) + ";\n"
    )


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="Verify the tracked file without writing it")
    args = parser.parse_args()
    generated = build()
    if args.check:
        if not OUTPUT.exists() or OUTPUT.read_text(encoding="utf-8") != generated:
            raise SystemExit("Reference data differs. Run the generator to update web/data/reference.js.")
        print("Reference file matches Dataset/summary.csv.")
    else:
        OUTPUT.parent.mkdir(parents=True, exist_ok=True)
        with OUTPUT.open("w", encoding="utf-8", newline="\n") as f:
            f.write(generated)
        print(f"Wrote {OUTPUT}")
