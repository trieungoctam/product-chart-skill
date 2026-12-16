#!/usr/bin/env python3
"""Checks the scheduled-dashboard skill: starter files, the data step, the build step and the workflows.

    python3 tests/test_scheduled.py

The workflow files are parsed when PyYAML is installed (CI installs it); the rest uses only the
standard library. The GitHub Actions run itself is checked by .github/workflows/examples-scheduled-dashboard.yml.
"""
import datetime, json, os, pathlib, shutil, subprocess, sys, tempfile, unittest

ROOT = pathlib.Path(__file__).resolve().parent.parent
SKILL = ROOT / "skills" / "scheduled-dashboard"
INIT = SKILL / "scripts" / "init.py"
REFRESH = SKILL / "scripts" / "refresh.py"
sys.path.insert(0, str(SKILL / "scripts"))
sys.path.insert(0, str(ROOT / "skills" / "product-charts" / "scripts"))
sys.path.insert(0, str(ROOT / "skills" / "metric-insights" / "scripts"))
import refresh  # noqa: E402
from validate_spec import validate  # noqa: E402
import analyze  # noqa: E402

try:
    import yaml
except ImportError:  # parsed in CI
    yaml = None

# refresh.py writes to these when they are set; keep the tests away from the CI run's own files.
for _k in ("GITHUB_OUTPUT", "GITHUB_STEP_SUMMARY"):
    os.environ.pop(_k, None)

# The demo in this repo is exactly what a user gets from init.py with these options.
EXAMPLE_ARGS = ["--dir", "examples/scheduled-dashboard", "--tz", "UTC", "--no-schedule"]


def run(*args, cwd=None, env=None):
    e = {k: v for k, v in os.environ.items() if k not in ("GITHUB_OUTPUT", "GITHUB_STEP_SUMMARY")}
    e.update(env or {})
    return subprocess.run([sys.executable, *map(str, args)], cwd=cwd, env=e, capture_output=True, text=True)


def init(target, *extra):
    r = run(INIT, "--target", target, *extra)
    if r.returncode:
        raise AssertionError(r.stderr or r.stdout)
    return r


