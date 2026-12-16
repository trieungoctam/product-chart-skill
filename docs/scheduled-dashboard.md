# Auto-updating dashboard

Turn a product-chart-skill dashboard into a page that refreshes itself every day, in your own
GitHub repository. GitHub Actions runs the schedule and GitHub Pages or Cloudflare Pages serves
the page. There is no server to run and no service of ours in between.

```
every day (GitHub Actions) -> your data step writes data/*.json -> one HTML page -> GitHub Pages or Cloudflare Pages
```

What you get:

- One page with your charts, "Updated <time>" under the title, readable on a phone.
- A "What changed and why" card at the top (from the metric-insights skill): unusual days, big
  changes and the metric that caused them.
- A weekly summary of those findings on the run's page, which you can also have posted as a GitHub issue.
- A run that fails instead of publishing old numbers when your data stops arriving.

Live demo: [trieungoctam.github.io/product-chart-skill](https://trieungoctam.github.io/product-chart-skill/), built
from [`examples/scheduled-dashboard`](../examples/scheduled-dashboard/spec.json) with sample data. Since its data is sample data,
it is made with `--no-schedule` and rebuilds only when the example changes.

## Set it up with your agent

Paste this into Claude Code, Codex, Cursor or another agent, in your repository, and fill in the brackets:

```text
Set up an auto-updating dashboard in this repository with the scheduled-dashboard skill from
https://github.com/trieungoctam/product-chart-skill (MIT). If the skills are not installed, install
them by following the Install section of that README first.
- Publish on: [GitHub Pages (public) | Cloudflare Pages (can be private)]
- My data comes from: [a Postgres table / BigQuery / an analytics API / a CSV], [table or endpoint]
- The metrics and questions I care about: [...]
- Time zone: [Asia/Ho_Chi_Minh], language: [en | vi], refresh: [every day at 7:00]
Keep passwords and tokens out of the files: tell me which repository secrets to add. Build the page
locally and show me that every chart draws. Then list the settings I have to change on GitHub or
Cloudflare. Do not change them yourself.
```

The agent writes `dashboard/spec.json`, `dashboard/fetch.py` and `.github/workflows/dashboard.yml`,
changes the data step to read your source, and builds the page once on your computer.

## Set it up by hand

You need Python 3.9 or newer and git.

1. Get the pack and write the starter files into your repository:

   ```bash
   git clone --depth 1 https://github.com/trieungoctam/product-chart-skill.git /tmp/pcs
   cd path/to/your-repo
   python3 /tmp/pcs/skills/scheduled-dashboard/scripts/init.py --tz Asia/Ho_Chi_Minh
   ```

   Add `--host cloudflare --project my-dashboard` for Cloudflare Pages, `--lang vi` for Vietnamese,
   `--cron "0 23 * * *"` for another time (cron in UTC; 23:00 UTC is 6:00 in Vietnam),
   `--no-schedule` to rebuild only on a push or the Run workflow button.

2. Try it. The starter data step makes sample numbers, so this works before anything is connected:

   ```bash
   cd dashboard
   python3 fetch.py
   python3 /tmp/pcs/skills/scheduled-dashboard/scripts/refresh.py spec.json --out _site --insights
   ```

   Open `dashboard/_site/index.html`.

3. Connect your data: replace `load_daily()` in `dashboard/fetch.py` with your query. The
   [skill](../skills/scheduled-dashboard/SKILL.md#data-step-recipes) has recipes for Postgres,
   BigQuery, an HTTP API and a CSV. Put passwords and tokens in repository secrets
   (Settings > Secrets and variables > Actions) and pass them in the "Fetch data" step of the workflow.

4. Commit and push `dashboard/` and `.github/workflows/dashboard.yml`.

5. Turn on publishing:
   - GitHub Pages: Settings > Pages > Build and deployment > Source: **GitHub Actions**.
   - Cloudflare Pages: add the secrets `CLOUDFLARE_API_TOKEN` (an API token with the permission
     "Cloudflare Pages: Edit") and `CLOUDFLARE_ACCOUNT_ID`. The first run creates the project.

6. Actions tab > **Dashboard** > **Run workflow**. When it finishes, the page address is on the run
   (`https://<user>.github.io/<repo>/` or `https://<project>.pages.dev`). From then on it runs by itself.

Until step 5 is done, every run still builds the page and attaches it to the run as a download.

## Who can see it

The page carries all its numbers inside it. Anyone who can open the page can read them.

- GitHub Pages sites are public, even from a private repository (only GitHub Enterprise Cloud has
  private Pages). Use it for public or sample data.
- For business numbers, use Cloudflare Pages and put the project behind Cloudflare Access, which
  asks people to sign in (for example with their work email) before they see it.

## Cost

- GitHub Actions is free for public repositories. Private repositories use the account's monthly
  Actions minutes; one run of the starter dashboard takes about a minute.
- GitHub Pages and the free plan of Cloudflare Pages cost nothing for a page like this.

## When something goes wrong

- **The run fails at "Build the page" with "data is older than allowed"**: your data step returned
  old rows. The last good page stays online. Fix the query, then press Run workflow.
- **The run fails with "spec does not match"**: the message names the chart and field. Fix
  `spec.json` or the data step.
- **The run says "Page built, not published"**: step 5 is not done yet.
- **The schedule stopped**: in a public repository GitHub pauses schedules after 60 days without
  commits. Open the Actions tab and turn the workflow back on.
- **Runs start late**: GitHub can start scheduled runs some minutes after the set time.
