#!/usr/bin/env python3
"""Generate the product chart spec JSON Schema and its field reference.

Reads the chart samples (skills/product-charts/references/samples), the chart index, the catalog text
(tools/catalog_meta.json) and the probe results (tools/schema/required.json, from probe_required.mjs).
Writes:
  spec/v1/product-chart-spec.schema.json         the published schema
  skills/product-charts/references/spec.schema.json   the same file, shipped with the skill
  spec/v1/charts.md                              the data fields of every chart
and puts a compact copy of the data schemas into the runtimes (assets/product-charts*.js) so
ProductCharts.validate() and mount() can check data in the browser.

Usage: python3 tools/schema/gen_schema.py [--check]
--check exits 1 when a written file would change (used in CI).
"""
import json, pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
REF = ROOT / "skills" / "product-charts" / "references"
SPEC_VERSION = "1.0"
SCHEMA_ID = "https://raw.githubusercontent.com/trieungoctam/product-chart-skill/main/spec/v1/product-chart-spec.schema.json"
SPANS = [3, 4, 5, 6, 7, 8, 12]

# Values a renderer branches on. Path: chart, then keys with [] for list items.
ENUMS = {
    ("anomaly", "anomalies[].kind"): ["high", "low"],
    ("kpi-tree", "links[].strength"): ["Strong", "Medium", "Weak", "Linear"],
    ("mece-funnel", "steps[].buckets[].key"): ["next", "wait", "idle", "gone", "done"],
    ("mece-funnel-tree", "steps[].buckets[].key"): ["next", "wait", "idle", "gone", "done"],
    ("waterfall", "steps[].type"): ["total", "delta"],
    ("insights", "findings[].kind"): ["anomaly", "change", "funnel", "segment"],
    ("insights", "findings[].severity"): ["high", "medium", "low"],
}
# Fields a chart needs that the probe cannot see (it removes a field from every item at once).
EXTRA_REQUIRED = {
    ("treemap", "groups[].children[]"): ["value"],
}
DESCRIPTIONS = {
    "title": "Page heading.",
    "subtitle": "Line under the heading.",
    "lang": "Label language: \"en\" (default) or \"vi\". Also sets number and date formats.",
    "theme": "\"auto\" follows the reader's system setting.",
    "charts": "Charts in reading order, placed on a 12-column grid.",
    "specVersion": "Version of this spec the file follows, for example \"1.0\".",
}


def jtype(v):
    if isinstance(v, bool):
        return "boolean"
    if isinstance(v, (int, float)):
        return "number"
    if isinstance(v, str):
        return "string"
    if v is None:
        return "null"
    if isinstance(v, list):
        return "array"
    return "object"


def infer(values, chart, path, required_map):
    """Schema for every value seen at one path (a list of sample values)."""
    types = sorted({jtype(v) for v in values})
    s = {}
    objs = [v for v in values if isinstance(v, dict)]
    arrs = [v for v in values if isinstance(v, list)]
    if objs:
        keys = []
        for o in objs:
            for k in o:
                if k not in keys:
                    keys.append(k)
        props = {}
        for k in keys:
            props[k] = infer([o[k] for o in objs if k in o], chart, f"{path}.{k}" if path else k, required_map)
        s["properties"] = props
        probed = required_map.get(path)
        if probed is not None:
            req = [k for k in keys if k in probed and all(k in o for o in objs)]
            req += [k for k in EXTRA_REQUIRED.get((chart, path), []) if k not in req]
            if req:
                s["required"] = req
    if arrs:
        items = [x for a in arrs for x in a]
        if items:
            s["items"] = infer(items, chart, f"{path}[]", required_map)
    enum = ENUMS.get((chart, path))
    if enum:
        s["enum"] = enum
        return s
    t = [x for x in types]
    s = {"type": t[0] if len(t) == 1 else t, **s}
    return s


def probe_paths(chart_probe):
    """Probe paths ('.', '[]', 'steps', 'steps.buckets') to schema paths ('', '[]', 'steps[]', 'steps[].buckets[]')."""
    out = {}
    for p, keys in chart_probe["required"].items():
        if p == ".":
            out[""] = keys
        elif p == "[]":
            out["[]"] = keys
        else:
            out[".".join(part + "[]" for part in p.split("."))] = keys
    return out


