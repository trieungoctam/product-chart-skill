#!/usr/bin/env python3
"""Writes skills/product-charts/references/chart-catalog.md from tools/catalog_meta.json and chart-index.json."""
import json, pathlib, sys
ROOT = pathlib.Path(__file__).resolve().parent.parent
meta = json.loads((ROOT / "tools/catalog_meta.json").read_text())
index = {c["name"]: c for c in json.loads((ROOT / "skills/product-charts/references/chart-index.json").read_text())}
names = [n for g in meta.values() for n in g["charts"]]
missing = set(index) - set(names); extra = set(names) - set(index)
if missing or extra:
    sys.exit(f"catalog_meta.json out of sync: missing {sorted(missing)}, unknown {sorted(extra)}")
lines = ["# Chart catalog", "",
         f"{len(names)} charts. Every chart takes one JSON object; the exact shape is the sample file next to it",
         "(`references/samples/<name>.json`). Copy the sample, keep the keys, replace the values.",
         "`references/spec.schema.json` (Product chart spec 1.0) says which fields each chart requires;",
         "`scripts/validate_spec.py` and `build_html.py` check a spec against it.", ""]
for group, g in meta.items():
    lines += [f"## {group}", "", f"Skill: `{g['skill']}`", "", "| Chart | Use it to show | Data shape |", "|---|---|---|"]
    for n, use in g["charts"].items():
        lines.append(f"| `{n}` | {use} | [{index[n]['shape']}](samples/{n}.json) |")
    lines.append("")
(ROOT / "skills/product-charts/references/chart-catalog.md").write_text("\n".join(lines))
print("chart-catalog.md:", len(names), "charts in", len(meta), "groups")
