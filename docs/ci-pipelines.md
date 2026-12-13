# CI pipelines: Playwright and ATF in GitHub Actions

A plain-language overview of how tests run in CI, with short examples. Placeholders look like `<this>`: never put a real instance URL, user name, sys_id or password in a workflow or doc.

Deeper guides in this kit:
- `docs/playwright-setup.md`: writing Playwright tests and their workflows.
- `docs/atf-pipeline-setup.md` and `ci/atf-suite.yml`: the full ATF pipeline and a ready workflow template.
- `docs/test-gates.md`: what runs on a pull request vs nightly.

---

## Playwright in CI (GitHub Actions)

### Workflow basics

A workflow is a YAML file in `.github/workflows/`. It has three parts:

- **`on`**: when it runs. `pull_request` (every PR), `push` to `main` (every merge), `workflow_dispatch` (a Run workflow button in the Actions tab).
- **`jobs`**: one or more jobs. Each job gets its own machine, set by **`runs-on`** (for example `ubuntu-latest`).
- **`steps`**: the job's to-do list, run in order. A step either **`uses`** a ready-made action someone published (checkout, setup-node) or **`run`s** a shell command you write.

```yaml
name: Playwright tests
on:
  pull_request:
  push:
    branches: [main]
  workflow_dispatch:

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4          # "uses": a published action
      - run: npm ci                        # "run": your own command
```

### The steps, in order

```yaml
    steps:
      - uses: actions/checkout@v4          # 1. the PR's code
      - uses: actions/setup-node@v4        # 2. Node, with npm's download cache
        with:
          node-version: lts/*
          cache: npm
      - run: npm ci                        # 3. exact versions from package-lock.json
      - run: npx playwright install --with-deps   # 4. browsers and their system libraries
      - run: npx playwright test           # 5. the tests
      - uses: actions/upload-artifact@v4   # 6. the HTML report
        if: ${{ !cancelled() }}            #    even when tests failed: that's when you need it
        with:
          name: playwright-report
          path: playwright-report/
          retention-days: 14
```

Without `if: ${{ !cancelled() }}`, a failed test step stops the job and the report is never uploaded, so you lose the evidence exactly when you need it.

### The runner starts empty

Every run is a fresh virtual machine. It has your repo's committed files and nothing else:

- **No `.env`.** It's git-ignored, so it never reaches the runner.
- **No saved login.** `playwright/.auth/` files are git-ignored too.
- **Anything secret comes from GitHub secrets** (Settings > Secrets and variables > Actions), passed in as environment variables:

```yaml
      - run: npx playwright test
        env:
          APP_USER: ${{ secrets.APP_USER }}
          APP_PASSWORD: ${{ secrets.APP_PASSWORD }}
```

GitHub masks secret values in the log. Tests that need a login nobody can provide in CI (for example a hand-typed login) stay out of the CI run.

### Retries and flaky tests

A common config:

```ts
retries: process.env.CI ? 2 : 0,
```

`retries: 2` means up to **3 tries per test, per browser**. The report then labels each test:

- **passed**: first try.
- **flaky**: failed, then passed on a retry.
- **failed**: failed every try.

A flaky test is a bug in the test (or a real timing bug in the app), not a pass. Retries keep one bad test from blocking every PR, but they hide the problem if nobody looks. Fix it: usually a fixed wait (`waitForTimeout`) instead of waiting for the result (`await expect(locator).toHaveText(...)`), or shared test data. See `docs/test-authoring.md`.

### Reading a red run

1. On the PR, find the red check and click **Details**.
2. Open the failed step's **log**: the test name and the `Expected` / `Received` lines are usually enough.
3. For more, go to the run's **Summary** page, download the **`playwright-report`** artifact, unzip it, and run `npx playwright show-report <folder>`.
4. Open the failing test: read the **failing step**, **expected vs received**, and the **trace** (on the retry tab). The trace shows each action with before and after snapshots, the network and the console.
5. Decide: product defect or test defect (see the triage rule below).

---

## ATF in CI

### Where the tests actually run

ATF runs **on the ServiceNow instance**, not on the GitHub runner. The runner only:

1. starts the suite,
2. waits for it to finish,
3. reads the result and passes or fails the check.

Form (client) steps also need a Client Test Runner open in a browser on the instance. A CI suite usually holds server-side tests, which don't.

### The CI/CD API calls

All under `/api/sn_cicd` on the instance:

| Call | What it does |
|---|---|
| `POST /api/sn_cicd/testsuite/run?test_suite_sys_id=<suite sys_id>` | Starts the suite. Returns a progress id. |
| `GET /api/sn_cicd/progress/<progress id>` | Polled until done. `status`: **0** pending, **1** running, **2** success, **3** failed, **4** canceled. |
| `GET /api/sn_cicd/testsuite/results/<results id>` | Pass, fail and skip counts for the summary. |

