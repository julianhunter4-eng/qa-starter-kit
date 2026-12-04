# First 30 days on a new product: set the testing baseline

Goal by day 30: an agreed test strategy, a smoke suite running on every pull request, a nightly regression run, and a list of the biggest gaps with owners.

## Days 1–5: learn and check the rules

- Read the employer's AI, data and source-control policy before connecting this kit or any agent to their instance, repos or tickets.
- Get access: a sub-production instance, the repo, the backlog, the CI system.
- Learn the product: its scoped apps, key tables, roles, integrations, and who uses it.
- Inventory what exists: ATF tests and suites (count, last run, pass rate, flaky ones), manual test cases, Instance Scan results, recent customer defects.

## Days 6–15: baseline

- Write the test strategy on one page: what we test, at which level (ATF form, ATF server, REST, manual), and what "good" means.
- Map stories and acceptance criteria to tests. List features with no coverage, ranked by customer impact.
- Run the existing suite and the Instance Scan suites (including the ATF Health Check suites). Record the starting numbers.
- Agree naming, impersonation roles and test-data rules with the team (see CLAUDE.md).

## Days 16–25: first automation that runs itself

- Pick the 5–10 highest-value server-side tests for a smoke suite and wire it to every PR (`ci/atf-suite.yml`).
- Schedule the full regression nightly, with a runner for form tests.
- Turn the last few customer defects into tests.
- Add an update-set or app scan before promotion, gating on new Critical and High findings.

## Days 26–30: report and plan

- Share the baseline: coverage by feature, pass rate, run time, flaky tests, scan findings.
- Propose the next quarter: gaps to close, upgrade testing on each supported release, and how agent-written tests are reviewed.

## Ongoing habits

- Every defect becomes a test, added with or before the fix.
- Flaky tests get fixed or quarantined within a week, never ignored.
- Before each upgrade: full regression on sub-production, review skipped records, report risk before production.
