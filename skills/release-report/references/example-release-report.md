# Release report: Shop 2026.12 (example)

All data is made up.

| | |
|---|---|
| Release | Shop 2026.12 |
| Date | 10 Dec 2026 |
| Build | 2026.12.3 |
| Environment | shop-test.example.com |
| Prepared by | QA (draft by Claude, reviewed by QA lead) |
| Status | **DRAFT**, not signed |

## Recommendation: Go with conditions

No Critical defects are open and the smoke set is green on build 2026.12.3. One High defect (DEF-12, 100% codes with shipping give a negative total) is open against AC1 of the discount story; the condition is that 100% codes stay switched off until it's fixed. AC2's time-zone question (Q2) is unanswered, so expiry at midnight is at risk.

**Conditions**
1. Feature switch `allow_full_discount` stays off in production until DEF-12 is fixed and TC-07 passes.
2. Product owner answers Q2 before the holiday sale codes are created.

## Summary

| | Total | Covered / Passed | Failed | At risk / Flaky | Not covered / Not run |
|---|---|---|---|---|---|
| Stories | 2 | 1 | 0 | 1 | 0 |
| ACs | 5 | 3 | 1 | 1 | 0 |
| Tests | 14 | 12 | 1 | 1 flaky | 0 |
| Open defects | 1 | — | High: 1 | — | — |

12 + 1 + 1 + 0 = 14 tests.

## Stories

| Story | Status | ACs covered | Open defects | Note |
|---|---|---|---|---|
| Discount code at checkout | At risk | 1 of 3 | DEF-12 (High) | 100% codes off by switch; Q2 open |
| Saved addresses | Covered | 2 of 2 | — | All 5 tests passed |

## Failures and open defects

| ID | Severity | Status | AC | What | Decision needed |
|---|---|---|---|---|---|
| DEF-12 | High | Open, fix in review | Discount AC1 | Negative total for 100% code with shipping (TC-07 failed) | Keep `allow_full_discount` off at go-live: product owner |

## Risks and gaps

- **TC-05 flaky:** passed on retry in run 812. Triage open; AC3 is at risk until it's green for a week.
- **Q2 unanswered:** "expired" time zone. TC-11 can't be written until it is.
- **Not tested:** load during the sale (out of scope in the test plan).

## Traceability

| Story | AC | Tests | Latest result (run, date) | Defects | AC status |
|---|---|---|---|---|---|
| Discount | AC1 | TC-01, TC-02, TC-07, TC-09 | TC-07 failed; others passed (run 815, 9 Dec) | DEF-12 | Failed |
| Discount | AC2 | TC-03, TC-04, TC-08 | Passed (run 815, 9 Dec) | — | Covered (Q2 open) |
| Discount | AC3 | TC-05, TC-06 | TC-05 flaky (run 812), TC-06 passed (run 815) | — | At risk |
| Addresses | AC1 | TC-21, TC-22, TC-23 | Passed (run 815, 9 Dec) | — | Covered |
| Addresses | AC2 | TC-24, TC-25 | Passed (run 815, 9 Dec) | — | Covered |

## Evidence

- CI runs 812 and 815 (links), HTML reports attached to each run.
- `defects/DEF-12.md`, `test-plans/discount-code.md`, `test-plans/saved-addresses.md`.

## Sign-off

| Role | Name | Decision | Date |
|---|---|---|---|
| QA lead | | | |
| Product owner | | | |
| Release manager | | | |
