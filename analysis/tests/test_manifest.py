"""원자료 불변성 검사: data/raw 파일이 MANIFEST.json 의 sha256 과 일치해야 한다."""
import hashlib
import json
from pathlib import Path

RAW = Path(__file__).resolve().parents[2] / "data" / "raw"


def test_raw_files_unchanged():
    manifest = json.loads((RAW / "MANIFEST.json").read_text(encoding="utf-8"))
    listed = {f["file"] for f in manifest["files"]}
    actual = {p.name for p in RAW.iterdir() if p.name != "MANIFEST.json"}
    assert listed == actual, f"목록과 실제 파일이 다름: {listed ^ actual}"
    for f in manifest["files"]:
        digest = hashlib.sha256((RAW / f["file"]).read_bytes()).hexdigest()
        assert digest == f["sha256"], f"{f['file']} 내용이 바뀜"
