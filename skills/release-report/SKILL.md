---
name: release-report
description: Build a release readiness and traceability report from stories, acceptance criteria, test results and open defects — what's covered, what failed, what's at risk, and a Go / Go with conditions / No-go recommendation for a human to sign off. Use this when the user asks for a release report, readiness summary, go/no-go, quality report, test summary report, sprint or release traceability, test evidence for a release or Store certification, or "are we ready to ship?", from ATF suite results, Playwright or CI runs, test plans, or a list of stories and defects.
---

# Release report

Produce one markdown file, `release-report.md`, that a release manager can read in two minutes and an auditor can trace line by line. A worked example is in `references/example-release-report.md`; read it before writing and match its structure.

## 1. Gather the inputs

You need four things. Fetch what you can read without asking; ask for what's missing.

| Input | Where it usually comes from |
|---|---|
| **Scope:** release name, date, the stories in it, their ACs | Release notes, sprint board, story files, test plans (`test-plan.md`, `atf-tests.md`) |
| **Tests:** which test covers which AC | The traceability table in each test plan |
| **Results:** pass, fail, skipped, not run, flaky, per test, with run ID and date | ATF suite results, Playwright reports, CI runs (`gh run view <id>`), a results file |
| **Defects:** open and fixed, with severity, status and the test that found them | Defect write-ups, the bug tracker |

Read-only: never rerun tests, change records or post anything to gather inputs unless the user asks. Use synthetic or vendor data only; leave out customer names and real people.

## 2. Rules that keep the report honest

- **Not run is not passed.** A test with no result in this release's window counts as *not run* and its AC as *at risk*.
- **Use the latest run per test**, and say its date. A pass from before the last code change doesn't count for the changed area.
- **Flaky is its own status.** A test that passed only on retry is reported as flaky, not green.
- **Every AC gets a status:** Covered (all its tests passed), Failed (a test failed or a defect is open against it), At risk (not run, flaky, skipped, or only partly covered), Not covered (no test).
- **Open questions and known gaps from the test plans** are risks, not footnotes.
- **Numbers must add up.** Total tests = passed + failed + flaky + skipped + not run.
- **The recommendation is a draft.** The report proposes; a named person signs off.

## 3. Decide the recommendation

| Recommendation | When |
|---|---|
| **Go** | Every AC Covered, no open Critical or High defects, smoke set green on the release build |
| **Go with conditions** | No open Critical; any open High or at-risk AC has an owner, a workaround or a feature switch, and the condition is written down |
| **No-go** | Any open Critical defect, a failed or not-covered AC on a must-have story, or the smoke set not green |

Explain the call in two or three sentences, naming the defect or AC that drives it. If the inputs are too thin to decide, say "Not enough evidence" and list what's missing.

## 4. Write release-report.md

Sections, in this order:

1. **Header** — release, date, build or update set, environment, who prepared it, status DRAFT until signed.
2. **Recommendation** — Go / Go with conditions / No-go, the reason, and the conditions if any.
3. **Summary** — one table: stories, ACs (covered / failed / at risk / not covered), tests (passed / failed / flaky / skipped / not run), open defects by severity.
4. **Stories** — one row per story: status, ACs covered of total, open defects, one-line note.
5. **Failures and open defects** — each with severity, status, owner if known, the AC it hits and the decision it needs.
6. **Risks and gaps** — at-risk ACs, open questions, not-tested areas, flaky tests, environment caveats.
7. **Traceability** — `Story | AC | Tests | Latest result (run, date) | Defects | AC status`.
8. **Evidence** — links or paths to each run, report and defect write-up.
9. **Sign-off** — names and roles to approve, blank until they do.

## 5. Finish

- Check the numbers add up and every AC appears in the traceability table.
- Tell the user the recommendation in one line and the single biggest risk.
- Say plainly that the report is a draft built from the inputs given, and which inputs you couldn't verify.