class Starter(unittest.TestCase):
    def setUp(self):
        self.tmp = pathlib.Path(tempfile.mkdtemp())

    def tearDown(self):
        shutil.rmtree(self.tmp, ignore_errors=True)

    def build(self, lang="en", **kw):
        init(self.tmp, "--lang", lang, "--dir", "dash")
        d = self.tmp / "dash"
        r = run(d / "fetch.py", cwd=d, env={"DASHBOARD_TZ": "UTC"})
        self.assertEqual(r.returncode, 0, r.stderr)
        return d

    def test_files_and_no_placeholders(self):
        init(self.tmp)
        for f in ("dashboard/spec.json", "dashboard/fetch.py", "dashboard/.gitignore", ".github/workflows/dashboard.yml"):
            text = (self.tmp / f).read_text(encoding="utf-8")
            self.assertNotIn("@@", text, f)
        self.assertEqual(validate(json.loads((self.tmp / "dashboard/spec.json").read_text()), None), [])

    def test_refuses_to_overwrite(self):
        init(self.tmp)
        r = run(INIT, "--target", self.tmp)
        self.assertNotEqual(r.returncode, 0)
        self.assertIn("exist already", r.stderr)
        init(self.tmp, "--force")

    def test_rejects_bad_options(self):
        for bad in (["--dir", ".github"], ["--dir", "../x"], ["--cron", "every day"], ["--summary-day", "monday"]):
            r = run(INIT, "--target", self.tmp, *bad)
            self.assertNotEqual(r.returncode, 0, bad)

    def test_fetch_writes_every_data_file(self):
        d = self.build()
        spec = json.loads((d / "spec.json").read_text())
        files = {c["data_file"] for c in spec["charts"] if c.get("data_file")}
        self.assertEqual(len(files), 8)
        for f in files:
            self.assertTrue((d / f).is_file(), f)
        self.assertEqual(validate(spec, d), [])
        line = json.loads((d / "data/active-by-platform.json").read_text())
        yesterday = datetime.datetime.now(datetime.timezone.utc).date() - datetime.timedelta(days=1)
        self.assertEqual(line["dates"][-1], yesterday.isoformat())
        tree = json.loads((d / "data/revenue-tree.json").read_text())
        b, r = tree["children"]
        self.assertAlmostEqual(tree["value"], b["value"] * r["value"], delta=tree["value"] * 1e-4)
        self.assertEqual(b["value"], sum(c["value"] for c in b["children"]))

    def test_fetch_is_repeatable(self):
        d = self.build()
        first = (d / "data/funnel.json").read_text()
        run(d / "fetch.py", cwd=d, env={"DASHBOARD_TZ": "UTC"})
        self.assertEqual(first, (d / "data/funnel.json").read_text())

    def test_refresh_builds_page_status_and_summary(self):
        d = self.build()
        out = self.tmp / "site"
        gh_out, gh_sum = self.tmp / "out.txt", self.tmp / "summary.txt"
        r = run(REFRESH, d / "spec.json", "--out", out, "--insights", "--summary-day", "daily", "--max-age-days", "3",
                env={"GITHUB_OUTPUT": str(gh_out), "GITHUB_STEP_SUMMARY": str(gh_sum)})
        self.assertEqual(r.returncode, 0, r.stderr)
        page = (out / "index.html").read_text(encoding="utf-8")
        self.assertIn("Updated ", page)
        self.assertIn('data-pchart="insights"', page)
        self.assertEqual(page.count('class="pchart span-'), 9)
        self.assertNotIn('src="http', page)
        status = json.loads((out / "status.json").read_text())
        self.assertEqual(status["charts"], 9)
        self.assertIsInstance(status["findings"], int)
        self.assertTrue((out / "summary.md").read_text().startswith("## Dashboard updated"))
        self.assertIn("summary=true", gh_out.read_text())
        self.assertIn("## Dashboard updated", gh_sum.read_text())

    def test_summary_only_on_its_day(self):
        d = self.build()
        today = datetime.datetime.now(datetime.timezone.utc).date()
        other = refresh.DAYS[(today.weekday() + 3) % 7]
        out = self.tmp / "site"
        refresh.refresh(d / "spec.json", out, insights_on=True, summary_day=other, tz="UTC")
        self.assertFalse((out / "summary.md").exists())
        refresh.refresh(d / "spec.json", out, insights_on=True, summary_day="daily", tz="UTC")
        self.assertTrue((out / "summary.md").exists())
        refresh.refresh(d / "spec.json", out, insights_on=False, summary_day="daily", tz="UTC")
        self.assertFalse((out / "summary.md").exists())

    def test_vietnamese_stamp(self):
        d = self.build("vi")
        out = self.tmp / "site"
        refresh.refresh(d / "spec.json", out, tz="Asia/Ho_Chi_Minh")
        page = (out / "index.html").read_text(encoding="utf-8")
        self.assertIn("Cập nhật ", page)
        self.assertIn("(Asia/Ho_Chi_Minh)", page)
        self.assertIn('lang="vi"', page)

    def test_stale_data_stops_the_build(self):
        d = self.build()
        f = d / "data/active-by-platform.json"
        data = json.loads(f.read_text())
        data["dates"] = [(datetime.date.fromisoformat(x) - datetime.timedelta(days=10)).isoformat() for x in data["dates"]]
        f.write_text(json.dumps(data))
        out = self.tmp / "site"
        with self.assertRaises(SystemExit) as e:
            refresh.refresh(d / "spec.json", out, max_age_days=3, tz="UTC")
        self.assertIn("older than allowed", str(e.exception))
        self.assertFalse((out / "index.html").exists())
        refresh.refresh(d / "spec.json", out, max_age_days=None, tz="UTC")
        self.assertTrue((out / "index.html").exists())

    def test_bad_spec_writes_nothing(self):
        d = self.build()
        spec = json.loads((d / "spec.json").read_text())
        spec["charts"][0]["chart"] = "kpi-cards"
        (d / "spec.json").write_text(json.dumps(spec))
        r = run(REFRESH, d / "spec.json", "--out", self.tmp / "site")
        self.assertNotEqual(r.returncode, 0)
        self.assertIn('did you mean "kpi-card"', r.stderr)
        self.assertFalse((self.tmp / "site").exists())

    def test_missing_data_file(self):
        init(self.tmp, "--dir", "dash")
        r = run(REFRESH, self.tmp / "dash/spec.json", "--out", self.tmp / "site")
        self.assertNotEqual(r.returncode, 0)
        self.assertIn("file not found", r.stderr)


