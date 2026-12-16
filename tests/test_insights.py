#!/usr/bin/env python3
"""Checks that the metric-insights analyzer finds the problems planted in tests/fixtures/insights.

    python3 tests/test_insights.py

Stage 2 is done when, on sample data, the analyzer finds every planted anomaly and the child
metric that caused it, and reports nothing on the metrics that were left alone.
"""
import json, pathlib, subprocess, sys, tempfile, unittest

ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "skills" / "metric-insights" / "scripts"))
import analyze  # noqa: E402

FIX = ROOT / "tests" / "fixtures" / "insights"
EXP = json.loads((FIX / "expected.json").read_text(encoding="utf-8"))
SAMPLES = ROOT / "skills" / "product-charts" / "references" / "samples"


def load(name):
    return json.loads((FIX / f"{name}.json").read_text(encoding="utf-8"))


def run(name, lang="en"):
    return analyze.analyze(load(name), lang)["findings"]


def direction(f):
    return "up" if f["change"] > 0 else "down"


class MetricTree(unittest.TestCase):
    def setUp(self):
        self.found = run("metric-tree")
        self.dates = EXP["metric-tree"]["dates"]

    def test_finds_every_planted_anomaly_and_nothing_else(self):
        got = sorted((f["start"], f["end"], direction(f)) for f in self.found if f["kind"] == "anomaly")
        want = sorted((self.dates[a["start_index"]], self.dates[a["end_index"]], a["direction"]) for a in EXP["metric-tree"]["anomalies"])
        self.assertEqual(got, want)

    def test_names_the_child_metric_that_caused_each_anomaly(self):
        for a in EXP["metric-tree"]["anomalies"]:
            f = next(f for f in self.found if f["kind"] == "anomaly" and f["start"] == self.dates[a["start_index"]])
            self.assertEqual(f.get("driver"), a["driver"], f["title"])
            self.assertEqual([p["id"] for p in f["path"]], a["path"], f["title"])
            self.assertGreaterEqual(f["path"][-1]["share"], 0.5)

    def test_shares_add_up(self):
        root = load("metric-tree")
        for node_id in ("hrs", "dau", "newu", "lpu"):
            node = analyze.tree_nodes(root)[node_id]
            cur = {k: v["value"] for k, v in analyze.tree_nodes(root).items()}
            prev = {k: v["previous"] for k, v in analyze.tree_nodes(root).items()}
            rows = analyze.contributions(node, cur, prev)
            self.assertAlmostEqual(sum(r[2] for r in rows), 1.0, places=6)


class KpiTree(unittest.TestCase):
    def setUp(self):
        self.found = run("kpi-tree")

    def test_flags_the_planted_metrics(self):
        for mid, want in EXP["kpi-tree"]["changes"].items():
            fs = [f for f in self.found if f.get("metricId") == mid]
            self.assertTrue(fs, f"nothing found for {mid}")
            self.assertTrue(all(direction(f) == want["direction"] for f in fs), mid)
            if "driver" in want:
                self.assertTrue(any(f.get("driver") == want["driver"] for f in fs), f"{mid}: driver {want['driver']} not named")

    def test_leaves_quiet_metrics_alone(self):
        noisy = {f.get("metricId") for f in self.found} & set(EXP["kpi-tree"]["quiet"])
        self.assertEqual(noisy, set())


class FunnelAndTable(unittest.TestCase):
    def test_funnel_step(self):
        f = run("funnel")
        steps = load("funnel")["steps"]
        self.assertEqual(len(f), 1)
        self.assertEqual(f[0]["step"], steps[EXP["funnel"]["step_index"]]["name"])
        self.assertEqual(direction(f[0]), EXP["funnel"]["direction"])

    def test_breakdown_segment(self):
        f = run("breakdown-table")
        self.assertEqual(len(f), 1)
        self.assertEqual(f[0]["segment"], EXP["breakdown-table"]["segment"])
        self.assertEqual(direction(f[0]), EXP["breakdown-table"]["direction"])


class Output(unittest.TestCase):
    def test_both_languages(self):
        for lang in ("en", "vi"):
            for f in run("metric-tree", lang):
                self.assertTrue(f["title"] and f["detail"])
                self.assertIn(f["severity"], ("high", "medium", "low"))

    def test_spec_out_and_html(self):
        with tempfile.TemporaryDirectory() as d:
            spec_out, html = pathlib.Path(d) / "spec.json", pathlib.Path(d) / "out.html"
            subprocess.run([sys.executable, str(ROOT / "skills/metric-insights/scripts/analyze.py"), str(ROOT / "examples/metric-insights/spec.json"),
                            "--spec-out", str(spec_out)], check=True, capture_output=True)
            spec = json.loads(spec_out.read_text(encoding="utf-8"))
            self.assertEqual(spec["charts"][0]["chart"], "insights")
            self.assertTrue(spec["charts"][0]["data"]["findings"])
            subprocess.run([sys.executable, str(ROOT / "skills/product-charts/scripts/build_html.py"), str(spec_out), str(html)], check=True, capture_output=True)
            self.assertIn('data-pchart="insights"', html.read_text(encoding="utf-8"))

    def test_every_sample_chart_runs(self):
        index = json.loads((SAMPLES.parent / "chart-index.json").read_text(encoding="utf-8"))
        spec = {"charts": [{"chart": c["name"], "data": json.loads((SAMPLES / f"{c['name']}.json").read_text(encoding="utf-8"))} for c in index if c["name"] != "insights"]}
        res = analyze.analyze(spec, "en")
        self.assertEqual(res["checked"], len(spec["charts"]))
        json.dumps(res)


if __name__ == "__main__":
    unittest.main(verbosity=1)
