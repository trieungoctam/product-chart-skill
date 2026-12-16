#!/usr/bin/env python3
"""Make the test data for the metric-insights skill, with known problems planted in it.

    python3 tools/gen_insight_fixtures.py

Writes:
  tests/fixtures/insights/*.json      data with planted anomalies and changes, and expected.json
  examples/metric-insights/spec.json  a dashboard spec built from the same data (English)
  tools/i18n/insights_sample.vi.json  the same spec with Vietnamese names
  demo/index.vi.html                  the `insights` sample (what the analyzer finds in the Vietnamese spec)
  tools/i18n/en.json                  English for every text in that sample

The numbers are random but seeded, so every run writes the same files.
"""
import copy, datetime, json, math, pathlib, random

ROOT = pathlib.Path(__file__).resolve().parent.parent
FIX = ROOT / "tests" / "fixtures" / "insights"
EX = ROOT / "examples" / "metric-insights"

END = datetime.date(2026, 12, 13)  # a Sunday, so the last 7 days are one Monday to Sunday week
DAYS = 56
WEEKDAY = [1.0, 1.02, 1.0, 0.98, 0.95, 0.8, 0.85]  # Monday .. Sunday

# Planted problems in the daily metric tree (index into the 56 days)
SPIKE_DAY = 33   # minutes per lesson x1.35 (a long new course)
ACT_DAY = 40     # activation rate x0.45 (onboarding broke for a day)
RET_FROM = 49    # returning learners x0.75 for the last 7 days

NAMES = {
    "en": {"hrs": "Study hours", "dau": "Active learners", "newu": "New active learners", "signup": "Sign ups",
           "actr": "Activation rate", "ret": "Returning learners", "back": "Back after a break",
           "lpu": "Lessons per learner", "lstart": "Lessons started per learner", "lrate": "Lesson completion rate",
           "mins": "Minutes per lesson",
           "f_hrs": "Active learners × Lessons per learner × Minutes per lesson ÷ 60",
           "f_dau": "New active learners + Returning learners + Back after a break",
           "f_newu": "Sign ups × Activation rate",
           "f_lpu": "Lessons started per learner × Lesson completion rate",
           "kpi": {"rev": "Grow revenue", "csat": "Learner satisfaction", "eng": "Increase engagement", "arpu": "Revenue per user",
                   "habit": "Daily study habit", "ret30": "30-day retention", "subs": "Total paid plans"},
           "steps": ["Sign Up", "Start Lesson", "Complete Lesson", "Start Checkout", "Purchase"],
           "purchases": "Plan purchases", "platform": "Platform",
           "title": "Weekly review with insights", "subtitle": "Week of Dec 7, 2026, sample data with planted problems",
           "c_line": "Study hours per day", "c_line_q": "Daily total, last 8 weeks.",
           "c_tree": "Study hours metric tree", "c_tree_q": "Last 7 days against the 7 days before.",
           "c_kpi": "Company KPI tree", "c_fun": "Sign up to purchase", "c_tab": "Plan purchases by platform"},
    "vi": {"hrs": "Giờ học", "dau": "Người học hoạt động", "newu": "Người học mới hoạt động", "signup": "Lượt đăng ký",
           "actr": "Tỉ lệ kích hoạt", "ret": "Người học quay lại", "back": "Trở lại sau thời gian nghỉ",
           "lpu": "Bài học mỗi người", "lstart": "Bài bắt đầu mỗi người", "lrate": "Tỉ lệ học xong bài",
           "mins": "Số phút mỗi bài",
           "f_hrs": "Người học hoạt động × Bài học mỗi người × Số phút mỗi bài ÷ 60",
           "f_dau": "Người học mới hoạt động + Người học quay lại + Trở lại sau thời gian nghỉ",
           "f_newu": "Lượt đăng ký × Tỉ lệ kích hoạt",
           "f_lpu": "Bài bắt đầu mỗi người × Tỉ lệ học xong bài",
           "kpi": {"rev": "Tăng doanh thu", "csat": "Mức hài lòng của học viên", "eng": "Tăng mức gắn bó", "arpu": "Doanh thu mỗi người",
                   "habit": "Thói quen học hằng ngày", "ret30": "Giữ chân 30 ngày", "subs": "Tổng số gói trả phí"},
           "steps": ["Đăng ký", "Bắt đầu bài học", "Học xong bài", "Bắt đầu thanh toán", "Mua gói"],
           "purchases": "Lượt mua gói", "platform": "Nền tảng",
           "title": "Báo cáo tuần có phần giải thích", "subtitle": "Tuần từ 7/12/2026, dữ liệu mẫu có cài sẵn vấn đề",
           "c_line": "Giờ học mỗi ngày", "c_line_q": "Tổng theo ngày, 8 tuần gần nhất.",
           "c_tree": "Cây chỉ số giờ học", "c_tree_q": "7 ngày gần nhất so với 7 ngày trước đó.",
           "c_kpi": "Cây KPI của công ty", "c_fun": "Từ đăng ký tới mua", "c_tab": "Lượt mua theo nền tảng"},
}


