"""Check the recordings' exported scores and ranks against raw responses and the source dataset."""
import csv
import json
import math
import sys
from pathlib import Path

from PIL import Image

root = Path(__file__).resolve().parents[2]
out = Path(sys.argv[1] if len(sys.argv) > 1 else "output/playwright/walkthrough")


def read_csv(path):
    with path.open(encoding="utf-8-sig", newline="") as f:
        return list(csv.DictReader(f))


def close(a, b):
    assert math.isclose(float(a), float(b), rel_tol=1e-10, abs_tol=1e-10), (a, b)


study = read_csv(root / "Dataset/summary.csv")
for device in ["desktop-en", "mobile-zh"]:
    folder = out / "exports" / device
    audit = json.loads((folder / "audit.json").read_text(encoding="utf-8"))
    assert len(audit["runs"]) == 4 and audit["errors"] == []
    for check in audit["runs"]:
        stem = check["file"]
        run = json.loads((folder / f"{stem}.json").read_text(encoding="utf-8"))
        events, setup = run["raw"], run["setup"]
        table = read_csv(folder / f"{stem}.csv")
        assert len(table) == len(events) + (4 if stem == "hue" else 0)
        for entry in table:
            assert entry["run"] == run["id"]
            close(entry["finalScore"], run["value"])
        for row, e in zip(table, events):
            assert row["event"] == e["event"]
            assert int(row["elapsedMs"]) == e["elapsedMs"]
            if stem != "hue":
                assert row["response"] == e["response"] and row["target"] == e["target"]
                assert e["correct"] == (e["response"] == e["target"])
                assert row["correct"] == str(e["correct"]).lower()
                close(row["value"], e["value"])
        if stem == "hue":
            replay = [list(tray) for tray in run["initialOrder"]]
            for move in events:
                tray = replay[move["tray"] - 1]
                i, j = move["fromPosition"] - 1, move["toPosition"] - 1
                assert 0 < i < 21 and 0 < j < 21
                cap = tray.pop(i)
                assert cap == move["capId"]
                tray.insert(j, cap)
            assert replay == run["finalOrder"] == [json.loads(x["finalOrder"]) for x in table[-4:]]
            score = sum(abs(x - t[i-1]) + abs(x - t[i+1]) - 2 for t in replay for i, x in enumerate(t) if 0 < i < 21)
        else:
            passed = [e["level"] for e in events if e["correct"] and (stem != "acuity" or e["streakBefore"] == 7)]
            passed_level = min(passed)
            failed_level = max(e["level"] for e in events if not e["correct"])
            threshold = run["finalLevel"]
            if run["protocol"] == "vst-web-5":
                search = run["search"]
                assert failed_level == search["failedLevel"] and passed_level == search["passedLevel"]
                assert 0 < passed_level - failed_level < search["tolerance"]
                close(threshold, (failed_level + passed_level) / 2)
            else:
                assert threshold == passed_level == 1 + failed_level
            if stem == "acuity":
                cal = run["calibration"]
                gap = threshold / run["screen"]["dpr"] * cal["eHeightMm"] / cal["eHeightCssPx"]
                score = math.log10(60 * math.degrees(2 * math.atan(gap / (20 * setup["distance"]))))
            else:
                gray = 255 - threshold
                assert gray == run["gray"]
                if stem == "cs-meter":
                    pts = [(q["gray"], q["cdM2"]) for q in run["calibration"]["points"]]
                    assert json.loads(table[0]["points"]) == run["calibration"]["points"]
                    a, b = next((a, b) for a, b in zip(pts, pts[1:]) if a[0] <= gray <= b[0])
                    target = a[1] + (b[1] - a[1]) * (gray - a[0]) / (b[0] - a[0])
                    relative = target / pts[-1][1]
                    close(target, run["targetCdM2"])
                else:
                    s = gray / 255
                    relative = s / 12.92 if s <= 0.04045 else ((s + .055) / 1.055) ** 2.4
                score = -math.log10(1 - relative)
        close(score, run["value"])
        group = run["comparison"]
        cohort = [float(s[{"TES":"errorScore"}.get(run["metric"], run["metric"])]) for s in study if s["Condition"] == group["device"] and s["light"] == {"normal":"1", "low":"0"}[group["light"]]]
        assert len(cohort) == 12
        place = 1 + sum(v > score if run["metric"] == "logCS" else v < score for v in cohort)
        assert place == group["rank"]["place"] == int(table[0]["referenceRank"])
        with Image.open(folder / f"{stem}.png") as im:
            assert im.format == "PNG" and im.width >= 320 and im.height >= 350
            colors = dict((rgb, n) for n, rgb in im.convert("RGB").getcolors(im.width * im.height))
            assert colors.get((180,212,192),0) >= 50, "Missing boxplot fill"
            assert colors.get((160,71,37),0) >= 10, "Missing user marker"
        print(f"{device:10s} {stem:11s} {run['metric']:6s} {score:.5f}   #{place}/13   {len(events)} events   PNG, JSON and CSV OK")

