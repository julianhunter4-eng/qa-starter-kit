# First 30 days on a new product: set the testing baseline

Goal by day 30: an agreed test strategy, a smoke suite running on every pull request, a nightly regression run, and a list of the biggest gaps with owners. The plan is the same on any platform; ServiceNow and Playwright examples are in brackets.

## Days 1–5: learn and check the rules

- Read the employer's AI, data and source-control policy before connecting this kit or any agent to their systems, repos or tickets.
- Get access: a non-production environment (a sub-production instance, a staging site), the repo, the backlog, the CI system.
- Learn the product: its main parts and data (on ServiceNow, scoped apps and key tables), roles, integrations, and who uses it.
- Inventory what exists: automated tests and suites (count, last run, pass rate, flaky ones), manual test cases, scan results (on ServiceNow, Instance Scan), recent customer defects.

## Days 6–15: baseline

- Write the test strategy (`docs/test-strategy-template.md` for one area, `templates/test-strategy.md` for the whole product): what we test, at which layer (UI, API, server, manual; on ServiceNow, ATF form and ATF server), and what "good" means.
- Map stories and acceptance criteria to tests. List features with no coverage, ranked by customer impact.
- Run the existing suite and any quality scans (on ServiceNow, the Instance Scan suites, including the ATF Health Check suites). Record the starting numbers.
- Agree naming, test users and roles, and test-data rules with the team (see CLAUDE.md).

## Days 16–25: first automation that runs itself

- Pick the 5–10 highest-value fast tests for a smoke suite and wire it to every PR (`ci/atf-suite.yml` for ATF server tests; `templates/playwright/workflows/pr-smoke.yml` for Playwright).
- Schedule the full regression nightly (on ServiceNow, with a runner for form tests; on Playwright, `nightly-full.yml` across browsers).
- Turn the last few customer defects into tests.
- Add a scan or static check before promotion, gating on new Critical and High findings (on ServiceNow, an update-set or app scan).

## Days 26–30: report and plan

- Share the baseline: coverage by feature, pass rate, run time, flaky tests, scan findings (`skills/release-report/` for the format).
- Propose the next quarter: gaps to close, regression on each supported platform release or browser, and how agent-written tests are reviewed (`skills/test-review/`).

## Ongoing habits

- Every defect becomes a test, added with or before the fix.
- Flaky tests get fixed or quarantined within a week, never ignored.
- Before each platform upgrade or major dependency change: full regression on a non-production environment, review what the upgrade skipped or changed (on ServiceNow, skipped records), and report risk before production.
