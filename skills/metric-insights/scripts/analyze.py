#!/usr/bin/env python3
"""Find what changed in chart data, and explain why through the metric tree.

    python3 analyze.py spec.json [--lang en|vi] [--out findings.json] [--spec-out spec.insights.json] [--md]
    python3 analyze.py data.json --chart metric-tree ...

The input is a dashboard spec (the same file build_html.py takes) or the data of one chart.
The analyzer reads each chart it knows and returns findings:

- anomaly: days that sit far outside the normal range. The normal value for a day is the median of the
  same weekday in the 4 weeks before; the spread is the median absolute deviation of the last 28 days.
  Back-to-back unusual days in the same direction become one finding.
- change: a metric that moved by --min-change or more against the previous period.
- driver path: for a metric tree (metric-tree data with "op" "+" or "×"), every finding on the top metric
  is split into its child metrics and followed down to the child that explains most of it. With "×"
  the split uses log ratios, with "+" the absolute differences, so the shares add up to 100%.
  For a kpi-tree the links are not formulas, so the analyzer names the linked metric that moved most
  in the same direction and calls it a likely driver.
- funnel: the step whose conversion moved most against the previous period.
- segment: the row of a breakdown table that explains most of the total change.

The output is the data of the `insights` chart, so it renders in HTML (build_html.py) and React
(<ProductChart chart="insights" data={...}/>). Only the Python standard library is used.
"""
import argparse, datetime, json, math, pathlib, statistics, sys

# ---------------------------------------------------------------- text
TEXT = {
    "en": {
        "up": "up", "down": "down", "rose": "rose", "fell": "fell",
        "anom_title_day": "{metric} {dir} {pct} on {when}",
        "anom_title_run": "{metric} {dir} {pct} from {start} to {end}",
        "anom_title_rel": "{metric} {dir} {pct} {when}",
        "anom_detail": "Expected about {expected}, actual {value}. The normal range comes from the same weekday in the 4 weeks before.",
        "anom_detail_band": "Expected about {expected}, actual {value}, outside the normal range of {lo} to {hi}.",
        "change_title": "{metric} {dir} {pct} against the previous period",
        "change_detail": "{value} now, {previous} before.",
        "driver": "Most of it comes from {name} ({pct}), which explains {share} of the move.",
        "driver_also": "{name} adds {share}.",
        "offset": "{name} moved the other way ({pct}) and held it back.",
        "likely": "The most likely driver in the KPI tree is {name} ({pct}, {strength} link). Links are not formulas, so check it.",
        "funnel_title": "Conversion from {a} to {b} {dir} {pct}",
        "funnel_detail": "{now} of people moved on, against {before} in the previous period. Overall conversion {odir} {opct}.",
        "funnel_drop_title": "The biggest drop is from {a} to {b}",
        "funnel_drop_detail": "{lost} of people who reach {a} do not reach {b}.",
        "seg_title": "{metric} {dir} {pct}, mostly from {seg}",
        "seg_detail": "{seg} is {segdir} {segpct} and explains {share} of the change.",
        "last_days": "in the last {n} days", "days_ago": "{a} to {b} days ago", "day_ago": "{a} days ago", "today": "on the last day",
        "strength": {"Strong": "strong", "Medium": "medium", "Weak": "weak", "Linear": "linear"},
        "card_title": "What changed and why", "card_q": "Unusual days and big moves, followed down the metric tree to the metric that caused them.",
        "none": "Nothing moved far enough to report.",
    },
    "vi": {
        "up": "tăng", "down": "giảm", "rose": "tăng", "fell": "giảm",
        "anom_title_day": "{metric} {dir} {pct} ngày {when}",
        "anom_title_run": "{metric} {dir} {pct} từ {start} đến {end}",
        "anom_title_rel": "{metric} {dir} {pct} {when}",
        "anom_detail": "Dự kiến khoảng {expected}, thực tế {value}. Mức bình thường lấy từ cùng thứ trong 4 tuần trước.",
        "anom_detail_band": "Dự kiến khoảng {expected}, thực tế {value}, ngoài khoảng bình thường {lo} đến {hi}.",
        "change_title": "{metric} {dir} {pct} so với kỳ trước",
        "change_detail": "Kỳ này {value}, kỳ trước {previous}.",
        "driver": "Phần lớn đến từ {name} ({pct}), chiếm {share} mức thay đổi.",
        "driver_also": "{name} góp thêm {share}.",
        "offset": "{name} đi ngược chiều ({pct}) nên kéo lại một phần.",
        "likely": "Trên cây KPI, động lực có khả năng nhất là {name} ({pct}, liên kết {strength}). Liên kết không phải công thức, nên cần kiểm tra lại.",
        "funnel_title": "Tỉ lệ chuyển từ {a} sang {b} {dir} {pct}",
        "funnel_detail": "{now} số người đi tiếp, kỳ trước là {before}. Tỉ lệ chuyển đổi toàn funnel {odir} {opct}.",
        "funnel_drop_title": "Rơi nhiều nhất ở bước {a} sang {b}",
        "funnel_drop_detail": "{lost} số người tới {a} không tới được {b}.",
        "seg_title": "{metric} {dir} {pct}, chủ yếu do {seg}",
        "seg_detail": "{seg} {segdir} {segpct} và chiếm {share} mức thay đổi.",
        "last_days": "trong {n} ngày gần nhất", "days_ago": "từ {b} đến {a} ngày trước", "day_ago": "{a} ngày trước", "today": "ở ngày gần nhất",
        "strength": {"Strong": "mạnh", "Medium": "vừa", "Weak": "yếu", "Linear": "tuyến tính"},
        "card_title": "Điều gì thay đổi và vì sao", "card_q": "Những ngày bất thường và thay đổi lớn, lần theo cây chỉ số tới chỉ số con gây ra chúng.",
        "none": "Không có thay đổi nào đủ lớn để báo.",
    },
}
MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
STRENGTH = {"Strong": 1.0, "Medium": 0.6, "Weak": 0.3, "Linear": 0.6}
SEV_RANK = {"high": 0, "medium": 1, "low": 2}