def r2(x):
    return round(x, 4) if abs(x) < 10 else round(x, 2)


def daily_tree(lang):
    n = NAMES[lang]
    rnd = random.Random(7)
    dates = [(END - datetime.timedelta(days=DAYS - 1 - i)).isoformat() for i in range(DAYS)]
    wd = [datetime.date.fromisoformat(d).weekday() for d in dates]
    noise = lambda: math.exp(rnd.gauss(0, 0.01))
    leaf = {k: [] for k in ("signup", "actr", "ret", "back", "lstart", "lrate", "mins")}
    for i in range(DAYS):
        w, tr = WEEKDAY[wd[i]], 1 + 0.001 * i
        leaf["signup"].append(1800 * w * tr * noise())
        leaf["actr"].append(0.55 * noise() * (0.45 if i == ACT_DAY else 1))
        leaf["ret"].append(6000 * w * tr * noise() * (0.75 if i >= RET_FROM else 1))
        leaf["back"].append(600 * w * noise())
        leaf["lstart"].append(2.2 * noise())
        leaf["lrate"].append(0.7 * noise())
        leaf["mins"].append(11 * noise() * (1.35 if i == SPIKE_DAY else 1))
    newu = [a * b for a, b in zip(leaf["signup"], leaf["actr"])]
    dau = [a + b + c for a, b, c in zip(newu, leaf["ret"], leaf["back"])]
    lpu = [a * b for a, b in zip(leaf["lstart"], leaf["lrate"])]
    hrs = [a * b * c / 60 for a, b, c in zip(dau, lpu, leaf["mins"])]

    def node(i, unit, series, op=None, formula=None, kids=None):
        s = [r2(v) for v in series]
        cur, prev = sum(series[-7:]) / 7, sum(series[-14:-7]) / 7
        d = {"id": i, "name": n[i], "unit": unit, "value": r2(cur), "previous": r2(prev), "series": s}
        if op:
            d.update(op=op, formula=formula, children=kids)
        return d

    tree = node("hrs", "h", hrs, "×", n["f_hrs"], [
        node("dau", "n", dau, "+", n["f_dau"], [
            node("newu", "n", newu, "×", n["f_newu"], [node("signup", "n", leaf["signup"]), node("actr", "%", leaf["actr"])]),
            node("ret", "n", leaf["ret"]),
            node("back", "n", leaf["back"]),
        ]),
        node("lpu", "x", lpu, "×", n["f_lpu"], [node("lstart", "x", leaf["lstart"]), node("lrate", "%", leaf["lrate"])]),
        node("mins", "m", leaf["mins"]),
    ])
    tree["dates"] = dates
    return tree, dates


def kpi_tree(lang):
    n = NAMES[lang]["kpi"]
    rnd = random.Random(11)
    tpl = json.loads((ROOT / "skills/product-charts/references/samples/kpi-tree.json").read_text(encoding="utf-8"))
    base = {"rev": 185e6, "csat": 86, "eng": 3.3, "arpu": 126000, "habit": 27.5, "ret30": 31, "subs": 18500}
    out = copy.deepcopy(tpl)
    out["asOf"] = "Dec 13, 2026" if lang == "en" else "13/12/2026"
    planted = [1.0] * 23 + [0.85] * 7  # 30-day retention falls 15% in the last 7 days
    for m in out["metrics"]:
        mid = m["id"]
        m["name"] = n[mid]
        s = []
        for i in range(30):
            v = base[mid] * math.exp(rnd.gauss(0, 0.007))
            if mid == "ret30":
                v *= planted[i]
            if mid == "eng":
                v *= 1 + 0.5 * (planted[i] - 1)  # engagement follows retention at half the size
            s.append(r2(v))
        m["series"] = s
        m["previousSeries"] = [r2(base[mid] * math.exp(rnd.gauss(0, 0.007))) for _ in range(30)]
        cur, prev = sum(s[-7:]) / 7, sum(s[-14:-7]) / 7
        m["value"], m["previous"] = r2(cur), r2(prev)
        m["changes"] = {"WoW": round((cur / prev - 1) * 100, 2), "MoM": m["changes"]["MoM"], "YoY": m["changes"]["YoY"]}
    out["links"] = [l for l in out["links"] if l["from"] in base]
    return out


def funnel(lang):
    names = NAMES[lang]["steps"]
    prev_rate, now_rate = [0.68, 0.61, 0.36, 0.52], [0.69, 0.60, 0.25, 0.53]  # Start Checkout falls ~30%
    now, prev = [20400], [19500]
    for a, b in zip(now_rate, prev_rate):
        now.append(round(now[-1] * a)), prev.append(round(prev[-1] * b))
    times = ["", "4 min", "1.2 hours", "2.3 days", "35 min"]
    return {"steps": [{"name": s, "count": c, "previous": p, "time": t} for s, c, p, t in zip(names, now, prev, times)]}


