#!/usr/bin/env python3
"""Build skills/product-charts/assets/product-charts.{js,css} from the demo gallery.

The gallery is the source of truth for every renderer. This script cuts the
gallery-only parts (page controls, navigation, responsive page glue), keeps the
renderers, their helpers and the sample-data generators, and adds the public
`ProductCharts` API.

The Vietnamese gallery (demo/index.vi.html) is the source. The English gallery
(demo/index.html) is made from it with tools/i18n/en.json, then both are built:
product-charts.js (English) and product-charts.vi.js (Vietnamese). Run it after you
change demo/index.vi.html or tools/i18n/en.json:

    python3 tools/build_runtime.py
"""
import pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC_VI = ROOT / "demo" / "index.vi.html"
SRC_EN = ROOT / "demo" / "index.html"
sys.path.insert(0, str(ROOT / "tools" / "i18n"))
from translate import to_english, leftovers  # noqa: E402
OUT = ROOT / "skills" / "product-charts" / "assets"

# Friendly chart names -> gallery card ids.
ALIASES = {
    "kpi-card": "k1", "trend-line": "d-line", "funnel-compact": "d-fun", "donut": "d-don", "retention-compact": "d-ret",
    "line": "i-line", "stacked-area": "i-area", "column": "i-col", "stacked-column": "i-scol", "bar": "i-bar",
    "pie": "i-pie", "big-number": "i-met", "breakdown-table": "i-tab", "percent-stacked": "i-pct",
    "cumulative-vs-target": "i-cum", "region-table": "i-geo", "metric-list": "i-list",
    "funnel": "f-steps", "mece-funnel": "f-mece", "mece-funnel-tree": "f-mtree", "conversion-trend": "f-trend",
    "time-to-convert": "f-ttc",
    "retention-grid": "r-grid", "retention-curve": "r-curve", "retention-compare": "r-cmp",
    "sankey": "flow", "user-timeline": "timeline",
    "frequency": "q-freq", "lifecycle": "q-life",
    "kpi-tree": "kpitree", "metric-tree": "metric-tree",
    "heatmap": "d-heat", "histogram": "d-hist", "bubble": "d-scat", "box-plot": "d-box", "signals": "d-sig",
    "goal-progress": "o-goal", "bullet": "o-bullet", "gauge": "o-gauge", "waterfall": "o-wf",
    "before-after": "o-imp", "experiment": "o-exp",
    "anomaly": "a-anom", "forecast": "a-fc", "calendar-heatmap": "a-cal", "small-multiples": "a-small",
    "pareto": "a-pareto", "treemap": "a-tree", "engagement-matrix": "a-eng", "behavior-threshold": "a-comp",
    "ltv-curves": "a-ltv", "attribution": "a-attr", "dumbbell": "a-dumb",
    "insights": "a-ins",
}


GLOBAL_EL = re.compile(r"^(\*|button|input|table|th|td|tr|thead|tbody|details|summary|pre|code|svg|a|h[1-6]|p|ul|li|:focus-visible)([\s:.\[>].*)?$")


def scope(sel):
    """Keep element-level rules inside .pchart so the host page is not restyled."""
    if sel in ("*", "button,input"):
        return ".pchart " + sel
    if GLOBAL_EL.match(sel):
        return ".pchart " + sel
    return sel


def must_replace(text, old, new, count=1):
    found = text.count(old)
    if found != count:
        sys.exit(f"build_runtime: expected {count} match(es) for {old[:60]!r}, found {found}")
    return text.replace(old, new)