class Ctx:
    def __init__(self, lang, z, min_change):
        self.lang, self.z, self.min_change = lang, z, min_change
        self.t = TEXT[lang]

    # numbers -------------------------------------------------------
    def num(self, v, unit=""):
        if v is None:
            return "?"
        if unit == "%" and abs(v) <= 1.5:
            return self.pct(v, signed=False)
        a = abs(v)
        if a >= 100:
            s = f"{v:,.0f}"
        elif a >= 10:
            s = f"{v:,.1f}".rstrip("0").rstrip(".")
        else:
            s = f"{v:,.2f}".rstrip("0").rstrip(".")
        if self.lang == "vi":
            s = s.replace(",", "\x00").replace(".", ",").replace("\x00", ".")
        return s

    def pct(self, f, signed=True):
        p = f * 100
        s = f"{abs(p):.0f}" if abs(p) >= 10 else f"{abs(p):.1f}".rstrip("0").rstrip(".")
        if self.lang == "vi":
            s = s.replace(".", ",")
        sign = ("+" if p > 0 else "−" if p < 0 else "") if signed else ("−" if p < 0 else "")
        return f"{sign}{s}%"

    def date(self, d):
        if isinstance(d, str):
            try:
                d = datetime.date.fromisoformat(d[:10])
            except ValueError:
                return d
        if isinstance(d, datetime.date):
            return f"{d.day}/{d.month}" if self.lang == "vi" else f"{MONTHS[d.month - 1]} {d.day}"
        return str(d)

    def dir(self, f):
        return self.t["up"] if f >= 0 else self.t["down"]


# ---------------------------------------------------------------- series maths
def mad(xs):
    m = statistics.median(xs)
    return statistics.median([abs(x - m) for x in xs])


def expected_series(values, period=7, weeks=4):
    """Median of the same weekday in the weeks before. None where fewer than 2 are known."""
    out = []
    for i in range(len(values)):
        prior = [values[i - period * k] for k in range(1, weeks + 1) if i - period * k >= 0 and values[i - period * k] is not None]
        out.append(statistics.median(prior) if len(prior) >= 2 else None)
    return out


