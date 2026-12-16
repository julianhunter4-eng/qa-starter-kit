# Test gates: what runs on a pull request, and what runs nightly

The framework for deciding which tests run when, in any tool. The ATF version is built in `docs/atf-pipeline-setup.md` (sections 3 and 9); the Playwright version is in `docs/playwright-setup.md`.

## The framework

```text
STORY'S PULL REQUEST (the gate: must be green to merge)
  ├─ the story's own tests: every AC, positive and negative  → does the new feature work?
  └─ smoke: critical paths across the product                → did this break the basics?
                │ merge
                ▼
MAIN (nightly, before every release, after every platform upgrade)
  └─ full regression: every test, every browser or runner,
     including each merged story's tests from then on        → does everything still work?
```

| | Story tests | Smoke | Full regression |
| --- | --- | --- | --- |
| **Question** | Does this new feature work as the ACs say? | Did this change break anything basic? | Does everything that worked before still work? |
| **Scope** | The changed area, deep: every AC, negatives, edge cases | The whole product, shallow: one happy path per critical area | The whole product, deep |
| **When** | On the story's PR | On every PR | Nightly, before release, after upgrades and clones |
| **Size** | As many as the story needs | 5–10% of the suite, under ~10 minutes | As large as it needs; hours is fine overnight |
| **Blocks a merge?** | Yes (required check) | Yes (required check) | No: it's the safety net and the release evidence |

## Why not full regression on every pull request, or after every merge

- **Speed:** once the full suite takes 30+ minutes, people batch changes and avoid CI. A fast gate keeps changes small.
- **Queueing:** with several merges a day, a full run per merge keeps CI busy all day and results arrive late. ATF runs tests one after another on an instance, so a full run can take hours.
- **Small suites are the exception:** while everything runs in a few minutes, run it all on every PR. Split it when it gets slow.

If full runs do start on merges, let only the latest one run (GitHub Actions). This is for tools where each run has its own machine; ATF runs share an instance, so they queue instead (`cancel-in-progress: false`, see `docs/atf-pipeline-setup.md`):

```yaml
concurrency:
  group: full-regression
  cancel-in-progress: true
```

## How the gate finds the story's tests

| Tool | How |
| --- | --- |
| ATF | A **Current release** suite inside the PR Gate suite holds the stories in flight. After the release, each story's suite moves under its area suite: it leaves the gate and keeps running nightly. |
| Playwright | Run smoke plus whatever the branch changed: `npx playwright test --grep @smoke`, then `npx playwright test --only-changed=origin/main` (the checkout needs `fetch-depth: 0` to compare against `main`). It picks whole test files, plus files that import a changed file. Or tag tests by area (`@checkout`) and run the story's area. Ready to copy: `templates/playwright/workflows/pr-smoke.yml` and `nightly-full.yml`, proven in a sandbox repo with branch protection. |

## What belongs in smoke

All must be yes (from the ATF guide's smoke-fit test, true in any tool):

1. It covers a path a key role uses every day.
2. If it broke, users or the release would stop.
3. It runs in seconds.
4. It has never failed without a real defect (no flaky tests on the gate).
5. It creates its own data.
6. It needs nothing that isn't always available (for ATF: server-side, or a runner that's always on).

## When the nightly regression goes red

The bad change is already on `main`, so treat it as urgent:

1. **Find the merge:** compare with the last green run; the merges in between are the suspects.
2. **Decide:** product defect, test defect, or not yet known (`defect-writer` skill). Quarantine a flaky test instead of ignoring it.
3. **Fix or revert** the change. Don't leave `main` red.
4. **Close the gap:** if the gate should have caught it, add a test to smoke or the story's suite, so it can't slip through again.

## Make the gate a gate

A check that doesn't block is advice. On `main`: require a pull request, require the gate's check by its job name (it appears only after it has run once), require branches to be up to date, and include administrators so nobody bypasses it. Renaming the job renames the check: update the required check in the same change, or pull requests wait forever for the old name.

## In one paragraph

"Every pull request has to pass the story's own tests and a smoke suite, so we know the new feature works and the basics still do. Full regression runs nightly and before every release, not on every merge, because with several merges a day it would queue up, and with ATF a full run can take hours. If the nightly breaks, we find the merge, fix or revert, and add a test to the gate so it can't slip through again."
