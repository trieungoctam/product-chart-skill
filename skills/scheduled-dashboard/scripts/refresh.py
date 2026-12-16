#!/usr/bin/env python3
"""Rebuild a dashboard page from its spec: the step a scheduled job runs after the data step.

    python3 refresh.py dashboard/spec.json --out _site [--insights] [--summary-day mon]
                       [--tz Asia/Ho_Chi_Minh] [--max-age-days 3] [--no-stamp]

What it does, in order:
1. Reads the spec (product chart spec 1.0). Data comes from "data" or "data_file", written by your
   data step (fetch.py, a query, an API call). This script fetches nothing itself.
2. With --max-age-days N, stops with an error when the newest date in any chart's "dates" is more
   than N days old, so a data step that quietly returns old rows does not publish an old page.
3. Adds "Updated <date and time>" to the subtitle (in --tz, default UTC) unless --no-stamp.
4. With --insights, runs metric-insights on the data and puts a "What changed and why" card first.
5. Checks the spec and writes <out>/index.html (one file, no external requests) and <out>/status.json.
6. Writes the findings as Markdown to <out>/summary.md on the --summary-day weekday ("daily" for every
   run). In GitHub Actions it also adds them to the job summary and sets the step outputs
   findings=<count> and summary=true|false, so a later step can post them (an issue, a chat message).

Only the Python standard library is used.
"""
import argparse, datetime, json, os, pathlib, sys

HERE = pathlib.Path(__file__).resolve().parent
SKILLS = HERE.parent.parent
sys.path.insert(0, str(SKILLS / "product-charts" / "scripts"))
sys.path.insert(0, str(SKILLS / "metric-insights" / "scripts"))
from build_html import build  # noqa: E402
from validate_spec import validate  # noqa: E402
import analyze as insights  # noqa: E402

DAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"]
TEXT = {
    "en": {"updated": "Updated {when}", "fmt": "%d %b %Y, %H:%M", "summary": "Dashboard updated {when}",
           "findings": "{n} findings", "stale": "chart {i} ({title}): newest date is {date}, {age} days old (limit {limit}). Check the data step."},
    "vi": {"updated": "Cập nhật {when}", "fmt": "%H:%M %d/%m/%Y", "summary": "Dashboard cập nhật {when}",
           "findings": "{n} phát hiện", "stale": "chart {i} ({title}): ngày mới nhất là {date}, đã {age} ngày (giới hạn {limit}). Kiểm tra bước lấy dữ liệu."},
}


def now_in(tz):
    if tz and tz.upper() != "UTC":
        try:
            from zoneinfo import ZoneInfo
            return datetime.datetime.now(ZoneInfo(tz)), tz
        except Exception:
            print(f"refresh: unknown time zone {tz!r}, using UTC", file=sys.stderr)
    return datetime.datetime.now(datetime.timezone.utc), "UTC"


def chart_data(c, base):
    if c.get("data") is not None:
        return c["data"]
    if c.get("data_file"):
        p = base / c["data_file"]
        if p.is_file():
            return json.loads(p.read_text(encoding="utf-8"))
    return None


def newest_date(data):
    """The newest ISO date found in a 'dates' list anywhere in the data, or None."""
    best = None
    stack = [data]
    while stack:
        d = stack.pop()
        if isinstance(d, dict):
            ds = d.get("dates")
            if isinstance(ds, list):
                for s in ds:
                    try:
                        day = datetime.date.fromisoformat(str(s)[:10])
                    except ValueError:
                        continue
                    best = day if best is None or day > best else best
            stack.extend(v for v in d.values() if isinstance(v, (dict, list)))
        elif isinstance(d, list):
            stack.extend(v for v in d if isinstance(v, (dict, list)))
    return best


