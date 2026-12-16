#!/usr/bin/env python3
"""Check a dashboard spec against the product chart spec schema (references/spec.schema.json).

    python3 validate_spec.py spec.json            # prints problems, exit code 1 if any
    python3 validate_spec.py spec.json --json     # the problems as a JSON list

Data in "data_file" is loaded (relative to the spec file) and checked too. build_html.py runs the
same check before it writes anything. Only the Python standard library is used; it understands the
parts of JSON Schema 2020-12 that the spec schema uses.
"""
import difflib, json, pathlib, re, sys

HERE = pathlib.Path(__file__).resolve().parent
SCHEMA_PATH = HERE.parent / "references" / "spec.schema.json"
MAX_ERRORS = 25


def load_schema():
    return json.loads(SCHEMA_PATH.read_text(encoding="utf-8"))


def _type(v):
    if v is None:
        return "null"
    if isinstance(v, bool):
        return "boolean"
    if isinstance(v, int):
        return "integer"
    if isinstance(v, float):
        return "number" if v == v and v not in (float("inf"), float("-inf")) else "not-a-number"
    if isinstance(v, str):
        return "string"
    if isinstance(v, list):
        return "array"
    return "object"


def _type_ok(v, want):
    t = _type(v)
    return t in want or (t == "integer" and "number" in want)


def _same(a, b):
    num = (int, float)
    if isinstance(a, bool) or isinstance(b, bool):
        return isinstance(a, bool) and isinstance(b, bool) and a == b
    if isinstance(a, num) and isinstance(b, num):
        return a == b
    return type(a) is type(b) and a == b


def _fmt(p):
    return p or "spec"


class Checker:
    def __init__(self, schema):
        self.schema = schema
        self.defs = schema.get("$defs", {})

    def check(self, s, v, p, out, depth=0):
        if len(out) >= MAX_ERRORS or depth > 60 or s is None or s is True:
            return
        if s is False:
            out.append(f"{_fmt(p)}: not allowed")
            return
        if "$ref" in s:
            ref = s["$ref"]
            target = self.schema if ref == "#" else self.defs.get(ref.rsplit("/", 1)[-1])
            self.check(target, v, p, out, depth + 1)
        at = _fmt(p)
        if "enum" in s and not any(_same(v, e) for e in s["enum"]):
            shown = ", ".join(json.dumps(e, ensure_ascii=False) for e in s["enum"])
            near = difflib.get_close_matches(v, [e for e in s["enum"] if isinstance(e, str)], 1) if isinstance(v, str) else []
            if len(shown) > 160:
                shown = shown[:160] + "… (see the schema)"
            hint = f" (did you mean {json.dumps(near[0], ensure_ascii=False)}?)" if near else ""
            out.append(f"{at}: got {json.dumps(v, ensure_ascii=False)}{hint}; must be one of {shown}")
            return
        if "const" in s and not _same(v, s["const"]):
            out.append(f"{at}: must be {json.dumps(s['const'])}")
            return
        if "type" in s:
            want = s["type"] if isinstance(s["type"], list) else [s["type"]]
            if not _type_ok(v, want):
                got = _type(v)
                out.append(f"{at}: expected {' or '.join(want)}, got {'NaN' if got == 'not-a-number' else got}")
                return
        if "anyOf" in s and not any(not self._errs(x, v, p, depth) for x in s["anyOf"]):
            out.append(f"{at}: does not match any allowed form")
            return
        if "oneOf" in s and sum(1 for x in s["oneOf"] if not self._errs(x, v, p, depth)) != 1:
            out.append(f"{at}: must match exactly one allowed form")
            return
        if "not" in s and not self._errs(s["not"], v, p, depth):
            nr = s["not"].get("required")
            out.append(f"{at}: cannot have both {' and '.join(repr(k) for k in nr)}" if nr else f"{at}: has a form that is not allowed")
        if "if" in s:
            branch = s.get("then") if not self._errs(s["if"], v, p, depth) else s.get("else")
            if branch is not None:
                self.check(branch, v, p, out, depth + 1)
        for x in s.get("allOf", []):
            self.check(x, v, p, out, depth + 1)
        if isinstance(v, dict):
            for k in s.get("required", []):
                if k not in v:
                    out.append(f"{at}: missing \"{k}\"")
            props = s.get("properties", {})
            pats = s.get("patternProperties", {})
            for k, x in v.items():
                sub = f"{p}.{k}" if p else k
                matched = False
                if k in props:
                    self.check(props[k], x, sub, out, depth + 1)
                    matched = True
                for pat, ps in pats.items():
                    if re.search(pat, k):
                        self.check(ps, x, sub, out, depth + 1)
                        matched = True
                if not matched and "additionalProperties" in s:
                    ap = s["additionalProperties"]
                    if ap is False:
                        near = difflib.get_close_matches(k, list(props), 1)
                        hint = f" (did you mean \"{near[0]}\"?)" if near else ""
                        out.append(f"{at}: unknown field \"{k}\"{hint}")
                    else:
                        self.check(ap, x, sub, out, depth + 1)
        if isinstance(v, list):
            if "minItems" in s and len(v) < s["minItems"]:
                out.append(f"{at}: needs at least {s['minItems']} item(s)")
            if "maxItems" in s and len(v) > s["maxItems"]:
                out.append(f"{at}: allows at most {s['maxItems']} item(s)")
            if isinstance(s.get("items"), dict):
                for i, x in enumerate(v):
                    self.check(s["items"], x, f"{p}[{i}]", out, depth + 1)
            if "contains" in s and not any(not self._errs(s["contains"], x, p, depth) for x in v):
                need = s["contains"].get("required")
                out.append(f"{at}: needs an item with {', '.join(need)}" if need else f"{at}: needs a matching item")
        if isinstance(v, (int, float)) and not isinstance(v, bool):
            if "minimum" in s and v < s["minimum"]:
                out.append(f"{at}: must be at least {s['minimum']}")
            if "maximum" in s and v > s["maximum"]:
                out.append(f"{at}: must be at most {s['maximum']}")
        if isinstance(v, str):
            if "pattern" in s and not re.search(s["pattern"], v):
                out.append(f"{at}: \"{v}\" does not match the pattern {s['pattern']}")
            if "minLength" in s and len(v) < s["minLength"]:
                out.append(f"{at}: must have at least {s['minLength']} character(s)")

    def _errs(self, s, v, p, depth):
        o = []
        self.check(s, v, p, o, depth + 1)
        return o