class Workflows(unittest.TestCase):
    def setUp(self):
        self.tmp = pathlib.Path(tempfile.mkdtemp())

    def tearDown(self):
        shutil.rmtree(self.tmp, ignore_errors=True)

    def load(self, path):
        text = path.read_text(encoding="utf-8")
        self.assertNotIn("@@", text)
        self.assertNotIn("\t", text)
        return yaml.safe_load(text) if yaml else None

    def test_repo_demo_matches_init(self):
        init(self.tmp, *EXAMPLE_ARGS)
        for rel in ("examples/scheduled-dashboard/spec.json", "examples/scheduled-dashboard/fetch.py",
                    "examples/scheduled-dashboard/.gitignore", ".github/workflows/examples-scheduled-dashboard.yml"):
            self.assertEqual((ROOT / rel).read_text(encoding="utf-8"), (self.tmp / rel).read_text(encoding="utf-8"),
                             f"{rel} differs from init.py output; run: python3 skills/scheduled-dashboard/scripts/init.py --target . {' '.join(EXAMPLE_ARGS)} --force")

    def test_no_schedule(self):
        init(self.tmp, "--no-schedule")
        text = (self.tmp / ".github/workflows/dashboard.yml").read_text(encoding="utf-8")
        self.assertNotIn("schedule:", text)
        self.assertNotIn("cron", text)
        self.assertIn("workflow_dispatch", text)
        w = self.load(self.tmp / ".github/workflows/dashboard.yml")
        if w:
            self.assertEqual(sorted(w[True]), ["push", "workflow_dispatch"])

    def test_github_pages_workflow(self):
        init(self.tmp, "--cron", "5 23 * * *", "--ref", "abc123")
        w = self.load(self.tmp / ".github/workflows/dashboard.yml")
        if not w:
            self.skipTest("PyYAML not installed")
        on = w[True]  # YAML reads the key `on` as True
        self.assertEqual(on["schedule"], [{"cron": "5 23 * * *"}])
        self.assertIn("workflow_dispatch", on)
        self.assertEqual(w["permissions"], {"contents": "read"})
        self.assertEqual(w["env"]["PCS_REF"], "abc123")
        build, deploy = w["jobs"]["build"], w["jobs"]["deploy"]
        self.assertEqual(build["permissions"], {"contents": "read", "pages": "read"})
        self.assertEqual(deploy["permissions"], {"pages": "write", "id-token": "write"})
        self.assertIn("needs.build.outputs.pages == 'true'", deploy["if"])
        runs = " ".join(s.get("run", "") for s in build["steps"])
        self.assertIn("python fetch.py", runs)
        self.assertIn("refresh.py", runs)
        self.assertIn("--insights --summary-day mon --max-age-days 3", runs)
        uses = [s.get("uses", "") for s in build["steps"] + deploy["steps"]]
        self.assertIn("actions/upload-pages-artifact@v3", uses)
        self.assertIn("actions/deploy-pages@v4", uses)

    def test_cloudflare_workflow(self):
        init(self.tmp, "--host", "cloudflare", "--dir", "Reports/Weekly", "--no-insights")
        path = self.tmp / ".github/workflows/Reports-Weekly.yml"
        w = self.load(path)
        if not w:
            self.skipTest("PyYAML not installed")
        self.assertEqual(w["env"]["CF_PAGES_PROJECT"], "reports-weekly")
        job = w["jobs"]["build-and-publish"]
        self.assertNotIn("permissions", job)  # the workflow default: contents read
        steps = {s.get("name"): s for s in job["steps"]}
        self.assertIn("CLOUDFLARE_API_TOKEN", steps["Publish to Cloudflare Pages"]["env"])
        self.assertNotIn("CLOUDFLARE_API_TOKEN", steps["Fetch data"].get("env", {}))
        self.assertNotIn("--insights", steps["Build the page"]["run"])
        self.assertIn("wrangler@4 pages deploy _site", steps["Publish to Cloudflare Pages"]["run"])


class InsightsNames(unittest.TestCase):
    def test_kpi_card_finding_uses_the_chart_title(self):
        spec = {"charts": [{"chart": "kpi-card", "title": "Buyers", "data": {"label": "Last 7 days", "display": "9", "cur": 90, "prev": 120}}]}
        f = analyze.analyze(spec)["findings"]
        self.assertEqual(f[0]["metric"], "Buyers")


if __name__ == "__main__":
    unittest.main(verbosity=1)
