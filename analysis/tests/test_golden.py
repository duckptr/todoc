"""골든 테스트: 원자료로 파이프라인을 다시 실행하면 커밋된 산출물과 같은 결과가 나와야 한다.

저장소를 건드리지 않도록 analysis/ 와 data/raw/ 를 임시 폴더에 복사해서 실행한다.
실행: pytest
"""
import json
import math
import os
import shutil
import subprocess
import sys
from pathlib import Path

import pandas as pd
import pytest

ROOT = Path(__file__).resolve().parents[2]
JSON_FILES = ["regions.json", "clusters.json", "correlation.json", "regression.json", "meta.json"]
TOL = 1e-6


@pytest.fixture(scope="module")
def rerun(tmp_path_factory) -> Path:
    work = tmp_path_factory.mktemp("todoc")
    shutil.copytree(ROOT / "analysis", work / "analysis", ignore=shutil.ignore_patterns("output", "tests", "__pycache__"))
    shutil.copytree(ROOT / "data" / "raw", work / "data" / "raw")
    env = {**os.environ, "PYTHONIOENCODING": "utf-8"}
    for script in ("preprocess.py", "analysis.py"):
        subprocess.run([sys.executable, str(work / "analysis" / script)], check=True, env=env, capture_output=True)
    return work


def assert_same(a, b, path="$"):
    if isinstance(a, dict):
        assert set(a) == set(b), f"{path}: 키 불일치 {set(a) ^ set(b)}"
        for k in a:
            assert_same(a[k], b[k], f"{path}.{k}")
    elif isinstance(a, list):
        assert len(a) == len(b), f"{path}: 길이 {len(a)} != {len(b)}"
        for i, (x, y) in enumerate(zip(a, b)):
            assert_same(x, y, f"{path}[{i}]")
    elif isinstance(a, float) or isinstance(b, float):
        assert math.isclose(a, b, rel_tol=TOL, abs_tol=TOL), f"{path}: {a} != {b}"
    else:
        assert a == b, f"{path}: {a!r} != {b!r}"


def load(p: Path):
    return json.loads(p.read_text(encoding="utf-8"))


@pytest.mark.parametrize("name", JSON_FILES)
def test_json_matches_committed(rerun, name):
    assert_same(load(ROOT / "analysis" / "output" / name), load(rerun / "analysis" / "output" / name))


@pytest.mark.parametrize("name", JSON_FILES)
def test_web_copy_matches_output(name):
    """웹이 읽는 사본(web/src/data)이 분석 산출물과 같아야 한다."""
    assert_same(load(ROOT / "analysis" / "output" / name), load(ROOT / "web" / "src" / "data" / name))


def test_merged_csv_matches_committed(rerun):
    a = pd.read_csv(ROOT / "data" / "processed" / "merged.csv")
    b = pd.read_csv(rerun / "data" / "processed" / "merged.csv")
    pd.testing.assert_frame_equal(a, b, rtol=TOL)


def test_basic_invariants():
    regions = load(ROOT / "analysis" / "output" / "regions.json")
    assert len(regions) == 229
    assert sum(r["is_gangwon"] for r in regions) == 18
    keys = {(r["sido"], r["sigungu"]) for r in regions}
    assert len(keys) == 229, "시도+시군구 키가 유일해야 한다"
    assert sorted(r["rank_burden"] for r in regions) == list(range(1, 230))
