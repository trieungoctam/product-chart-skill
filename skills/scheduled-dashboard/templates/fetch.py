#!/usr/bin/env python3
"""Data step of the scheduled dashboard. Replace load_daily() with your own source.

The workflow runs this file first, from this folder. It writes one JSON file per chart into data/,
in the shapes that product-chart-skill documents for each chart (spec/v1/charts.md). The page step
(refresh.py) then reads them through "data_file" in spec.json.

As shipped, load_daily() makes sample numbers that change every day, so the schedule can be seen
working before anything is connected. Replace it with a query on your own data: a database, a
warehouse, an analytics API or a CSV export. Keep passwords and tokens in repository secrets and
read them here with os.environ; never write them in this file.

Run it on your computer with:  python fetch.py
"""
import datetime, json, os, pathlib, random

HERE = pathlib.Path(__file__).resolve().parent
OUT = HERE / "data"
LANG = json.loads((HERE / "spec.json").read_text(encoding="utf-8")).get("lang", "en")[:2]
DAYS = 56  # 4 weeks shown plus the 4 weeks before them, for comparison

LABELS = {
    "en": {"platforms": ["iOS", "Android", "Web"], "avg": "Avg per day", "week": "Last 7 days",
           "steps": ["Visit", "Sign up", "Start trial", "Purchase"], "revenue": "Revenue", "platform": "Platform",
           "tree": {"rev": "Revenue", "buyers": "Buyers", "rpb": "Revenue per buyer",
                    "new": "New buyers", "ret": "Returning buyers"},
           "formula_rev": "Buyers × Revenue per buyer", "formula_buyers": "New buyers + Returning buyers"},
    "vi": {"platforms": ["iOS", "Android", "Web"], "avg": "Trung bình mỗi ngày", "week": "7 ngày qua",
           "steps": ["Truy cập", "Đăng ký", "Dùng thử", "Mua"], "revenue": "Doanh thu", "platform": "Nền tảng",
           "tree": {"rev": "Doanh thu", "buyers": "Người mua", "rpb": "Doanh thu mỗi người mua",
                    "new": "Người mua mới", "ret": "Người mua quay lại"},
           "formula_rev": "Người mua × Doanh thu mỗi người mua", "formula_buyers": "Người mua mới + Người mua quay lại"},
}[LANG if LANG in ("en", "vi") else "en"]


def today():
    tz = os.environ.get("DASHBOARD_TZ", "UTC")
    try:
        from zoneinfo import ZoneInfo
        return datetime.datetime.now(ZoneInfo(tz)).date()
    except Exception:
        return datetime.datetime.now(datetime.timezone.utc).date()


def load_daily():
    """One row per finished day, oldest first, ending yesterday. Replace this with your query.

    Each row: date, active users per platform, visits, sign ups, trials, new, returning and all
    buyers, revenue per platform. The sample below is random but repeatable: the same date always gives
    the same numbers, and the numbers grow a little each week.
    """
    end = today() - datetime.timedelta(days=1)
    rows = []
    for i in range(DAYS):
        day = end - datetime.timedelta(days=DAYS - 1 - i)
        r = random.Random(day.isoformat())
        weekly = 0.78 if day.weekday() >= 5 else 1.0
        growth = 1 + 0.004 * (day - datetime.date(2026, 1, 1)).days / 7
        active = {p: round(base * weekly * growth * r.uniform(0.93, 1.07)) for p, base in zip(LABELS["platforms"], (5200, 4100, 1800))}
        visits = round(sum(active.values()) * 0.42 * r.uniform(0.9, 1.1))
        signups = round(visits * r.uniform(0.17, 0.21))
        trials = round(signups * r.uniform(0.38, 0.46))
        new_buyers = round(trials * r.uniform(0.2, 0.27))
        returning = round(sum(active.values()) * r.uniform(0.009, 0.012))
        revenue = {p: round(a * r.uniform(0.18, 0.24), 2) for p, a in active.items()}
        rows.append({"date": day.isoformat(), "active": active, "visits": visits, "signups": signups,
                     "trials": trials, "new_buyers": new_buyers, "returning_buyers": returning, "buyers": new_buyers + returning, "revenue": revenue})
    return rows