def scan(values, z_cut, min_pct, period=7):
    """Return (expected, list of unusual points) for one daily series."""
    exp = expected_series(values, period)
    res = [None if e in (None, 0) or v is None or e <= 0 else v / e - 1 for v, e in zip(values, exp)]
    hits = []
    for i, r in enumerate(res):
        if r is None:
            continue
        win = [x for x in res[max(0, i - 28):i] if x is not None]
        if len(win) < 7:
            continue
        center = statistics.median(win)
        sigma = max(1.4826 * mad(win), 0.005)
        z = (r - center) / sigma
        if abs(z) >= z_cut and abs(r) >= min_pct:
            hits.append({"i": i, "z": z, "pct": r, "value": values[i], "expected": exp[i]})
    return exp, hits


def runs(hits):
    """Group back-to-back unusual days that point the same way."""
    out = []
    for h in sorted(hits, key=lambda h: h["i"]):
        if out and h["i"] == out[-1][-1]["i"] + 1 and (h["pct"] > 0) == (out[-1][-1]["pct"] > 0):
            out[-1].append(h)
        else:
            out.append([h])
    return out


def mean(xs):
    xs = [x for x in xs if x is not None]
    return sum(xs) / len(xs) if xs else None


def severity_anom(pct, z):
    return "high" if abs(pct) >= 0.15 or abs(z) >= 8 else "medium"


def severity_change(pct):
    return "high" if abs(pct) >= 0.15 else "medium" if abs(pct) >= 0.08 else "low"


def when_text(ctx, dates, a, b, n):
    if dates:
        return ctx.date(dates[a]), ctx.date(dates[b])
    if b == n - 1:
        return (ctx.t["today"], None) if a == b else (ctx.t["last_days"].format(n=b - a + 1), None)
    if a == b:
        return ctx.t["day_ago"].format(a=n - 1 - a), None
    return ctx.t["days_ago"].format(a=n - 1 - b, b=n - 1 - a), None


def anomaly_finding(ctx, metric, unit, run, dates, n, source, metric_id=None):
    a, b = run[0]["i"], run[-1]["i"]
    val = mean([h["value"] for h in run])
    exp = mean([h["expected"] for h in run])
    pct = val / exp - 1 if exp else 0
    z = max((h["z"] for h in run), key=abs)
    s, e = when_text(ctx, dates, a, b, n)
    if e is None:
        title = ctx.t["anom_title_rel"].format(metric=metric, dir=ctx.dir(pct), pct=ctx.pct(abs(pct), signed=False), when=s)
    elif a == b:
        title = ctx.t["anom_title_day"].format(metric=metric, dir=ctx.dir(pct), pct=ctx.pct(abs(pct), signed=False), when=s)
    else:
        title = ctx.t["anom_title_run"].format(metric=metric, dir=ctx.dir(pct), pct=ctx.pct(abs(pct), signed=False), start=s, end=e)
    f = {"kind": "anomaly", "severity": severity_anom(pct, z), "metric": metric, "source": source,
         "start": dates[a] if dates else a, "end": dates[b] if dates else b, "days": b - a + 1, "to_end": b == n - 1,
         "value": round(val, 4), "expected": round(exp, 4), "change": round(pct, 4), "z": round(z, 1),
         "title": title, "detail": ctx.t["anom_detail"].format(expected=ctx.num(exp, unit), value=ctx.num(val, unit)), "path": []}
    if metric_id:
        f["metricId"] = metric_id
    return f


def change_finding(ctx, metric, unit, value, previous, source, metric_id=None):
    if previous in (None, 0) or value is None:
        return None
    pct = value / previous - 1
    if abs(pct) < ctx.min_change:
        return None
    f = {"kind": "change", "severity": severity_change(pct), "metric": metric, "source": source,
         "value": round(value, 4), "previous": round(previous, 4), "change": round(pct, 4),
         "title": ctx.t["change_title"].format(metric=metric, dir=ctx.dir(pct), pct=ctx.pct(abs(pct), signed=False)),
         "detail": ctx.t["change_detail"].format(value=ctx.num(value, unit), previous=ctx.num(previous, unit)), "path": []}
    if metric_id:
        f["metricId"] = metric_id
    return f