def validate(spec, base=None, schema=None):
    """Return a list of problems (empty when the spec is valid). base: folder that data_file paths start from."""
    schema = schema or load_schema()
    c = Checker(schema)
    out = []
    c.check(schema, spec, "", out)
    if base is not None and isinstance(spec, dict) and isinstance(spec.get("charts"), list):
        for i, ch in enumerate(spec["charts"]):
            if not isinstance(ch, dict) or "data_file" not in ch or not isinstance(ch.get("data_file"), str):
                continue
            path = pathlib.Path(base) / ch["data_file"]
            where = f"charts[{i}].data_file"
            try:
                data = json.loads(path.read_text(encoding="utf-8"))
            except FileNotFoundError:
                out.append(f"{where}: file not found: {ch['data_file']}")
                continue
            except json.JSONDecodeError as e:
                out.append(f"{where}: not valid JSON ({e.msg}, line {e.lineno})")
                continue
            name = ch.get("chart")
            if f"data-{name}" in c.defs:
                c.check(c.defs[f"data-{name}"], data, f"charts[{i}].data", out)
    return out[:MAX_ERRORS]


def validate_data(chart, data, schema=None):
    """Check one chart's data. Returns a list of problems."""
    schema = schema or load_schema()
    c = Checker(schema)
    d = c.defs.get(f"data-{chart}")
    if d is None:
        return [f"unknown chart {chart!r}"]
    out = []
    c.check(d, data, "data", out)
    return out


def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    if len(args) != 1:
        sys.exit(__doc__)
    src = pathlib.Path(args[0])
    try:
        spec = json.loads(src.read_text(encoding="utf-8"))
    except json.JSONDecodeError as e:
        print(f"{src}: not valid JSON ({e.msg}, line {e.lineno})")
        sys.exit(1)
    errs = validate(spec, src.parent)
    if "--json" in sys.argv:
        print(json.dumps(errs, ensure_ascii=False, indent=1))
    elif errs:
        print(f"{src}: {len(errs)} problem(s)")
        for e in errs:
            print("  - " + e)
    else:
        print(f"{src}: valid (product chart spec {schema_version()})")
    sys.exit(1 if errs else 0)


def schema_version():
    return load_schema().get("title", "").rsplit(" ", 1)[-1]


if __name__ == "__main__":
    main()
