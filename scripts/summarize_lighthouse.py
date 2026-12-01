#!/usr/bin/env python3
"""Summarize actual Lighthouse JSON reports; never synthesize missing scores."""
from __future__ import annotations

import json
import os
from pathlib import Path
import sys


def main():
    directory = Path(sys.argv[1] if len(sys.argv) > 1 else "reports/lighthouse")
    expected = {"before-mobile", "before-desktop", "after-mobile", "after-desktop"}
    rows, failures = [], []
    for path in sorted(directory.glob("*.report.json")):
        label = path.name.removesuffix(".report.json")
        if label not in expected:
            continue
        data = json.loads(path.read_text())
        if data.get("runtimeError"):
            failures.append({"run": label, "error": data["runtimeError"]})
            continue
        audits = data.get("audits", {})
        row = {
            "run": label,
            "lighthouse_version": data.get("lighthouseVersion"),
            "fetch_time": data.get("fetchTime"),
            "url": data.get("finalDisplayedUrl", data.get("finalUrl")),
            "user_agent": data.get("userAgent"),
            "scores": {key: round(value["score"] * 100) if isinstance(value.get("score"), (float, int)) else None for key, value in data.get("categories", {}).items()},
            "metrics": {key: audits.get(key, {}).get("numericValue") for key in ("first-contentful-paint", "largest-contentful-paint", "speed-index", "total-blocking-time", "cumulative-layout-shift")},
            "warnings": data.get("runWarnings", []),
            "findings": [],
        }
        for key, audit in audits.items():
            if audit.get("score") != 0:
                continue
            finding = {"id": key, "title": audit.get("title"), "display_value": audit.get("displayValue")}
            nodes = []
            for item in audit.get("details", {}).get("items", []):
                if isinstance(item, dict) and isinstance(item.get("node"), dict):
                    node = item["node"]
                    nodes.append({k: node[k] for k in ("selector", "nodeLabel", "explanation") if k in node})
            if nodes:
                finding["nodes"] = nodes[:12]
            row["findings"].append(finding)
        rows.append(row)
    missing = sorted(expected - {row["run"] for row in rows} - {item["run"] for item in failures})
    report = {
        "method": "One Lighthouse lab run for each version/device on the same GitHub Actions runner, served over local HTTP. No field/CrUX or INP results. Production DNS, TLS and CDN are not measured.",
        "runs": rows,
        "errors": failures,
        "missing": missing,
    }
    directory.mkdir(parents=True, exist_ok=True)
    (directory / "summary.json").write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n")
    print(json.dumps(report, ensure_ascii=False, indent=2))
    markdown = [
        "## Website quality and Lighthouse results",
        "",
        "| Run | Performance | Accessibility | Best practices | SEO | LCP (s) | TBT (ms) | CLS |",
        "| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |",
    ]
    for row in sorted(rows, key=lambda item: (item["run"].endswith("desktop"), item["run"].startswith("after"))):
        scores, metrics = row["scores"], row["metrics"]
        def number(key, factor=1, precision=2):
            value = metrics.get(key)
            return f"{value / factor:.{precision}f}" if isinstance(value, (int, float)) else "unavailable"
        markdown.append("| " + " | ".join([
            row["run"], *[str(scores.get(key, "unavailable")) for key in ("performance", "accessibility", "best-practices", "seo")],
            number("largest-contentful-paint", 1000), number("total-blocking-time", 1, 0), number("cumulative-layout-shift", 1, 3),
        ]) + " |")
    markdown.extend(["", report["method"], "", "A score of 95+ is a target, not an assumed result. Detailed HTML/JSON reports are in the workflow artifact."])
    if missing or failures:
        markdown.extend(["", f"Incomplete measurement: {json.dumps({'missing': missing, 'errors': failures})}"])
    text = "\n".join(markdown) + "\n"
    (directory / "summary.md").write_text(text)
    summary = os.environ.get("GITHUB_STEP_SUMMARY")
    if summary:
        with open(summary, "a", encoding="utf-8") as handle:
            handle.write(text)
    return 1 if missing or failures else 0


if __name__ == "__main__":
    sys.exit(main())