# ---------------------------------------------------------------- metric tree
def tree_nodes(node, out=None, parent=None):
    out = {} if out is None else out
    out[node["id"]] = node
    node["_parent"] = parent
    for k in node.get("children") or []:
        tree_nodes(k, out, node["id"])
    return out


def contributions(node, actual, expected):
    """Split the move of `node` between its children. Returns [(child, contribution, share)]."""
    kids = node.get("children") or []
    op = node.get("op", "+")
    rows = []
    for k in kids:
        a, e = actual.get(k["id"]), expected.get(k["id"])
        if a is None or e is None:
            continue
        if op in ("×", "x", "*"):
            if a <= 0 or e <= 0:
                continue
            rows.append([k, math.log(a / e)])
        else:
            rows.append([k, a - e])
    tot = sum(c for _, c in rows)
    for r in rows:
        r.append(r[1] / tot if tot else 0.0)
    return rows


def driver_path(ctx, root, actual, expected):
    """Follow the child that explains most of the move, from the top metric down to a leaf."""
    path, notes = [], []
    node = root
    a, e = actual.get(node["id"]), expected.get(node["id"])
    sign = 1 if (a or 0) >= (e or 0) else -1
    while node.get("children"):
        rows = contributions(node, actual, expected)
        if not rows:
            break
        same = [r for r in rows if r[1] * sign > 0]
        if not same:
            break
        top = max(same, key=lambda r: abs(r[1]))
        k, c, share = top
        ka, ke = actual[k["id"]], expected[k["id"]]
        step = {"id": k["id"], "name": k.get("name", k["id"]), "change": round(ka / ke - 1, 4) if ke else 0, "share": round(share, 3)}
        path.append(step)
        if not notes:
            for r in sorted(same, key=lambda r: -abs(r[1])):
                if r is not top and r[2] >= 0.25:
                    notes.append(ctx.t["driver_also"].format(name=r[0].get("name", r[0]["id"]), share=ctx.pct(min(r[2], 1), signed=False)))
            against = [r for r in rows if r[1] * sign < 0 and abs(r[2]) >= 0.2]
            for r in against:
                ra, re_ = actual[r[0]["id"]], expected[r[0]["id"]]
                notes.append(ctx.t["offset"].format(name=r[0].get("name", r[0]["id"]), pct=ctx.pct(ra / re_ - 1 if re_ else 0)))
        node = k
    return path, notes


def explain(ctx, f, root, actual, expected):
    path, notes = driver_path(ctx, root, actual, expected)
    if not path:
        return f
    f["path"] = [{"id": root["id"], "name": root.get("name", root["id"]), "change": f["change"]}] + path
    leaf = path[-1]
    # share of the leaf in the top metric's move: product of shares down the path
    share = 1.0
    for s in path:
        share *= max(0.0, min(1.0, s["share"]))
    f["detail"] += " " + ctx.t["driver"].format(name=leaf["name"], pct=ctx.pct(leaf["change"]), share=ctx.pct(share, signed=False))
    if notes:
        f["detail"] += " " + " ".join(notes)
    f["driver"] = leaf["id"]
    return f


def analyze_metric_tree(ctx, data, source, dates=None):
    root = data
    nodes = tree_nodes(root)
    dates = dates or data.get("dates")
    unit = root.get("unit", "")
    name = root.get("name", root["id"])
    found = []
    have_series = all(isinstance(n.get("series"), list) for n in nodes.values())
    if have_series:
        n = len(root["series"])
        exp = {k: expected_series(v["series"]) for k, v in nodes.items()}
        _, hits = scan(root["series"], ctx.z, ctx.min_change / 2)
        for run in runs(hits):
            f = anomaly_finding(ctx, name, unit, run, dates, n, source, root["id"])
            idx = [h["i"] for h in run]
            act = {k: mean([v["series"][i] for i in idx]) for k, v in nodes.items()}
            ex = {k: mean([exp[k][i] for i in idx]) for k in nodes}
            if all(x is not None for x in ex.values()):
                explain(ctx, f, root, act, ex)
            found.append(f)
    # period change
    if root.get("value") is not None and root.get("previous") is not None:
        cur = {k: v.get("value") for k, v in nodes.items()}
        prev = {k: v.get("previous") for k, v in nodes.items()}
    elif have_series and len(root["series"]) >= 14:
        cur = {k: mean(v["series"][-7:]) for k, v in nodes.items()}
        prev = {k: mean(v["series"][-14:-7]) for k, v in nodes.items()}
    else:
        cur = prev = None
    if cur:
        f = change_finding(ctx, name, unit, cur[root["id"]], prev[root["id"]], source, root["id"])
        if f:
            if all(prev.get(k) is not None and cur.get(k) is not None for k in nodes):
                explain(ctx, f, root, cur, prev)
            found.append(f)
    for v in nodes.values():
        v.pop("_parent", None)
    return found