def build(html, lang):
    js = re.findall(r"<script>([\s\S]*?)</script>", html)[-1]
    css = re.findall(r"<style>([\s\S]*?)</style>", html)[0]

    head, rest = js.split("// ---------- controls ----------", 1)
    # popover helpers (used by the KPI tree) and touch tooltips live in the page part
    pop = re.search(r"const pop=\$\('#pop'\);[\s\S]*?\n(?=document\.addEventListener\('pointerdown',e=>\{if\(popFor)", rest).group(0)
    pop_close = re.search(r"document\.addEventListener\('pointerdown',e=>\{if\(popFor[^\n]*\n", rest).group(0)
    touch = re.search(r"let touchTip=false;[\s\S]*?addEventListener\('scroll'[^\n]*\n", rest).group(0)

    body = head.lstrip().lstrip("{")
    body = must_replace(body, "const tip=$('#tip');", "const tip=__el('tip','tip');")
    card_def = re.search(r"function card\(grid,o\)\{[\s\S]*?return c\}\n", body).group(0)
    body = body.replace(card_def, "function card(grid,o){SPECS[o.id]=o;return o}\n")
    body = must_replace(body, "document.getElementById('stats').innerHTML", "if(document.getElementById('stats'))document.getElementById('stats').innerHTML")
    body = must_replace(body, "$('#c-addf').onclick({currentTarget:e.currentTarget})", "($('#c-addf')||{onclick(){}}).onclick({currentTarget:e.currentTarget})")
    body = must_replace(body, "$('#scrim').hidden=", "if($('#scrim'))$('#scrim').hidden=")
    pop = must_replace(pop, "const pop=$('#pop');", "const pop=__el('pop','pop');")

    api = (ROOT / "tools" / "api.js").read_text(encoding="utf-8")
    if lang == "en":
        api = to_english(api)
    out_js = (
        "/*! product-charts runtime (" + lang + ") | MIT License | built by tools/build_runtime.py */\n"
        "(function(global){'use strict';\n"
        "if(typeof document==='undefined'){return}\n"
        "function __el(id,cls){let e=document.getElementById(id);if(!e){e=document.createElement('div');e.id=id;e.className=cls;e.style.display='none';(document.body||document.documentElement).appendChild(e)}return e}\n"
        "const SPECS={};\n"
        + body + "\n" + pop + pop_close + touch
        + "const ALIASES=" + repr(ALIASES).replace("'", '"') + ";\n"
        + api + "\n})(typeof window!=='undefined'?window:this);\n"
    )

    # CSS: drop page-chrome rules; keep tokens, card, legend, tooltip, popover and chart rules
    css = re.sub(r"/\*[\s\S]*?\*/", "", css)
    drop = re.compile(r"^(body|html|\.wrap|header\.top[^{]*|\.note|nav\.sections[^{]*|section[^{]*|\.stats[^{]*|\.mbar[^{]*|\.jump[^{]*|#m-[^{]*|\.bar-hd[^{]*)$")
    kept = []
    for m in re.finditer(r"([^{}]+)\{([^{}]*)\}|(@media[^{]+)\{((?:[^{}]*\{[^{}]*\})*)\s*\}", css):
        if m.group(1) is not None:
            sels = [s.strip() for s in m.group(1).split(",")]
            sels = [scope(s) for s in sels if not drop.match(s)]
            if sels:
                kept.append(",".join(sels) + "{" + m.group(2) + "}")
        else:
            kept.append(m.group(3) + "{" + m.group(4) + "}")
    out_css = "/*! product-charts styles | MIT License | built by tools/build_runtime.py */\n" + "\n".join(kept) + "\n" + (ROOT / "tools" / "extra.css").read_text(encoding="utf-8")
    return out_js, out_css


def main():
    vi = SRC_VI.read_text(encoding="utf-8")
    en = to_english(vi)
    left = leftovers(en)
    if left:
        for i, l in left:
            print(f"untranslated line {i}: {l}", file=sys.stderr)
        sys.exit("build_runtime: add the missing text to tools/i18n/en.json")
    SRC_EN.write_text(en, encoding="utf-8")
    OUT.mkdir(parents=True, exist_ok=True)
    js_en, css = build(en, "en")
    js_vi, _ = build(vi, "vi")
    if leftovers(js_en):
        sys.exit("build_runtime: product-charts.js still holds Vietnamese text: " + str(leftovers(js_en)[:3]))
    (OUT / "product-charts.js").write_text(js_en, encoding="utf-8")
    (OUT / "product-charts.vi.js").write_text(js_vi, encoding="utf-8")
    (OUT / "product-charts.css").write_text(css, encoding="utf-8")
    print(f"wrote product-charts.js ({len(js_en)//1024} KB), product-charts.vi.js ({len(js_vi)//1024} KB) and product-charts.css ({len(css)//1024} KB), {len(ALIASES)} chart names")


if __name__ == "__main__":
    main()