def breakdown(lang):
    n = NAMES[lang]
    return {"event": n["purchases"], "dim": n["platform"], "rows": [
        {"segment": "iOS", "value": 5300, "previous": 5200},
        {"segment": "Android", "value": 3000, "previous": 4100},  # most of the drop
        {"segment": "Web", "value": 1520, "previous": 1500}]}


def spec(lang):
    n = NAMES[lang]
    tree, dates = daily_tree(lang)
    line = {"dates": dates, "series": [{"name": n["hrs"], "values": tree["series"]}]}
    return {"$schema": "https://raw.githubusercontent.com/trieungoctam/product-chart-skill/main/spec/v1/product-chart-spec.schema.json", "specVersion": "1.0",
            "title": n["title"], "subtitle": n["subtitle"], "lang": lang, "charts": [
        {"chart": "line", "span": 12, "title": n["c_line"], "question": n["c_line_q"], "data": line},
        {"chart": "metric-tree", "span": 12, "title": n["c_tree"], "question": n["c_tree_q"], "data": tree},
        {"chart": "kpi-tree", "span": 12, "title": n["c_kpi"], "data": kpi_tree(lang)},
        {"chart": "funnel", "span": 7, "title": n["c_fun"], "data": funnel(lang)},
        {"chart": "breakdown-table", "span": 5, "title": n["c_tab"], "data": breakdown(lang)},
    ]}


EXPECTED = {
    "metric-tree": {
        "anomalies": [
            {"start_index": SPIKE_DAY, "end_index": SPIKE_DAY, "direction": "up", "driver": "mins", "path": ["hrs", "mins"]},
            {"start_index": ACT_DAY, "end_index": ACT_DAY, "direction": "down", "driver": "actr", "path": ["hrs", "dau", "newu", "actr"]},
            {"start_index": RET_FROM, "end_index": DAYS - 1, "direction": "down", "driver": "ret", "path": ["hrs", "dau", "ret"]},
        ],
        "change": {"direction": "down", "driver": "ret", "path": ["hrs", "dau", "ret"]},
    },
    "kpi-tree": {
        "changes": {"ret30": {"direction": "down"}, "eng": {"direction": "down", "driver": "ret30"}},
        "quiet": ["rev", "csat", "arpu", "habit", "subs"],
    },
    "funnel": {"step_index": 3, "direction": "down"},
    "breakdown-table": {"segment": "Android", "direction": "down"},
}


def write(path, obj):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(obj, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")


def strings(vi, en, out):
    """Pair every text in the Vietnamese findings with the same text in the English findings."""
    if isinstance(vi, dict):
        for k in vi:
            strings(vi[k], en[k], out)
    elif isinstance(vi, list):
        for a, b in zip(vi, en):
            strings(a, b, out)
    elif isinstance(vi, str) and vi != en:
        if out.get(vi, en) != en:
            raise SystemExit(f"two English texts for {vi!r}: {out[vi]!r} and {en!r}")
        out[vi] = en


def sync_gallery(vi_spec, en_spec):
    import sys
    sys.path.insert(0, str(ROOT / "skills" / "metric-insights" / "scripts"))
    import analyze
    vi, en = analyze.analyze(vi_spec, "vi"), analyze.analyze(en_spec, "en")
    for r in (vi, en):
        r.pop("lang", None)
    pairs = {}
    strings(vi, en, pairs)
    path = ROOT / "tools" / "i18n" / "en.json"
    tr = json.loads(path.read_text(encoding="utf-8"))
    for k, v in pairs.items():
        if k in tr and tr[k] != v:
            raise SystemExit(f"en.json already has {k!r} -> {tr[k]!r}, the sample needs {v!r}")
        tr[k] = v
    path.write_text(json.dumps(tr, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    demo = ROOT / "demo" / "index.vi.html"
    html = demo.read_text(encoding="utf-8")
    a, b = "/*insights-sample*/", "/*end-insights-sample*/"
    if a in html:
        i, j = html.index(a) + len(a), html.index(b)
        html = html[:i] + json.dumps(vi, ensure_ascii=False, separators=(",", ":")) + html[j:]
        demo.write_text(html, encoding="utf-8")


def main():
    en = spec("en")
    for c in en["charts"][1:]:
        write(FIX / f"{c['chart']}.json", c["data"])
    exp = dict(EXPECTED)
    exp["metric-tree"] = dict(exp["metric-tree"], dates=en["charts"][1]["data"]["dates"])
    write(FIX / "expected.json", exp)
    write(EX / "spec.json", en)
    vi = spec("vi")
    write(ROOT / "tools" / "i18n" / "insights_sample.vi.json", vi)
    sync_gallery(vi, en)
    print("wrote fixtures, examples/metric-insights/spec.json and the Vietnamese gallery sample")


if __name__ == "__main__":
    main()