# ---------------------------------------------------------------- KPI tree
def analyze_kpi_tree(ctx, data, source):
    metrics = {m["id"]: m for m in data.get("metrics", [])}
    links = data.get("links", [])
    found, change = [], {}
    for m in metrics.values():
        ch = (m.get("changes") or {}).get("WoW")
        if ch is not None:
            change[m["id"]] = ch / 100
        elif m.get("value") is not None and m.get("previous"):
            change[m["id"]] = m["value"] / m["previous"] - 1
        elif isinstance(m.get("series"), list) and len(m["series"]) >= 14:
            a, b = mean(m["series"][-7:]), mean(m["series"][-14:-7])
            change[m["id"]] = a / b - 1 if b else 0

    def drivers(mid, sign, seen):
        best = None
        for l in links:
            if l.get("to") != mid or l.get("from") not in change or l["from"] in seen:
                continue
            c = change[l["from"]]
            if c * sign <= 0 or abs(c) < ctx.min_change / 2:
                continue
            score = STRENGTH.get(l.get("strength"), 0.5) * abs(c)
            if best is None or score > best[0]:
                best = (score, l["from"], l.get("strength", ""))
        if not best:
            return []
        d = metrics[best[1]]
        step = {"id": d["id"], "name": d.get("name", d["id"]), "change": round(change[d["id"]], 4), "strength": best[2]}
        return [step] + drivers(d["id"], sign, seen | {d["id"]})

    def add_driver(f, mid):
        sign = 1 if f["change"] >= 0 else -1
        path = drivers(mid, sign, {mid})
        if path:
            m = metrics[mid]
            f["path"] = [{"id": mid, "name": m.get("name", mid), "change": f["change"]}] + path
            first = path[0]
            f["detail"] += " " + ctx.t["likely"].format(name=first["name"], pct=ctx.pct(first["change"]),
                                                        strength=ctx.t["strength"].get(first["strength"], first["strength"].lower()))
            f["driver"] = path[-1]["id"]
        return f

    for mid, m in metrics.items():
        unit = m.get("unit", "")
        name = m.get("name", mid)
        if isinstance(m.get("series"), list) and len(m["series"]) >= 21:
            n = len(m["series"])
            _, hits = scan(m["series"], ctx.z, ctx.min_change / 2)
            for run in runs(hits):
                found.append(add_driver(anomaly_finding(ctx, name, "", run, None, n, source, mid), mid))
        if mid in change and abs(change[mid]) >= ctx.min_change:
            pct = change[mid]
            f = {"kind": "change", "severity": severity_change(pct), "metric": name, "metricId": mid, "source": source,
                 "change": round(pct, 4), "title": ctx.t["change_title"].format(metric=name, dir=ctx.dir(pct), pct=ctx.pct(abs(pct), signed=False)),
                 "detail": "", "path": []}
            if m.get("value") is not None and m.get("previous") is not None:
                f["value"], f["previous"] = m["value"], m["previous"]
                f["detail"] = ctx.t["change_detail"].format(value=ctx.num(m["value"]), previous=ctx.num(m["previous"]))
            found.append(add_driver(f, mid))
    for f in found:
        f["detail"] = f["detail"].strip()
    return found


