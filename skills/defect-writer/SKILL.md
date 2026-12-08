---
name: defect-writer
description: Turn a failed test run into the right write-up. First decide whether the failure is a product defect, a test defect, or not yet known, and show the evidence for that call; then write a clean bug report (title, steps to reproduce, expected vs actual, environment, evidence, severity and priority, traceability), a test-fix note, or a triage checklist. Use this when the user pastes or points at a failing test, a red CI run, Playwright output or report, a trace, an ATF test result or step failure, an error log from a test, or asks to "write a bug", "log a defect", "raise a ticket", "why did this test fail" or "is this a real bug".
---

# Defect writer

Read a failed run and produce one markdown file: a bug report, a test-fix note, or a triage checklist. The examples in `references/example-defect.md` show all three; read them before writing and match their structure.

## 1. Gather the evidence

Read what the user gave you, and fetch what's missing when you can, without asking:
- **Playwright:** the failing test's name and file, the error (Expected / Received, timeout, strict mode), the line, retries and whether a retry passed (flaky), the project or browser, and the trace or error-context file if present. For a GitHub Actions run, `gh run view <id> --log-failed` gives the log.
- **ATF:** the test and suite name, the failing step number and type, the step's output message, the steps that were skipped, the impersonated user, and the screenshot.
- **Environment:** instance or URL, branch or build, browser, role, date and time of the run.
- **The test's code or steps** for the failing check, so you can see what it actually asserted.

Never paste passwords, tokens, cookies or real customer data into the report. If the evidence holds any, replace them with `[redacted]` and say so.

## 2. Decide what kind of failure it is

Work through these in order and write down what you found for each:

1. **Is the expectation right?** Compare the test's expected value with the story's acceptance criteria or the documented behaviour. If the test expects something the requirement never asked for, it's a **test defect**.
2. **Did the test set up its own data and role?** A test that relies on shared records, another test running first, or an admin user is a **test defect** waiting to happen.
3. **Is the locator, step or field still right?** Timeouts and strict mode violations usually mean the test is looking for the wrong thing. Platform-set fields (for example a type taken from a template) that the test tries to set are a test defect.
4. **Is it timing?** Passed on retry, or failed at a different step on a rerun: treat it as **flaky** and don't file a product bug until the cause is known.
5. **Did something change?** A recent deploy, config change, update set or upgrade points at a product or environment cause.
6. **Can it be reproduced by hand or another way** (API call, background script)? If yes and the app is wrong, it's a **product defect**.

Then choose one:
- **Product defect:** the app doesn't do what the requirement says. Write a bug report (section 3).
- **Test defect:** the app is right and the test is wrong. Write a test-fix note (section 4). Don't file a bug against the app.
- **Not yet known:** write a triage checklist (section 5).

State the call and the evidence for it in two or three sentences at the top of the file. If you're unsure, say so: "not yet known" is a better answer than a confident wrong one.

## 3. Bug report (product defect)

- **Title:** what's wrong, where, under what condition. Example: "Visitor badge issued for watch-list visitor when created through the API".
- **Summary:** one or two sentences.
- **Environment:** instance or URL, build or branch, browser, role used, date and time.
- **Preconditions and test data:** synthetic data only, exactly as the test made it.
- **Steps to reproduce:** numbered, from a known starting state, one action each.
- **Expected result** (quote the AC) and **Actual result** (quote the evidence).
- **Evidence:** failing test and step, error text, run link, screenshot or trace file.
- **Severity** (Critical, High, Medium, Low: how bad) and **Priority** (how soon), each with a one-line reason. A security or data-integrity bypass is at least High.
- **Traceability:** story, AC, test ID.
- **Notes:** workaround, first seen, how often it reproduces.
- **Regression test:** the test that will guard this fix (usually the one that failed).

## 4. Test-fix note (test defect)

- **What failed** and **why the app is right**, with the evidence.
- **The fix:** the exact change to the test, as a small before/after.
- **How to confirm:** rerun, expected to pass; and, if the test was meant to fail first, that it still can.
- **Lesson:** one line for the team's testing notes, if it's a pattern others could hit.

## 5. Triage checklist (not yet known)

List the next checks in order, each with what result would mean product vs test: rerun once; check the test data and the role's permissions; compare with the last green run; check recent deploys and config changes; reproduce by hand or by API; open the trace or screenshot at the failing step.

## 6. Finish

- Save the file next to the run's evidence, or where the user asked.
- Tell the user the call in one line, and what a human should check before the report is filed. Never file, post or send it anywhere yourself unless the user asks.
