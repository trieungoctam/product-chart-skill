#!/usr/bin/env python3
"""Build a single, self-contained HTML dashboard from a JSON spec.

    python3 build_html.py spec.json out.html

spec.json:
{
  "title": "Weekly product review",            # page heading (optional)
  "subtitle": "Week of 8 Dec 2026",            # line under the heading (optional)
  "lang": "en",                                # "en" (default) or "vi": chart labels, numbers and dates
  "theme": "auto",                             # "auto" | "light" | "dark" (optional)
  "charts": [
    {"chart": "kpi-card", "span": 3, "title": "Daily active users", "data": {...}},
    {"chart": "funnel", "span": 12, "title": "Signup to purchase",
     "question": "Where do people drop?", "data_file": "funnel.json"},
    {"chart": "retention-grid", "span": 12}      # no data -> built-in sample
  ]
}

span: 3, 4, 5, 6 (default), 7, 8 or 12 columns of a 12-column grid. Tablet folds to 2 columns, phone to 1.
compare: true/false to force the previous-period overlay and deltas. By default they show only when
your data has "previous" (or "prev") values.
note: string to replace the chart's footnote, or false to hide it. Charts with your own data hide the
built-in sample footnote unless you pass a note.
The spec is checked against references/spec.schema.json first (same as scripts/validate_spec.py);
problems are listed and nothing is written. Add "specVersion": "1.0" and, for editor help,
"$schema": "https://raw.githubusercontent.com/trieungoctam/product-chart-skill/main/spec/v1/product-chart-spec.schema.json".
Only the Python standard library is used. The output has no external requests.
"""
import html, json, pathlib, sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from validate_spec import validate  # noqa: E402

HERE = pathlib.Path(__file__).resolve().parent
ASSETS = HERE.parent / "assets"
SPANS = {3, 4, 5, 6, 7, 8, 12}


def esc_json(obj):
    return json.dumps(obj, ensure_ascii=False).replace("</", "<\\/")


def build(spec, base):
    problems = validate(spec, base)
    if problems:
        sys.exit("spec does not match the product chart spec (references/spec.schema.json):\n  - " + "\n  - ".join(problems))
    runtime = "product-charts.vi.js" if str(spec.get("lang", "en")).lower().startswith("vi") else "product-charts.js"
    js = (ASSETS / runtime).read_text(encoding="utf-8").replace("</script", "<\\/script")
    css = (ASSETS / "product-charts.css").read_text(encoding="utf-8")
    index = json.loads((HERE.parent / "references" / "chart-index.json").read_text(encoding="utf-8"))
    known = {c["name"] for c in index}
    blocks = []
    for i, c in enumerate(spec.get("charts", [])):
        name = c.get("chart")
        if name not in known:
            sys.exit(f"chart #{i + 1}: unknown chart {name!r}. See references/chart-catalog.md")
        span = int(c.get("span", 6))
        if span not in SPANS:
            sys.exit(f"chart #{i + 1}: span must be one of {sorted(SPANS)}")
        data = c.get("data")
        if data is None and c.get("data_file"):
            data = json.loads((base / c["data_file"]).read_text(encoding="utf-8"))
        attrs = [f'class="pchart span-{span}"', f'data-pchart="{html.escape(name)}"']
        for key, attr in (("title", "data-pchart-title"), ("question", "data-pchart-question"), ("height", "data-pchart-height"), ("compare", "data-pchart-compare")):
            if c.get(key) is not None:
                val = str(c[key]).lower() if isinstance(c[key], bool) else str(c[key])
                attrs.append(f'{attr}="{html.escape(val)}"')
        if isinstance(c.get("note"), str):
            attrs.append(f'data-pchart-note="{html.escape(c["note"])}"')
        inner = f'<script type="application/json">{esc_json(data)}</script>' if data is not None else ""
        blocks.append(f'<div {" ".join(attrs)}>{inner}</div>')
    title = spec.get("title", "")
    sub = spec.get("subtitle", "")
    theme = spec.get("theme", "auto")
    theme_attr = f' data-theme="{theme}"' if theme in ("light", "dark") else ""
    head = (f'<header class="pchart-head"><h1>{html.escape(title)}</h1>' + (f'<p>{html.escape(sub)}</p>' if sub else "") + "</header>") if title else ""
    return f"""<!doctype html>
<html lang="{html.escape(spec.get('lang', 'en'))}"{theme_attr}>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{html.escape(title or 'Dashboard')}</title>
<style>{css}
body{{margin:0;background:var(--bg);color:var(--ink);font:16px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}}
.pchart-page{{max-width:1240px;margin:0 auto;padding:28px 20px 48px}}
.pchart-head h1{{font-size:clamp(26px,4vw,38px);line-height:1.1;margin:0 0 6px}}.pchart-head p{{margin:0 0 20px;color:var(--ink2)}}
@media (max-width:599px){{.pchart-page{{padding:18px 12px 32px}}}}
</style>
</head>
<body>
<main class="pchart-page">
{head}
<div class="pchart-grid">
{chr(10).join(blocks)}
</div>
</main>
<script>{js}</script>
</body>
</html>
"""


def main():
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    src = pathlib.Path(sys.argv[1])
    spec = json.loads(src.read_text(encoding="utf-8"))
    out = pathlib.Path(sys.argv[2])
    out.write_text(build(spec, src.parent), encoding="utf-8")
    print(f"wrote {out} ({out.stat().st_size // 1024} KB, {len(spec.get('charts', []))} charts)")


if __name__ == "__main__":
    main()