# ---------------------------------------------------------------- other charts
def analyze_series(ctx, data, source):
    dates = data.get("dates")
    found = []
    for s in data.get("series", []):
        vals = s.get("values") or []
        name = s.get("name", source)
        if len(vals) >= 21 and all(isinstance(v, (int, float)) for v in vals):
            _, hits = scan(vals, ctx.z, ctx.min_change / 2)
            for run in runs(hits):
                found.append(anomaly_finding(ctx, name, "", run, dates, len(vals), source))
        prev = s.get("previous")
        if isinstance(prev, list) and len(prev) == len(vals) and vals:
            f = change_finding(ctx, name, "", sum(vals), sum(prev), source)
            if f:
                found.append(f)
    return found


def analyze_band(ctx, data, source):
    vals, exp, lo, hi = data["values"], data["expected"], data.get("lower"), data.get("upper")
    dates = data.get("dates")
    hits = []
    for i, v in enumerate(vals):
        if lo and hi and (v < lo[i] or v > hi[i]):
            half = (hi[i] - lo[i]) / 2 or 1
            hits.append({"i": i, "z": (v - exp[i]) / half * 2.2, "pct": v / exp[i] - 1 if exp[i] else 0, "value": v, "expected": exp[i]})
    found = []
    name = data.get("event", source)
    for run in runs(hits):
        f = anomaly_finding(ctx, name, "", run, dates, len(vals), source)
        if len(run) == 1 and lo and hi:
            i = run[0]["i"]
            f["detail"] = ctx.t["anom_detail_band"].format(expected=ctx.num(exp[i]), value=ctx.num(vals[i]), lo=ctx.num(lo[i]), hi=ctx.num(hi[i]))
        found.append(f)
    return found


def analyze_funnel(ctx, data, source):
    steps = data.get("steps") or []
    if len(steps) < 2:
        return []
    cnt = [s.get("count") for s in steps]
    prev = [s.get("previous") for s in steps]
    names = [s.get("name", f"#{i + 1}") for i, s in enumerate(steps)]
    if all(isinstance(p, (int, float)) and p > 0 for p in prev) and all(isinstance(c, (int, float)) for c in cnt):
        best = None
        for i in range(1, len(steps)):
            now, before = cnt[i] / cnt[i - 1] if cnt[i - 1] else 0, prev[i] / prev[i - 1]
            rel = now / before - 1 if before else 0
            if best is None or abs(rel) > abs(best[0]):
                best = (rel, i, now, before)
        rel, i, now, before = best
        if abs(rel) < ctx.min_change:
            return []
        overall = (cnt[-1] / cnt[0]) / (prev[-1] / prev[0]) - 1 if cnt[0] else 0
        return [{"kind": "funnel", "severity": severity_change(rel), "metric": source, "source": source, "step": names[i],
                 "change": round(rel, 4), "value": round(now, 4), "previous": round(before, 4),
                 "title": ctx.t["funnel_title"].format(a=names[i - 1], b=names[i], dir=ctx.dir(rel), pct=ctx.pct(abs(rel), signed=False)),
                 "detail": ctx.t["funnel_detail"].format(now=ctx.pct(now, signed=False), before=ctx.pct(before, signed=False), odir=ctx.dir(overall), opct=ctx.pct(abs(overall), signed=False)),
                 "path": [{"name": names[i - 1], "change": None}, {"name": names[i], "change": round(rel, 4)}]}]
    worst = None
    for i in range(1, len(steps)):
        if not cnt[i - 1]:
            continue
        lost = 1 - cnt[i] / cnt[i - 1]
        if worst is None or lost > worst[0]:
            worst = (lost, i)
    if not worst:
        return []
    lost, i = worst
    return [{"kind": "funnel", "severity": "low", "metric": source, "source": source, "step": names[i], "change": round(-lost, 4),
             "title": ctx.t["funnel_drop_title"].format(a=names[i - 1], b=names[i]),
             "detail": ctx.t["funnel_drop_detail"].format(lost=ctx.pct(lost, signed=False), a=names[i - 1], b=names[i]), "path": []}]