```bash
# start
curl -sS -f -u "$U:$PW" -X POST -H 'Accept: application/json' \
  "$SN/api/sn_cicd/testsuite/run?test_suite_sys_id=$SUITE_SYS_ID"

# poll every 10 s until status is 2 or more
curl -sS -f -u "$U:$PW" -H 'Accept: application/json' "$SN/api/sn_cicd/progress/$PROGRESS_ID"
```

The full loop with timeouts is in `ci/atf-suite.yml`.

### Who logs in

- **A web-service-only integration user** (it can call APIs but can't sign in to the UI), with the CI/CD role (`sn_cicd.sys_ci_automation`) and an ATF role (`atf_test_designer`). Better through a group than direct role assignments: Instance Scan flags direct ones.
- **Its credentials live in GitHub secrets**: instance URL, user and password, for example `SN_INSTANCE_URL`, `SN_CI_USER`, `SN_CI_PASSWORD`. A person types the password into GitHub; it's never committed.
- **The integration user is not the test user.** It only starts the suite. Inside ATF, each test impersonates a realistic role (for example an itil user), so it tests what real users can and can't do.

### Pass or fail the job

Fail the job unless the final status is **success**. Anything else (failed, canceled, timed out) is red.

ATF has no HTML report to upload, so write a **job summary** instead: a small table and a link to the suite result on the instance, where the step-by-step results and screenshots live.

```bash
{
  echo "| Suite | Status | Passed | Failed | Skipped |"
  echo "|---|---|---|---|---|"
  echo "| $SUITE_NAME | $STATUS | $PASSED | $FAILED | $SKIPPED |"
  echo
  echo "[Open the suite result on the instance]($SN/sys_atf_test_suite_result.do?sys_id=$RESULT_ID)"
} >> "$GITHUB_STEP_SUMMARY"

[ "$STATUS" = "success" ] || { echo "::error::ATF suite $STATUS"; exit 1; }
```

### Queue runs on a shared instance

Two PRs at once would run two suites on the same instance, and their test data can collide. Make them wait in line:

```yaml
concurrency:
  group: atf-<instance name>
  cancel-in-progress: false     # queue, don't cancel
```

For Playwright the opposite is usual (`cancel-in-progress: true`), because each run has its own machine.

### ATF tests the instance, not the PR

ATF checks whatever is on the instance **right now**. A PR's changed files only matter if the pipeline loads them first (for example `POST /api/sn_cicd/sc/apply_changes` for an app in source control). Otherwise:

- a green check means the instance passed, not that the PR's changes are correct,
- a fix that's only in the PR won't turn the check green.

Say in the PR which one your pipeline does.

---

## Only run ATF when it matters

An ATF suite takes minutes and ties up the shared instance. A docs-only PR shouldn't trigger it.

### Use a "changes" job and a job-level `if:`

```yaml
permissions:
  contents: read
  pull-requests: read            # paths-filter reads the PR's changed files

jobs:
  changes:
    runs-on: ubuntu-latest
    outputs:
      atf: ${{ steps.filter.outputs.atf }}
    steps:
      - uses: actions/checkout@v4
      - uses: dorny/paths-filter@v3
        id: filter
        with:
          filters: |
            atf:
              - 'src/**'
              - 'atf/**'
              - '.github/workflows/atf-gate.yml'   # the workflow itself

  atf:
    needs: changes
    if: needs.changes.outputs.atf == 'true'
    runs-on: ubuntu-latest
    steps:
      - run: echo "start the suite here"
```

When nothing relevant changed, the `atf` job is **skipped**, and a skipped job counts as passing for a required check.

### Don't use `paths:` on the trigger for a required check

```yaml
on:
  pull_request:
    paths: ['src/**']     # don't do this for a required check
```

If no matching file changed, the workflow never starts, so the check never reports. Branch protection waits for it forever ("Expected — Waiting for status to be reported"), and the PR can't merge.

### Include the workflow file in the filter

If someone edits the pipeline itself, that PR should run the pipeline, to prove the change works.

---

## Triage rule

When a test goes red, ask one question:

> **"If I fixed the app, would this test pass with no test changes?"**

- **Yes**: product defect. File a bug; the test stays as it is.
- **No**: test defect. Fix the test (wrong expectation, wrong locator, setting a field the platform sets, shared data) and say why in the PR.
- **Not sure**: rerun once, compare with the last green run, check recent changes. See `playbook/debugging-a-failing-test.md`.

---

## Branch protection gotcha

A required check only blocks merges if branch protection (or a ruleset) is **actually enforced**.

- On **GitHub Free**, rulesets and branch protection **aren't enforced on private repos**. You can describe a rule, and GitHub may even save it, but merges aren't blocked.
- **Check, don't assume:** open a test PR with a failing check and confirm the Merge button is blocked. Or read it back: `gh api repos/<owner>/<repo>/branches/main/protection` (a 403 or 404 means nothing is enforced).
- Options: a paid plan, a public repo (only if it holds nothing private), or treat the check as advisory and say so in the release notes.