def metric_tree_def(sample):
    node = {
        "type": "object",
        "required": ["id", "name", "unit", "value", "previous"],
        "properties": {
            "id": {"type": "string", "description": "Unique id of the metric."},
            "name": {"type": "string"},
            "unit": {"type": "string", "description": "How the number is shown: \"n\" count, \"%\" share (0.42 = 42%), \"h\" hours, \"m\" minutes, \"x\" ratio. Any other text is written after the number, for example \"USD\"."},
            "op": {"enum": ["+", "×"], "description": "How the children make this metric: \"+\" adds them, \"×\" multiplies them."},
            "formula": {"type": "string", "description": "The right-hand side of the formula, shown under the name."},
            "value": {"type": "number"},
            "previous": {"type": "number"},
            "children": {"type": "array", "items": {"$ref": "#/$defs/metric-tree-node"}},
        },
        "if": {"required": ["children"]},
        "then": {"required": ["op"]},
    }
    return node


def build():
    index = json.loads((REF / "chart-index.json").read_text(encoding="utf-8"))
    probe = json.loads((ROOT / "tools" / "schema" / "required.json").read_text(encoding="utf-8"))
    meta = json.loads((ROOT / "tools" / "catalog_meta.json").read_text(encoding="utf-8"))
    use = {name: text for g in meta.values() for name, text in g["charts"].items()}
    defs = {}
    names = [c["name"] for c in index]
    for c in index:
        name = c["name"]
        sample = json.loads((REF / "samples" / f"{name}.json").read_text(encoding="utf-8"))
        title = f"Data for {name} ({c['shape']})"
        if name == "metric-tree":
            d = {"$ref": "#/$defs/metric-tree-node"}
            defs["metric-tree-node"] = metric_tree_def(sample)
        else:
            req = probe_paths(probe[name]) if name in probe else {}
            d = infer([sample], name, "", req)
        if name == "experiment":
            d["properties"]["variants"]["contains"] = {"required": ["control"], "properties": {"control": {"const": True}}}
            d["properties"]["variants"]["items"]["if"] = {"not": {"required": ["control"], "properties": {"control": {"const": True}}}}
            d["properties"]["variants"]["items"]["then"] = {"required": ["lift", "lo", "hi"]}
        defs[f"data-{name}"] = {"title": title, "description": use.get(name, ""), **d}
    chart = {
        "type": "object",
        "required": ["chart"],
        "properties": {
            "chart": {"enum": names, "description": "Chart name. See references/chart-catalog.md."},
            "span": {"enum": SPANS, "default": 6, "description": "Columns of the 12-column grid. Tablets fold to 2 columns, phones to 1."},
            "title": {"type": "string", "description": "Card title."},
            "question": {"type": "string", "description": "One line under the title: the question the chart answers."},
            "data": {"description": "The chart's data, in the shape of data-<chart>. Leave out to draw the built-in sample."},
            "data_file": {"type": "string", "description": "Path to a JSON file with the data, relative to the spec file. Use instead of data."},
            "height": {"type": "number", "minimum": 80, "description": "Plot height in px for charts that have one."},
            "compare": {"type": "boolean", "description": "Force the previous-period overlay and deltas on or off. Default: on when the data has previous or prev values."},
            "note": {"anyOf": [{"type": "string"}, {"const": False}], "description": "Footnote under the chart, or false to hide it."},
        },
        "patternProperties": {"^x-": {}},
        "additionalProperties": False,
        "not": {"required": ["data", "data_file"]},
        "allOf": [
            {"if": {"properties": {"chart": {"const": n}}, "required": ["chart"]},
             "then": {"properties": {"data": {"$ref": f"#/$defs/data-{n}"}}}}
            for n in names
        ],
    }
    schema = {
        "$schema": "https://json-schema.org/draft/2020-12/schema",
        "$id": SCHEMA_ID,
        "title": f"Product chart spec {SPEC_VERSION}",
        "description": "A dashboard as JSON: page settings and a list of charts, each with its data. "
                       "Read by product-chart-skill (single HTML file and React) and any tool that follows this schema.",
        "type": "object",
        "required": ["charts"],
        "properties": {
            "$schema": {"type": "string"},
            "specVersion": {"type": "string", "pattern": "^1\\.[0-9]+$", "description": DESCRIPTIONS["specVersion"]},
            "title": {"type": "string", "description": DESCRIPTIONS["title"]},
            "subtitle": {"type": "string", "description": DESCRIPTIONS["subtitle"]},
            "lang": {"type": "string", "pattern": "^(en|vi)([-_][A-Za-z]+)?$", "default": "en", "description": DESCRIPTIONS["lang"]},
            "theme": {"enum": ["auto", "light", "dark"], "default": "auto", "description": DESCRIPTIONS["theme"]},
            "charts": {"type": "array", "minItems": 1, "items": {"$ref": "#/$defs/chart"}, "description": DESCRIPTIONS["charts"]},
        },
        "patternProperties": {"^x-": {}},
        "additionalProperties": False,
        "$defs": {"chart": chart, **defs},
    }
    return schema, index, use