def analyze_rows(ctx, data, source):
    rows = data.get("rows") or []
    key = next((k for k in ("segment", "region", "metric", "name", "label") if rows and k in rows[0]), None)
    if not key:
        return []
    good = [r for r in rows if isinstance(r.get("value"), (int, float)) and isinstance(r.get("previous"), (int, float))]
    if not good:
        return []
    found = []
    if key == "metric":  # a watch list: each row is its own metric
        for r in good:
            f = change_finding(ctx, r[key], "", r["value"], r["previous"], source)
            if f:
                found.append(f)
            tr = r.get("trend")
            if isinstance(tr, list) and len(tr) >= 21:
                _, hits = scan(tr, ctx.z, ctx.min_change / 2)
                for run in runs(hits):
                    found.append(anomaly_finding(ctx, r[key], "", run, None, len(tr), source))
        return found
    cur, prev = sum(r["value"] for r in good), sum(r["previous"] for r in good)
    if not prev:
        return []
    pct = cur / prev - 1
    if abs(pct) < ctx.min_change:
        return []
    delta = cur - prev
    top = max(good, key=lambda r: (r["value"] - r["previous"]) * (1 if delta > 0 else -1))
    share = (top["value"] - top["previous"]) / delta if delta else 0
    metric = data.get("event") or source
    segpct = top["value"] / top["previous"] - 1 if top["previous"] else 0
    return [{"kind": "segment", "severity": severity_change(pct), "metric": metric, "source": source, "segment": top[key],
             "change": round(pct, 4), "value": round(cur, 4), "previous": round(prev, 4), "share": round(share, 3),
             "title": ctx.t["seg_title"].format(metric=metric, dir=ctx.dir(pct), pct=ctx.pct(abs(pct), signed=False), seg=top[key]),
             "detail": ctx.t["seg_detail"].format(seg=top[key], segdir=ctx.dir(segpct), segpct=ctx.pct(abs(segpct), signed=False), share=ctx.pct(min(max(share, 0), 1), signed=False)),
             "path": [{"name": metric, "change": round(pct, 4)}, {"name": str(top[key]), "change": round(segpct, 4), "share": round(share, 3)}]}]


def analyze_value(ctx, data, source, named=False):
    """A single number with its previous value. The chart title names the metric when there is one,
    because a kpi-card label is usually a caption such as "Avg per day"."""
    v = data.get("value", data.get("cur"))
    p = data.get("previous", data.get("prev"))
    if not isinstance(v, (int, float)) or not isinstance(p, (int, float)):
        return []
    name = source if named else (data.get("label") or data.get("event") or source)
    f = change_finding(ctx, name, "", v, p, source)
    return [f] if f else []


def detect_shape(data):
    if not isinstance(data, dict):
        return None
    if "children" in data and "id" in data:
        return "metric-tree"
    if "metrics" in data and "links" in data:
        return "kpi-tree"
    if "steps" in data:
        return "funnel"
    if "expected" in data and "values" in data:
        return "anomaly"
    if "series" in data and "dates" in data:
        return "line"
    if "rows" in data:
        return "rows"
    if ("value" in data and "previous" in data) or ("cur" in data and "prev" in data):
        return "value"
    return None


def analyze_chart(ctx, chart, data, title=None):
    shape = detect_shape(data)
    source = title or chart or shape or "chart"
    if shape == "metric-tree":
        return analyze_metric_tree(ctx, data, source)
    if shape == "kpi-tree":
        return analyze_kpi_tree(ctx, data, source)
    if shape == "funnel":
        return analyze_funnel(ctx, data, source)
    if shape == "anomaly":
        return analyze_band(ctx, data, source)
    if shape == "line":
        return analyze_series(ctx, data, source)
    if shape == "rows":
        return analyze_rows(ctx, data, source)
    if shape == "value":
        return analyze_value(ctx, data, source, named=bool(title))
    return []


def dedupe(found):
    """Drop findings that say the same thing twice.

    The same metric can sit in two charts (a line and a metric tree): keep the finding that explains more.
    A run of unusual days that reaches the last day and lasts 5 days or more already says what a
    period change on the same metric would say, so the change is dropped.
    """
    best = {}
    for f in found:
        key = (f["kind"], f["metric"], f.get("start"), f.get("end"), f.get("step"), f.get("segment"))
        if key not in best or len(f.get("path", [])) > len(best[key].get("path", [])):
            best[key] = f
    keep = list(best.values())
    runs_to_end = [f for f in keep if f["kind"] == "anomaly" and f.get("to_end") and f.get("days", 0) >= 5]
    out = []
    for f in keep:
        if f["kind"] == "change" and any(r["metric"] == f["metric"] and (r["change"] > 0) == (f["change"] > 0) for r in runs_to_end):
            continue
        out.append(f)
    for f in out:
        f.pop("to_end", None)
    return out


