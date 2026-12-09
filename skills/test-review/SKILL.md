---
name: test-review
description: Review an automated or manual test before it counts — ATF tests or build scripts, Playwright or other code tests, or written test cases — against QA rules (own data, realistic role, positive and negative cases, checks where the data lives, can it fail, no sleeps, stable locators, no secrets) and against its story's acceptance criteria, then give a verdict with findings ranked Must fix / Should fix / Nice to have, each with a suggested fix. Also use it to look for flaky-test causes and coverage gaps in a suite. Use this when the user asks to review, check, audit or approve a test or test file, says "is this test any good", "review what the AI generated", "why is this test flaky", "what's missing from these tests", or asks for test code review.
---

# Test review

Review one test, a file or a suite, and produce `test-review.md`: a verdict, ranked findings, coverage gaps, and what's good. The point is that no test counts until someone has checked it can catch the bug it's for. That applies to tests written by people and by AI.

A worked example is in `references/example-test-review.md`; read it before writing and match its structure.

## 1. Gather

- The test itself: code, ATF steps and their inputs, or written steps. For an ATF build script, review the test it builds.
- What it's meant to prove: the story and ACs, or the test plan's traceability table. If there's none, say so, and review against the test's own name and comments.
- Evidence it has run, if any: a red-then-green history, CI runs, flaky reruns.

Read-only: don't change the test or run anything against shared environments unless the user asks. Running a local test suite to see it pass or fail is fine.

## 2. Check

Go through every group. Note line numbers or step numbers for each finding.

**A. Does it prove the right thing?**
- Each test maps to an AC, and its name says the behaviour it proves.
- Every AC in scope has a positive and a negative test somewhere in the set.
- Assertions are specific (exact value, count, status code), not just "visible" or "no error".
- The result is checked where it lives: stored record, API read, database count, not only the screen. Negatives prove nothing was saved.
- Setup values the test depends on are asserted first, so a bad environment fails as a setup error.

**B. Can it fail?**
- There's evidence it has gone red for the right reason (fail-first run, or a deliberate wrong expectation once).
- Nothing swallows failures: no empty `catch`, no assertion that is always true, no step result ignored, no `return true` without a check.
- A blocked action is asserted as blocked (for example "Form submission canceled in browser"), not just skipped.

**C. Is it independent?**
- It creates its own data with unique values, and cleans up or relies on a rollback that really covers it.
- It doesn't depend on another test running first, on shared records, or on data that only exists on one instance.
- It runs as a realistic role, not admin. ATF: Impersonate (or create a user) as the first step.

**D. Is it stable?**
- No fixed sleeps (`waitForTimeout`, `gs.sleep()`); it waits on the condition it needs.
- Locators are stable and specific: role, label, test id; not CSS position or XPath. No strict-mode risks (text that appears twice).
- No hard-coded record IDs, sys_ids, dates or times that will drift; values are looked up or passed from earlier steps.
- It doesn't set values the platform sets itself (for example a type taken from a template); it asserts them instead.
- ATF: forms are reopened before UI validations that follow a save; server steps don't modify records many other tests also touch.
- If it's flaky, name the likely cause from the list above and the evidence.

**E. Is it safe and maintainable?**
- No passwords, tokens or real customer data; synthetic data only.
- One behaviour per test; readable steps; comments say why, not what.
- Repeated setup is shared (beforeEach, fixture, template, custom step) rather than copied.

## 3. Rank and decide

Rank each finding:
- **Must fix:** the test can pass while the feature is broken, can't fail, leaks data, or depends on another test or on admin.
- **Should fix:** likely to go flaky or break on another instance, or misses a check where the data lives.
- **Nice to have:** readability, naming, reuse.

Verdict:
- **Approve** — no Must fix or Should fix findings.
- **Approve with changes** — Should fix only; it can count once they're done or ticketed.
- **Changes required** — any Must fix.

## 4. Write test-review.md

1. **Verdict** and a two-sentence reason.
2. **What it covers** — ACs and how (one line each).
3. **Findings** — table: `# | Severity | Where | Finding | Why it matters | Suggested fix`. Give the fix as a small before/after where it's code.
4. **Coverage gaps** — ACs or cases with no test, open questions.
5. **What's good** — the habits worth keeping, so the review teaches and not only blocks.
6. **How this was checked** — what you read and ran, and what you couldn't verify.

## 5. Finish

Tell the user the verdict in one line and the top finding. Be fair: don't invent findings to look thorough, and say so when a test is solid. The reviewer's name goes on the approval, not the AI's.
