# Test strategy: SecureOps (scoped app) — filled example

A filled-in copy of `test-strategy.md` for a made-up product, to show the depth to aim for. SecureOps, every name and every number here are invented.

| | |
|---|---|
| Product | SecureOps 3.x, certified scoped app on the ServiceNow Store; two releases a year |
| Owner | QA lead |
| Agreed with | Tech lead, product owner |
| Last reviewed | 10 Jan 2027 |

## 1. Scope

- **In scope:** alert triage, incident and case management, visitor badges, the access-control integration, dashboards; the two ServiceNow releases we support.
- **Out of scope:** the partner's access-control hardware (vendor-tested); customers' own configuration (covered by the upgrade runbook, not this suite).

## 2. Risks that drive the testing

| Risk | Impact | Where we test it |
|---|---|---|
| A security rule bypassed through the API or an import | High | Server and API tests on every PR |
| Platform upgrade breaks forms or rules | High | Full regression on both supported releases before each upgrade |
| Integration drops door events | High | Integration tests against the vendor's test mode, nightly |
| Store certification fails on scan findings | Medium | Instance Scan before every release |

## 3. Test levels and types

| Level or type | What it proves | Who | Tool | When |
|---|---|---|---|---|
| Server rules | Rules hold whatever the entry point | QA | ATF server steps | Every PR |
| Forms and workspace | What agents see and click | QA | ATF form steps, Client Test Runner | Smoke on PR, full nightly |
| Integration | Door events and alerts flow both ways | QA | ATF REST steps, vendor test mode | Nightly |
| Regression | Nothing that worked broke | QA | Full ATF suite | Nightly, before release, after each upgrade |
| UAT | It fits how security teams work | Customer advisory users, QA supports | Scripted scenarios | Two weeks before each release |
| Accessibility | New screens work with keyboard and screen readers | QA | Manual WCAG 2.2 AA checks | Each release |
| Performance | Fast enough at expected volume | — | Not covered yet | Owner: tech lead, by Q3 (see section 2) |

## 4. Automation approach

- Most rules tested at the server level; a smaller set of form tests for agent journeys; manual for exploratory and visual checks.
- **PR gate:** the story's own tests (Current release suite) plus a smoke set of 25 server tests and 5 form tests, under 10 minutes, a required GitHub check on every PR.
- **Full regression:** nightly on `main`, before each release, and on both supported ServiceNow releases before an upgrade.
- Every new test creates its own data, impersonates a realistic role, is seen failing once, and passes `test-review` before it counts.
- AI-generated tests and data are reviewed like any other code. No customer data in AI tools.

## 5. Environments and test data

| Environment | Used for | Refreshed | Notes |
|---|---|---|---|
| Dev | Building fixes and tests | On demand | Branch applied from GitHub |
| Test | CI runs only | Rebuilt each release | Never edited by hand |
| UAT | UAT, release candidate | Each release | Customer advisory users |

- **Test data:** synthetic only, from seed scripts in the repo, or created by the tests.
- **Accounts and secrets:** a CI service account with roles through a group; secrets in GitHub, never in code or reports.

## 6. Traceability

Jira story → ACs → ATF tests named `SO Test - <rule> - <Form or Server>` → suite results → defects linked to the test that found them. Plans come from `story-to-test-plan` or `atf-from-story`.

## 7. Entry and exit criteria

| Gate | Entry | Exit |
|---|---|---|
| Story done | ACs agreed and testable | Every AC has passing positive and negative tests; no open High defects on the story |
| Pull request | Branch builds on dev | Story tests and smoke set green (required check) |
| Release | Code freeze; release build on test | Release report signed: no open Critical, every must-have AC covered on the release build, Instance Scan clean |

## 8. Defects

- **Severity:** Critical = security bypass or data loss; High = a core flow blocked with no workaround; Medium = a workaround exists; Low = cosmetic.
- **Triage:** twice a week, QA lead and tech lead; product vs test defect decided first (`defect-writer`).
- **Every customer defect becomes a regression test** before it's closed.

## 9. Reporting

- **Per PR:** the smoke check with its results attached.
- **Per release:** release report at each gate (`release-report`).
- **Monthly trends:** flaky tests, suite run time, escaped defects.

## 10. Keeping it healthy

- Flaky tests are quarantined out of the gate and fixed or removed within 10 working days.
- Nightly Instance Scan on the ATF tests themselves; `test-review` on every new test.
- This page is reviewed each release.

---

**Reading it:** almost every line is a decision someone could challenge, which is the point. "Performance: not covered yet, owner tech lead, by Q3" is more useful than pretending it's covered.