def analyze(spec, lang="en", z=4.0, min_change=0.05, base=None, chart=None):
    """Return the `insights` chart data for a spec or for one chart's data."""
    ctx = Ctx(lang, z, min_change)
    found, checked, skipped = [], 0, []
    if isinstance(spec, dict) and isinstance(spec.get("charts"), list):
        for c in spec["charts"]:
            if c.get("chart") == "insights":
                continue
            data = c.get("data")
            if data is None and c.get("data_file") and base:
                data = json.loads((pathlib.Path(base) / c["data_file"]).read_text(encoding="utf-8"))
            if data is None:
                skipped.append(c.get("chart"))
                continue
            res = analyze_chart(ctx, c.get("chart"), data, c.get("title"))
            checked += 1
            found += res
    else:
        found = analyze_chart(ctx, chart, spec)
        checked = 1
    found = dedupe(found)
    found.sort(key=lambda f: (SEV_RANK[f["severity"]], -abs(f.get("change") or 0)))
    out = {"lang": lang, "checked": checked, "findings": found, "empty": ctx.t["none"]}
    if skipped:
        out["skipped"] = skipped
    return out


def to_markdown(res):
    lines = []
    for f in res["findings"]:
        chain = " › ".join(p["name"] + (f" ({p['change'] * 100:+.1f}%)" if p.get("change") is not None else "") for p in f.get("path", []))
        lines.append(f"- **{f['title']}** ({f['severity']}). {f['detail']}" + (f"\n  Path: {chain}" if chain else ""))
    return "\n".join(lines) or res["empty"]


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    ap.add_argument("input", help="a dashboard spec (build_html.py format) or one chart's data")
    ap.add_argument("--chart", help="chart name when the input is one chart's data (detected when left out)")
    ap.add_argument("--lang", choices=["en", "vi"], help="language of the findings (default: the spec's lang, else en)")
    ap.add_argument("--z", type=float, default=4.0, help="how unusual a day must be, in robust standard deviations (default 4)")
    ap.add_argument("--min-change", type=float, default=0.05, help="smallest period change to report, as a fraction (default 0.05)")
    ap.add_argument("--out", help="write the insights data (JSON) here")
    ap.add_argument("--spec-out", help="write a copy of the spec with an insights card added at the top")
    ap.add_argument("--md", action="store_true", help="print the findings as a Markdown list")
    a = ap.parse_args(argv)
    path = pathlib.Path(a.input)
    spec = json.loads(path.read_text(encoding="utf-8"))
    lang = a.lang or (str(spec.get("lang", "en"))[:2] if isinstance(spec, dict) and "charts" in spec else "en")
    lang = lang if lang in TEXT else "en"
    res = analyze(spec, lang, a.z, a.min_change, base=path.parent, chart=a.chart)
    text = json.dumps(res, ensure_ascii=False, indent=1)
    if a.out:
        pathlib.Path(a.out).write_text(text + "\n", encoding="utf-8")
    if a.spec_out:
        if not (isinstance(spec, dict) and "charts" in spec):
            sys.exit("--spec-out needs a dashboard spec as input")
        t = TEXT[lang]
        card = {"chart": "insights", "span": 12, "title": t["card_title"], "question": t["card_q"], "data": res}
        spec = dict(spec, charts=[card] + [c for c in spec["charts"] if c.get("chart") != "insights"])
        spec.setdefault("specVersion", "1.0")
        pathlib.Path(a.spec_out).write_text(json.dumps(spec, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    if a.md:
        print(to_markdown(res))
    elif not a.out and not a.spec_out:
        print(text)
    else:
        print(f"{len(res['findings'])} findings from {res['checked']} charts", file=sys.stderr)


if __name__ == "__main__":
    main()
