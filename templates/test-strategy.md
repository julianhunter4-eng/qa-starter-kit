# Test strategy: <product or app>

One page that sets the testing baseline for a product: what we test, how, and what "good enough to ship" means. Fill it in during the first weeks, agree it with the team, and revisit it each release. Prompts are in *italics*; replace them. A filled example is in `test-strategy-example.md`.

| | |
|---|---|
| Product | *Name, version or release family* |
| Owner | *QA lead* |
| Agreed with | *Tech lead, product owner* |
| Last reviewed | *Date* |

## 1. Scope

- **In scope:** *features, integrations, platforms and releases this covers.*
- **Out of scope:** *and why (owned by another team, vendor-tested, no test environment).*

## 2. Risks that drive the testing

*The few things that would hurt most if they broke. Test these first and deepest.*

| Risk | Impact | Where we test it |
|---|---|---|
| *e.g. a security rule bypassed through the API* | *High* | *API tests on every PR* |

## 3. Test levels and types

| Level or type | What it proves | Who | Tool | When |
|---|---|---|---|---|
| Unit | *Code logic* | *Developers* | | *Every commit* |
| API / server | *Rules hold whatever the entry point* | *QA* | *e.g. ATF server steps, Playwright request* | *Every PR* |
| UI | *What users see and click* | *QA* | *e.g. ATF form steps, Playwright* | *Smoke on PR, full nightly* |
| Integration | *Data flows to and from other systems* | | | |
| Regression | *Nothing that worked broke* | | | *Nightly, before release, after upgrades* |
| UAT | *It fits how users actually work* | *Business users, QA supports* | | *Before release* |
| Accessibility | *Usable with assistive tech (e.g. WCAG 2.2 AA)* | | | |
| Performance | *Fast enough at expected load* | | | |

*Delete the rows that don't apply, and say why in section 1.*

## 4. Automation approach

- **Most rules at the API or server level** (fast, stable); a smaller set of UI tests for user journeys; manual for exploratory and visual checks.
- **PR gate:** the story's own tests plus a smoke set (*which tests, under ~10 minutes*). Both are required checks. See `docs/test-gates.md`.
- **Full regression:** *when (nightly, before release, after each platform upgrade; not on every merge).*
- **Every test** creates its own data, runs as a realistic role, has been seen failing once, and is reviewed before it counts (`test-review` skill).
- **AI-generated tests and data** are reviewed like any other code. No customer data in AI tools.

## 5. Environments and test data

| Environment | Used for | Refreshed | Notes |
|---|---|---|---|
| *Dev* | *Building tests and fixes* | | |
| *Test / QA* | *CI runs* | | *Never edited by hand* |
| *UAT / staging* | *UAT, release candidate* | | |

- **Test data:** synthetic only, created by the tests or by seed scripts kept in the repo.
- **Accounts and secrets:** CI service accounts with the least roles needed; secrets in the CI secret store, never in code or reports.

## 6. Traceability

Story → acceptance criteria → test cases → automated tests → results → defects. *Where each lives (board, repo, test tool), and the ID format that links them.* (`story-to-test-plan`, `atf-from-story`)

## 7. Entry and exit criteria

| Gate | Entry | Exit |
|---|---|---|
| Story done | *ACs agreed and testable* | *Every AC has passing positive and negative tests; no open High defects on the story* |
| Pull request | | *Smoke set green (required check)* |
| Release | *Code freeze, release build on test* | *Release report signed: no open Critical, every must-have AC covered on the release build* (`release-report`) |

## 8. Defects

- **Severity scale:** *Critical / High / Medium / Low, with one example each for this product.*
- **Triage:** *who, how often.* Decide product defect vs test defect first (`defect-writer`).
- **Every fixed defect gets a regression test,** customer-reported ones first.

## 9. Reporting

- **Per PR:** pass / fail check with the report attached.
- **Per release:** covered, failed, at risk, recommendation, sign-off (`release-report`).
- **Trends to watch:** *flaky tests, time to run, escaped defects (found after release).*

## 10. Keeping it healthy

- **Flaky tests** are quarantined out of the gate, fixed or removed within *N* days, never ignored.
- **Tests are scanned or reviewed** like code (e.g. Instance Scan on ATF tests, `test-review`).
- **This strategy** is reviewed *each release*; changes are agreed with the people in the header.
