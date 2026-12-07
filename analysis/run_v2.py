"""Regenerate the versioned analysis without replacing the baseline."""
import json

import numpy as np
import pandas as pd
from cluster_v2 import cluster
from data_quality import ROOT, audit
from model_v2 import evaluate
from spatial_v2 import spatial
from statistics_v2 import analyze, prepare, regions
from threadpoolctl import threadpool_limits


def json_scalar(value):
    if isinstance(value, np.generic):
        return value.item()
    raise TypeError(type(value))


def build():
    raw = pd.read_csv(ROOT / "data/processed/merged.csv")
    quality = audit(raw)
    frame = prepare(raw)
    statistics, fits = analyze(frame)
    return {
        "schema_version": 2,
        "quality": quality,
        "statistics": statistics,
        "regions": regions(frame, fits),
        "evaluation": evaluate(frame),
        "clusters": cluster(frame),
        "spatial": spatial(frame, fits),
    }


def main():
    with threadpool_limits(limits=1):
        result = build()
    output = ROOT / "analysis/output/v2/report.json"
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text(
        json.dumps(result, ensure_ascii=False, allow_nan=False, default=json_scalar, separators=(",", ":")) + "\n",
        encoding="utf-8",
        newline="\n",
    )


if __name__ == "__main__":
    main()