def refresh(spec_path, out, insights_on=False, summary_day="mon", tz="UTC", max_age_days=None, stamp=True):
    spec_path = pathlib.Path(spec_path)
    base = spec_path.parent
    spec = json.loads(spec_path.read_text(encoding="utf-8"))
    problems = validate(spec, base)
    if problems:
        raise SystemExit("spec does not match the product chart spec:\n  - " + "\n  - ".join(problems))
    lang = "vi" if str(spec.get("lang", "en")).lower().startswith("vi") else "en"
    t = TEXT[lang]
    now, tz_name = now_in(tz)
    today = now.date()

    if max_age_days is not None:
        stale = []
        for i, c in enumerate(spec.get("charts", []), 1):
            day = newest_date(chart_data(c, base))
            if day and (today - day).days > max_age_days:
                stale.append(t["stale"].format(i=i, title=c.get("title") or c.get("chart"), date=day.isoformat(), age=(today - day).days, limit=max_age_days))
        if stale:
            raise SystemExit("data is older than allowed:\n  - " + "\n  - ".join(stale))

    when = f"{now.strftime(t['fmt'])} ({tz_name})"
    if stamp:
        sub = str(spec.get("subtitle", "")).rstrip()
        if sub and not sub.endswith((".", "!", "?")):
            sub += "."
        spec["subtitle"] = (sub + " " if sub else "") + t["updated"].format(when=when)

    res = None
    if insights_on:
        res = insights.analyze(spec, lang, base=base)
        tt = insights.TEXT[lang]
        card = {"chart": "insights", "span": 12, "title": tt["card_title"], "question": tt["card_q"], "data": res}
        spec["charts"] = [card] + [c for c in spec["charts"] if c.get("chart") != "insights"]

    page = build(spec, base)
    out = pathlib.Path(out)
    out.mkdir(parents=True, exist_ok=True)
    (out / "index.html").write_text(page, encoding="utf-8")
    (out / ".nojekyll").write_text("", encoding="utf-8")
    status = {"updated": now.isoformat(timespec="seconds"), "timezone": tz_name, "charts": len(spec["charts"]),
              "findings": len(res["findings"]) if res else None, "specVersion": spec.get("specVersion", "1.0")}
    (out / "status.json").write_text(json.dumps(status, indent=1) + "\n", encoding="utf-8")

    weekday = DAYS[today.weekday()]
    want_summary = res is not None and (summary_day == "daily" or summary_day == weekday)
    md = ""
    if want_summary:
        md = f"## {t['summary'].format(when=when)}\n\n{t['findings'].format(n=len(res['findings']))}\n\n{insights.to_markdown(res)}\n"
        (out / "summary.md").write_text(md, encoding="utf-8")
    elif (out / "summary.md").exists():
        (out / "summary.md").unlink()

    if os.environ.get("GITHUB_STEP_SUMMARY"):
        with open(os.environ["GITHUB_STEP_SUMMARY"], "a", encoding="utf-8") as fh:
            fh.write(md or f"## {t['summary'].format(when=when)}\n\n{status['charts']} charts.\n")
    if os.environ.get("GITHUB_OUTPUT"):
        with open(os.environ["GITHUB_OUTPUT"], "a", encoding="utf-8") as fh:
            fh.write(f"findings={status['findings'] or 0}\nsummary={'true' if want_summary else 'false'}\n")
    return status, md


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    ap.add_argument("spec", help="dashboard spec (product chart spec 1.0)")
    ap.add_argument("--out", default="_site", help="folder for index.html, status.json and summary.md (default _site)")
    ap.add_argument("--insights", action="store_true", help="add the 'What changed and why' card from metric-insights")
    ap.add_argument("--summary-day", default="mon", choices=DAYS + ["daily", "never"], help="weekday that writes summary.md (default mon)")
    ap.add_argument("--tz", default=os.environ.get("DASHBOARD_TZ") or "UTC", help="time zone for the 'Updated' line and the weekday (default UTC)")
    ap.add_argument("--max-age-days", type=int, help="fail when the newest date in the data is older than this")
    ap.add_argument("--no-stamp", action="store_true", help="leave the subtitle as it is")
    a = ap.parse_args(argv)
    status, md = refresh(a.spec, a.out, a.insights, a.summary_day, a.tz, a.max_age_days, not a.no_stamp)
    extra = f", {status['findings']} findings" if status["findings"] is not None else ""
    print(f"wrote {pathlib.Path(a.out) / 'index.html'} ({status['charts']} charts{extra}, updated {status['updated']})")
    if md:
        print(md)


if __name__ == "__main__":
    main()
