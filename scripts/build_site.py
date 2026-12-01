#!/usr/bin/env python3
"""Validate and assemble this buildless website into dist/, without dependencies."""
from __future__ import annotations

import gzip
import json
from pathlib import Path
import shutil
import sys
import tempfile

from check_site import check

ROOT = Path(__file__).resolve().parent.parent
DESTINATION = ROOT / "dist"
EXTENSIONS = {".html", ".css", ".js", ".webmanifest"}
SPECIAL_FILES = {"CNAME", ".nojekyll", "robots.txt", "sitemap.xml"}


def main():
    validation = check(ROOT, strict_seo=True)
    if not validation["passed"]:
        print(json.dumps(validation, ensure_ascii=False, indent=2))
        return 1
    if DESTINATION.is_symlink():
        raise RuntimeError("Refusing to replace a symlink at dist/.")
    with tempfile.TemporaryDirectory(prefix="jamal-site-build-") as temp:
        staging = Path(temp) / "dist"
        staging.mkdir()
        for source in ROOT.iterdir():
            if source.is_symlink():
                continue
            if source.is_file() and (source.suffix in EXTENSIONS or source.name in SPECIAL_FILES):
                shutil.copy2(source, staging / source.name)
        shutil.copytree(ROOT / "assets", staging / "assets", symlinks=False)
        (staging / ".nojekyll").touch()
        built_validation = check(staging, strict_seo=True)
        if not built_validation["passed"]:
            print(json.dumps(built_validation, ensure_ascii=False, indent=2))
            return 1
        if DESTINATION.exists():
            shutil.rmtree(DESTINATION)
        shutil.copytree(staging, DESTINATION)
    files = sorted(path for path in DESTINATION.rglob("*") if path.is_file())
    text_files = [p for p in files if p.suffix in {".html", ".css", ".js", ".svg", ".xml", ".txt"}]
    print(json.dumps({
        "passed": True,
        "output": str(DESTINATION),
        "files": len(files),
        "total_bytes": sum(p.stat().st_size for p in files),
        "text_gzip_bytes": sum(len(gzip.compress(p.read_bytes(), mtime=0)) for p in text_files),
        "checks": built_validation["counts"],
        "warnings": validation["warnings"],
    }, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    sys.exit(main())
