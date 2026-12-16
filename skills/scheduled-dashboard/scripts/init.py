#!/usr/bin/env python3
"""Add an auto-updating dashboard to a repository: a data step, a spec and a scheduled workflow.

    python3 init.py --target path/to/your-repo [--dir dashboard] [--host github|cloudflare]
                    [--lang en|vi] [--cron "17 0 * * *"] [--tz UTC] [--branch main] [--ref main]
                    [--project my-dashboard] [--no-insights] [--summary-day mon] [--no-schedule] [--force]

Writes, inside --target:
  <dir>/spec.json                  the dashboard (product chart spec 1.0, data from data/*.json)
  <dir>/fetch.py                   the data step; ships with sample numbers, replace load_daily()
  <dir>/.gitignore                 keeps data/ out of git (the workflow makes it on every run)
  .github/workflows/<dir>.yml      the schedule: fetch, build, publish

Nothing is sent anywhere: commit and push the files, then follow the setup steps printed at the end.
Existing files are left alone unless --force is given. Only the Python standard library is used.
"""
import argparse, pathlib, re, sys

HERE = pathlib.Path(__file__).resolve().parent
TEMPLATES = HERE.parent / "templates"


def workflow_text(host, dirname, file, cron, tz, branch, ref, project, insights, summary_day, schedule=True):
    args = []
    if insights:
        args += ["--insights", "--summary-day", summary_day]
    args += ["--max-age-days", "3"]
    text = (TEMPLATES / f"{host}-pages.yml").read_text(encoding="utf-8")
    for key, val in {"DIR": dirname, "FILE": file, "CRON": cron, "TZ": tz, "BRANCH": branch, "REF": ref,
                     "PROJECT": project, "REFRESH_ARGS": " ".join(args)}.items():
        text = text.replace(f"@@{key}@@", val)
    if not schedule:
        before = text
        text = re.sub(r"  schedule:\n    - cron: [^\n]*\n", "", text)
        text = text.replace("# On a schedule this workflow runs", "# When started (Run workflow, or a push) this workflow runs")
        if text == before:
            raise SystemExit("could not remove the schedule from the template")
    left = re.findall(r"@@[A-Z_]+@@", text)
    if left:
        raise SystemExit(f"template placeholders left: {left}")
    return text


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    ap.add_argument("--target", default=".", help="the repository folder (default: current folder)")
    ap.add_argument("--dir", default="dashboard", help="folder for the dashboard inside the repository (default dashboard)")
    ap.add_argument("--host", choices=["github", "cloudflare"], default="github", help="where the page is published (default github)")
    ap.add_argument("--lang", choices=["en", "vi"], default="en", help="language of the starter dashboard (default en)")
    ap.add_argument("--cron", default="17 0 * * *", help="schedule in UTC, cron format (default daily at 00:17 UTC)")
    ap.add_argument("--tz", default="UTC", help="time zone for dates and the 'Updated' line, e.g. Asia/Ho_Chi_Minh (default UTC)")
    ap.add_argument("--branch", default="main", help="branch whose pushes rebuild the page (default main)")
    ap.add_argument("--ref", default="main", help="product-chart-skill version: a branch, tag or commit SHA (default main)")
    ap.add_argument("--project", help="Cloudflare Pages project name (default: <dir>, made safe)")
    ap.add_argument("--no-insights", action="store_true", help="leave out the 'What changed and why' card and the weekly summary")
    ap.add_argument("--summary-day", default="mon", help="weekday for the summary: mon..sun, daily or never (default mon)")
    ap.add_argument("--no-schedule", action="store_true", help="no daily run: rebuild only on a push or the Run workflow button")
    ap.add_argument("--force", action="store_true", help="overwrite files that already exist")
    a = ap.parse_args(argv)

    dirname = a.dir.strip("/").strip()
    if not dirname or dirname.startswith(".") or not re.fullmatch(r"[A-Za-z0-9._/-]+", dirname):
        raise SystemExit("--dir must be a plain folder name such as dashboard or reports/weekly")
    if len(a.cron.split()) != 5:
        raise SystemExit("--cron needs 5 fields, for example \"17 0 * * *\"")
    if a.summary_day not in ("mon", "tue", "wed", "thu", "fri", "sat", "sun", "daily", "never"):
        raise SystemExit("--summary-day must be mon..sun, daily or never")
    project = a.project or re.sub(r"[^a-z0-9-]+", "-", dirname.lower()).strip("-") or "dashboard"
    file = re.sub(r"[^A-Za-z0-9-]+", "-", dirname).strip("-") + ".yml"

    target = pathlib.Path(a.target).resolve()
    if not target.is_dir():
        raise SystemExit(f"{target} is not a folder")
    dash = target / dirname
    wf = target / ".github" / "workflows" / file
    plan = {
        dash / "spec.json": (TEMPLATES / ("spec.vi.json" if a.lang == "vi" else "spec.json")).read_text(encoding="utf-8"),
        dash / "fetch.py": (TEMPLATES / "fetch.py").read_text(encoding="utf-8"),
        dash / ".gitignore": "# made by the data step on every run\ndata/\n",
        wf: workflow_text(a.host, dirname, file, a.cron, a.tz, a.branch, a.ref, project, not a.no_insights, a.summary_day, not a.no_schedule),
    }
    exists = [p for p in plan if p.exists()]
    if exists and not a.force:
        raise SystemExit("these files exist already (use --force to overwrite):\n  " + "\n  ".join(str(p.relative_to(target)) for p in exists))
    for path, text in plan.items():
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(text, encoding="utf-8")
        print(f"wrote {path.relative_to(target)}")

    print(f"""
Next steps:
1. Try it here:  cd {dirname} && python fetch.py && python {HERE / 'refresh.py'} spec.json --out _site
   then open {dirname}/_site/index.html. (_site/ is not needed in git.)
2. Replace load_daily() in {dirname}/fetch.py with your own query. Put passwords and tokens in
   repository secrets and pass them in the "Fetch data" step of .github/workflows/{file}.
3. Commit and push {dirname}/ and .github/workflows/{file}.""")
    if a.host == "github":
        print("""4. On GitHub: Settings > Pages > Build and deployment > Source: GitHub Actions.
   GitHub Pages sites are public. Use --host cloudflare with Cloudflare Access for private numbers.
5. Actions tab > Dashboard > Run workflow. The page address is shown on the run.""")
    else:
        print(f"""4. On GitHub: add the secrets CLOUDFLARE_API_TOKEN (permission "Cloudflare Pages: Edit") and
   CLOUDFLARE_ACCOUNT_ID. The first run creates the Pages project "{project}".
5. Actions tab > Dashboard > Run workflow. The page is at https://{project}.pages.dev unless the name was taken.""")
    print("6. In a public repository GitHub pauses schedules after 60 days without commits; Actions shows a button to turn them back on.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