def compact(v, money=False):
    sign = "$" if money and LANG != "vi" else ""
    tail = " $" if money and LANG == "vi" else ""
    for div, unit in ((1e6, "M"), (1e3, "K")):
        if abs(v) >= div:
            return f"{sign}{v / div:.1f}{unit}{tail}".replace(".", "," if LANG == "vi" else ".")
    return f"{sign}{v:,.0f}{tail}"


def charts(rows):
    cur, prev = rows[-7:], rows[-14:-7]
    last28, before28 = rows[-28:], rows[-56:-28]
    plat = LABELS["platforms"]

    def total(rs, key):
        return sum(sum(r[key].values()) if isinstance(r[key], dict) else r[key] for r in rs)

    def kpi(key, label, money=False, avg=False):
        n = 7 if avg else 1
        c, p = total(cur, key) / n, total(prev, key) / n
        return {"label": label, "display": compact(c, money), "cur": round(c, 2), "prev": round(p, 2),
                "spark": [round(total([r], key), 2) for r in last28]}

    buyers_c, buyers_p = total(cur, "buyers"), total(prev, "buyers")
    rev_c, rev_p = total(cur, "revenue"), total(prev, "revenue")
    t = LABELS["tree"]
    return {
        "kpi-active.json": kpi("active", LABELS["avg"], avg=True),
        "kpi-signups.json": kpi("signups", LABELS["week"]),
        "kpi-buyers.json": kpi("buyers", LABELS["week"]),
        "kpi-revenue.json": kpi("revenue", LABELS["week"], money=True),
        "active-by-platform.json": {
            "dates": [r["date"] for r in last28],
            "series": [{"name": p, "values": [r["active"][p] for r in last28], "previous": [r["active"][p] for r in before28]} for p in plat],
        },
        "funnel.json": {"steps": [
            {"name": name, "count": total(cur, key), "previous": total(prev, key)}
            for name, key in zip(LABELS["steps"], ("visits", "signups", "trials", "new_buyers"))]},
        "revenue-by-platform.json": {"event": LABELS["revenue"], "dim": LABELS["platform"], "rows": [
            {"segment": p, "value": round(sum(r["revenue"][p] for r in cur), 2), "previous": round(sum(r["revenue"][p] for r in prev), 2)} for p in plat]},
        "revenue-tree.json": {
            "id": "rev", "name": t["rev"], "unit": "USD", "op": "×", "formula": LABELS["formula_rev"],
            "value": round(rev_c, 2), "previous": round(rev_p, 2), "children": [
                {"id": "buyers", "name": t["buyers"], "unit": "n", "op": "+", "formula": LABELS["formula_buyers"],
                 "value": buyers_c, "previous": buyers_p, "children": [
                     {"id": "new", "name": t["new"], "unit": "n", "value": total(cur, "new_buyers"), "previous": total(prev, "new_buyers")},
                     {"id": "ret", "name": t["ret"], "unit": "n", "value": total(cur, "returning_buyers"), "previous": total(prev, "returning_buyers")}]},
                {"id": "rpb", "name": t["rpb"], "unit": "USD", "value": round(rev_c / buyers_c, 4), "previous": round(rev_p / buyers_p, 4)}]},
    }


def main():
    rows = load_daily()
    if len(rows) < 56:
        raise SystemExit(f"need 56 days of rows, got {len(rows)}")
    OUT.mkdir(exist_ok=True)
    files = charts(rows)
    for name, data in files.items():
        (OUT / name).write_text(json.dumps(data, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(f"wrote {len(files)} files to {OUT}, data up to {rows[-1]['date']}")


if __name__ == "__main__":
    main()
