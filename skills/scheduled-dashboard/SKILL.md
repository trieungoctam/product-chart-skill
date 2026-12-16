---
name: scheduled-dashboard
description: Set up a dashboard that rebuilds itself on a schedule in the user's own GitHub repository and publishes as a static page on GitHub Pages or Cloudflare Pages, with no server to run. A data step the user owns (a query, an API call, a CSV) writes chart data, the product-charts runtime builds one HTML page, and metric-insights can add a "What changed and why" card and a weekly summary. Use when a PM wants a dashboard that updates every day or week, a live link to share, or a scheduled metrics report.
---

# scheduled-dashboard

This skill turns a dashboard spec into a page that refreshes itself. Everything runs in the user's
own accounts: GitHub Actions runs the schedule, GitHub Pages or Cloudflare Pages serves the page.
The pack ships no server and no data connector. The user's data step (a short script you write with
them) fetches the numbers; this skill draws and publishes them.

```
schedule (GitHub Actions) -> fetch.py writes data/*.json -> refresh.py builds index.html -> Pages
```

Files in this skill:

- `scripts/init.py`: writes the starter files into a repository (spec, data step, workflow).
- `scripts/refresh.py`: the build step the workflow runs. Checks the spec, stops on stale data,
  adds the "Updated" time, adds the insights card, writes `index.html`, `status.json` and the
  weekly `summary.md`.
- `templates/github-pages.yml`, `templates/cloudflare-pages.yml`: the workflows.
- `templates/fetch.py`: a data step that makes sample numbers, to be replaced by a real query.
- `templates/spec.json`, `templates/spec.vi.json`: the starter dashboard in English and Vietnamese.

It needs the `product-charts` and `metric-insights` skills next to it (`../product-charts`,
`../metric-insights`). The workflow downloads them itself, so the user's repository holds only
their dashboard folder and one workflow file.

## Workflow

1. **Ask where the page should live, if they have not said.**
   - GitHub Pages: nothing to sign up for, but the page is public on the internet, even when the
     repository is private (except on GitHub Enterprise Cloud with private Pages).
   - Cloudflare Pages: needs a Cloudflare account and two repository secrets. Can be made private
     with Cloudflare Access.
   Real business numbers usually belong on Cloudflare with Access, or in a private place. Say this
   plainly before you pick GitHub Pages for real data.

2. **Write the starter files** from the root of their repository:

   ```bash
   python3 <skills>/scheduled-dashboard/scripts/init.py --target . --dir dashboard \
       --host github --lang en --tz Asia/Ho_Chi_Minh
   ```

   Options: `--host cloudflare --project <name>`, `--lang vi`, `--cron "17 0 * * *"` (UTC),
   `--summary-day mon|...|daily|never`, `--no-insights`, `--ref <commit>` to pin the pack version,
   `--branch <name>` when the default branch is not `main`, `--no-schedule` to rebuild only on a push or
   the Run workflow button (for a demo on sample data). It refuses to overwrite files unless
   `--force`.

3. **Write the data step.** Replace `load_daily()` in `dashboard/fetch.py`, or rewrite the file,
   so it writes every `data_file` named in `spec.json`. Each file holds one chart's data in the shape
   listed in `../product-charts/references/chart-catalog.md` (and `spec/v1/charts.md` in the repo).
   Rules:
   - Read secrets from environment variables. Add them to the workflow's "Fetch data" step as
     `NAME: ${{ secrets.NAME }}` and ask the user to add the secret in GitHub. Never write a
     password, token or connection string in a file.
   - Return finished days only (up to yesterday in their time zone), so a half day never looks
     like a drop.
   - Keep `previous` values (previous period) where the chart takes them: the cards, the funnel,
     the table and the metric tree use them for change and for the insights card.
   - If the step needs a package (a database driver, an SDK), add `pip install <name>` to the
     workflow before "Fetch data" and tell the user which package it is.
   Recipes are below.

4. **Change the spec to their questions.** Edit titles, questions and charts in `dashboard/spec.json`
   with the `product-charts` skill. Keep `specVersion` and `$schema`.

5. **Build it locally** before pushing:

   ```bash
   cd dashboard && python3 fetch.py && \
   python3 <skills>/scheduled-dashboard/scripts/refresh.py spec.json --out _site --insights --summary-day daily
   ```

   Open `_site/index.html` and check every chart drew. `refresh.py` lists any spec problem and
   writes nothing.

6. **Hand over.** Commit `dashboard/` and `.github/workflows/dashboard.yml` if the user asked you
   to. Then tell them the steps that are theirs, in their words:
   - GitHub Pages: Settings > Pages > Build and deployment > Source: GitHub Actions.
   - Cloudflare: add the `CLOUDFLARE_API_TOKEN` (permission "Cloudflare Pages: Edit") and
     `CLOUDFLARE_ACCOUNT_ID` secrets. The first run creates the Pages project.
   - Any secret the data step reads.
   - Actions tab > Dashboard > Run workflow for the first run. After that it runs on the schedule.
   Until the publish step is set up, each run still builds the page and attaches it to the run.

## Data step recipes

Postgres (add `pip install "psycopg[binary]"` to the workflow and a `DATABASE_URL` secret):

```python
import os, psycopg
def load_daily():
    with psycopg.connect(os.environ["DATABASE_URL"]) as conn:
        cur = conn.execute("""
            select day::date, active_users, signups, trials, new_buyers, returning_buyers, revenue
            from analytics.daily_metrics
            where day >= current_date - 56 and day < current_date order by day""")
        return [dict(zip([c.name for c in cur.description], row)) for row in cur]
```

BigQuery (add `pip install google-cloud-bigquery`, and use Workload Identity Federation with
`google-github-actions/auth` rather than a key file when the user can):

```python
from google.cloud import bigquery
rows = [dict(r) for r in bigquery.Client().query(SQL).result()]
```

An HTTP API (an analytics tool's export or query API, your own backend):

```python
import json, os, urllib.request
req = urllib.request.Request("https://api.example.com/v1/metrics/daily?days=56",
                             headers={"Authorization": f"Bearer {os.environ['ANALYTICS_API_TOKEN']}"})
rows = json.load(urllib.request.urlopen(req, timeout=60))
```

A CSV that someone exports by hand: commit it next to `fetch.py` and read it with `csv.DictReader`.
The page then changes only when the file does, so say that to the user.

Return rows with the fields that `charts()` in the template reads, or change `charts()` to fit your
columns: it turns the rows into each chart's data (cards, line, funnel, table, metric tree).

## Weekly summary

With `--insights` (on by default from `init.py`), every build puts the metric-insights card at the
top. On the `--summary-day` weekday, `refresh.py` also writes the findings as Markdown to
`_site/summary.md` and to the run's summary page, and sets the step output `summary=true`. The
workflows have a commented step that posts it as a GitHub issue (it needs `issues: write`), which
sends the user a notification. Another place (a chat webhook, an email) can read the same file;
add that only when the user asks, with the webhook address in a secret.

## Safety and limits

- The page holds all its data inside it. Anyone who can open the page can read every number.
- `--max-age-days 3` (set by `init.py`) fails the run when the newest date in the data is more than
  3 days old, so a broken query does not publish yesterday's page as today's. The last good page
  stays online, and GitHub emails the repository owner about the failed run.
- GitHub can start scheduled runs some minutes late, and in a public repository it pauses
  schedules after 60 days without commits (the Actions tab has a button to turn them back on).
- The schedule always runs on GitHub Actions. Cloudflare only serves the page.
- Do not create Cloudflare resources, GitHub secrets or settings for the user unless they ask:
  give them the steps.