def type_label(s):
    if "enum" in s:
        return "one of " + ", ".join(f"`{v}`" for v in s["enum"])
    if "$ref" in s:
        return "metric node (same fields, nested)"
    t = s.get("type", "any")
    if isinstance(t, list):
        return " or ".join(t)
    if t == "array":
        it = s.get("items", {})
        if it.get("type") == "object":
            return "list of objects"
        if "items" in s:
            return f"list of {type_label(it)}"
        return "list"
    return t


def field_rows(s, path="", rows=None):
    rows = [] if rows is None else rows
    if s.get("type") == "object" or "properties" in s:
        req = set(s.get("required", []))
        for k, sub in s.get("properties", {}).items():
            p = f"{path}.{k}" if path else k
            rows.append((p, type_label(sub), "yes" if k in req else ""))
            field_rows(sub, p, rows)
    if s.get("type") == "array" and isinstance(s.get("items"), dict) and (s["items"].get("type") == "object" or "properties" in s["items"]):
        field_rows(s["items"], f"{path}[]", rows)
    return rows


def charts_md(schema, index, use):
    out = ["# Chart data fields (spec 1.0)", "",
           "Generated by `tools/schema/gen_schema.py` from the schema. Every chart's `data` is one JSON value;",
           "the full example for each is `skills/product-charts/references/samples/<chart>.json`.",
           "Fields marked required are the ones the chart cannot draw without. Other fields are optional;",
           "extra fields are allowed and ignored.", ""]
    for c in index:
        name = c["name"]
        d = schema["$defs"][f"data-{name}"]
        out += [f"## `{name}`", "", f"{use.get(name, '')} Data shape: {c['shape']}. "
                f"Example: [samples/{name}.json](../../skills/product-charts/references/samples/{name}.json).", ""]
        if name == "metric-tree":
            d = schema["$defs"]["metric-tree-node"]
        top = d.get("type")
        if top == "array":
            out.append("A list of objects:")
            out.append("")
            d = d["items"]
        rows = field_rows(d)
        if name == "experiment":
            rows.append(("variants[] (not control)", "needs lift, lo and hi", "yes"))
        if name == "metric-tree":
            rows.append(("op", "needed when the node has children", ""))
        out += ["| Field | Type | Required |", "| --- | --- | --- |"]
        out += [f"| `{p}` | {t} | {r} |" for p, t, r in rows]
        out.append("")
    return "\n".join(out)


def compact_for_runtime(schema):
    """Only what the browser needs: the chart names and the data definitions, without descriptions."""
    def strip(v):
        if isinstance(v, dict):
            return {k: strip(x) for k, x in v.items() if k not in ("description", "title", "default")}
        if isinstance(v, list):
            return [strip(x) for x in v]
        return v
    keep = {k: v for k, v in schema["$defs"].items() if k.startswith("data-") or k == "metric-tree-node"}
    return json.dumps(strip(keep), ensure_ascii=False, separators=(",", ":"))


def main():
    check = "--check" in sys.argv
    schema, index, use = build()
    text = json.dumps(schema, ensure_ascii=False, indent=1) + "\n"
    md = charts_md(schema, index, use) + "\n"
    targets = {
        ROOT / "spec" / "v1" / "product-chart-spec.schema.json": text,
        REF / "spec.schema.json": text,
        ROOT / "spec" / "v1" / "charts.md": md,
    }
    compact = compact_for_runtime(schema)
    pat = re.compile(r"/\*schema\*/.*?/\*end-schema\*/", re.S)
    for js in ("product-charts.js", "product-charts.vi.js"):
        p = ROOT / "skills" / "product-charts" / "assets" / js
        src = p.read_text(encoding="utf-8")
        if not pat.search(src):
            sys.exit(f"{js}: schema marker not found; run tools/build_runtime.py first")
        targets[p] = pat.sub(lambda m: "/*schema*/" + compact.replace("</", "<\\/") + "/*end-schema*/", src, count=1)
    changed = []
    for p, content in targets.items():
        old = p.read_text(encoding="utf-8") if p.exists() else None
        if old != content:
            changed.append(p.relative_to(ROOT))
            if not check:
                p.parent.mkdir(parents=True, exist_ok=True)
                p.write_text(content, encoding="utf-8")
    if check:
        if changed:
            print("out of date (run tools/schema/gen_schema.py):", *changed, sep="\n  ")
            sys.exit(1)
        print("schema files are up to date")
    else:
        print(f"schema: {len(index)} charts, {len(changed)} file(s) updated")


if __name__ == "__main__":
    main()
