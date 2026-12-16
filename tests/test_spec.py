#!/usr/bin/env python3
"""Tests for the product chart spec: schema, validator and build_html.

    python3 tests/test_spec.py

When the `jsonschema` package is installed (CI installs it), every check also runs through it,
so the schema is known to work with a standard JSON Schema validator and not only with ours.
"""
import glob, json, os, pathlib, subprocess, sys, tempfile, unittest

ROOT = pathlib.Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "skills" / "product-charts" / "scripts"))
from validate_spec import validate, validate_data, load_schema  # noqa: E402

try:
    import jsonschema  # optional
except ImportError:
    jsonschema = None

SCHEMA = load_schema()
FIX = ROOT / "tests" / "fixtures" / "spec"


def refs(v):
    if isinstance(v, dict):
        for k, x in v.items():
            if k == "$ref":
                yield x
            else:
                yield from refs(x)
    elif isinstance(v, list):
        for x in v:
            yield from refs(x)


class SchemaFile(unittest.TestCase):
    def test_published_copy_matches_skill_copy(self):
        a = (ROOT / "spec" / "v1" / "product-chart-spec.schema.json").read_text(encoding="utf-8")
        b = (ROOT / "skills" / "product-charts" / "references" / "spec.schema.json").read_text(encoding="utf-8")
        self.assertEqual(a, b)

    def test_every_chart_has_a_data_schema(self):
        names = [c["name"] for c in json.loads((ROOT / "skills/product-charts/references/chart-index.json").read_text())]
        self.assertEqual(SCHEMA["$defs"]["chart"]["properties"]["chart"]["enum"], names)
        for n in names:
            self.assertIn(f"data-{n}", SCHEMA["$defs"], n)

    def test_refs_resolve(self):
        for r in refs(SCHEMA):
            self.assertTrue(r.startswith("#/$defs/"), r)
            self.assertIn(r.split("/")[-1], SCHEMA["$defs"], r)

    def test_version(self):
        self.assertEqual(SCHEMA["title"], "Product chart spec 1.0")
        self.assertTrue(SCHEMA["$id"].endswith("/spec/v1/product-chart-spec.schema.json"))

    @unittest.skipIf(jsonschema is None, "jsonschema not installed")
    def test_schema_is_valid_json_schema(self):
        jsonschema.Draft202012Validator.check_schema(SCHEMA)


class Validate(unittest.TestCase):
    def std_errors(self, spec):
        if jsonschema is None:
            return None
        return list(jsonschema.Draft202012Validator(SCHEMA).iter_errors(spec))

    def test_every_sample_is_valid(self):
        for f in sorted((ROOT / "skills/product-charts/references/samples").glob("*.json")):
            spec = {"charts": [{"chart": f.stem, "data": json.loads(f.read_text(encoding="utf-8"))}]}
            self.assertEqual(validate(spec), [], f.stem)
            std = self.std_errors(spec)
            if std is not None:
                self.assertEqual([e.message for e in std], [], f.stem)

    def test_examples_are_valid(self):
        for f in ["examples/weekly-review/spec.json", "examples/metric-insights/spec.json",
                  "examples/metric-insights/spec.insights.json", *glob.glob(str(FIX / "valid" / "*.json"))]:
            p = ROOT / f
            spec = json.loads(p.read_text(encoding="utf-8"))
            self.assertEqual(validate(spec, p.parent), [], f)
            std = self.std_errors(spec)
            if std is not None:
                self.assertEqual([e.message for e in std], [], f)

    def test_invalid_fixtures_report_the_problem(self):
        files = sorted((FIX / "invalid").glob("*.json"))
        self.assertGreaterEqual(len(files), 15)
        for f in files:
            spec = json.loads(f.read_text(encoding="utf-8"))
            errs = validate(spec, f.parent)
            for want in spec["x-expect"]:
                self.assertTrue(any(want in e for e in errs), f"{f.name}: wanted {want!r}, got {errs}")
            std = self.std_errors(spec)
            if std is not None and f.stem != "missing-file":  # a missing file is outside JSON Schema
                self.assertTrue(std, f"{f.name}: jsonschema accepted it")

    def test_validate_data(self):
        self.assertEqual(validate_data("funnel", {"steps": [{"name": "A", "count": 3}]}), [])
        self.assertIn('data.steps[0]: missing "count"', validate_data("funnel", {"steps": [{"name": "A"}]}))
        self.assertEqual(validate_data("nope", {}), ["unknown chart 'nope'"])

    def test_extra_data_fields_are_allowed(self):
        self.assertEqual(validate_data("funnel", {"steps": [{"name": "A", "count": 3, "x": 1}], "source": "sql"}), [])


class BuildHtml(unittest.TestCase):
    def run_build(self, spec):
        with tempfile.TemporaryDirectory() as d:
            src, out = os.path.join(d, "spec.json"), os.path.join(d, "out.html")
            pathlib.Path(src).write_text(json.dumps(spec), encoding="utf-8")
            r = subprocess.run([sys.executable, str(ROOT / "skills/product-charts/scripts/build_html.py"), src, out],
                               capture_output=True, text=True)
            return r, os.path.exists(out)

    def test_refuses_invalid_spec(self):
        r, wrote = self.run_build({"charts": [{"chart": "funnel", "data": {"steps": [{"name": "A"}]}}]})
        self.assertNotEqual(r.returncode, 0)
        self.assertIn('missing "count"', r.stderr)
        self.assertFalse(wrote)

    def test_builds_valid_spec(self):
        r, wrote = self.run_build({"specVersion": "1.0", "charts": [{"chart": "funnel"}]})
        self.assertEqual(r.returncode, 0, r.stderr)
        self.assertTrue(wrote)

    def test_cli_exit_codes(self):
        cli = str(ROOT / "skills/product-charts/scripts/validate_spec.py")
        ok = subprocess.run([sys.executable, cli, str(ROOT / "examples/weekly-review/spec.json")], capture_output=True, text=True)
        self.assertEqual(ok.returncode, 0, ok.stdout)
        bad = subprocess.run([sys.executable, cli, str(FIX / "invalid/typo-field.json"), "--json"], capture_output=True, text=True)
        self.assertEqual(bad.returncode, 1)
        self.assertEqual(json.loads(bad.stdout), ['charts[0]: unknown field "titel" (did you mean "title"?)'])


if __name__ == "__main__":
    unittest.main(verbosity=1)
