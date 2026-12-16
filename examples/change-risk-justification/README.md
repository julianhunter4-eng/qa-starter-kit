# Worked example: High-risk Normal changes need a Justification

A complete run of the story-to-test loop on a ServiceNow developer instance (Dec 2026). Instance-specific facts (choice values, record counts) are from that instance; check yours with `docs/new-instance-checklist.md`.

| File | What it is |
|---|---|
| `user-story.md` | Story, 5 ACs, suggested implementation, data impact |
| `atf-tests.md` | T1 Form (9 steps), T2 Server, T3 lower risk stays optional, traceability |
| `t1-steps.js` | Build script for T1 (dry run first). v2: doesn't set Type, which the Change Model locks. v3: step 9 also counts the changes the test saved and expects exactly 1, proving the blocked save left nothing in the database (the reason step 9 is a script, not Record Validation) |
| `t3-steps.js` | Build script for T3 (7 steps, built from the T1 script): Justification mandatory at High, optional at Moderate, saves without one |
| `t2-server-test.json` | T2 as ATF Builder API input; fill in the itil user's sys_id |
| `fix-backup.js` | Builds the UI Policy, its action and the Business Rule (dry run first). Stops if either already exists |
| `reset.js` | **Deletes** T1, the UI Policy and the Business Rule. By hand only (see below) |

**Results:**
- **T1:** failed at step 3 the first time (a test defect: it set Type, which the Change Model locks), was fixed, failed first at step 5 as designed, then passed 9/9 after the fix. v3 also passed 9/9, with step 9 reporting exactly 1 change saved.
- **T3:** failed first at step 4 (Justification not mandatory at High), then passed 7/7 after the fix.
- **T2:** ran in GitHub Actions on every PR: red without the Business Rule, green with it.

**About reset.js:** it deletes records, so it's only for rerunning a live demo by hand, never for CI. Once a pipeline depends on the fix existing (for example a deploy step that switches it on before the suite runs), deleting it turns every run red until the fix is rebuilt. To put a shared instance back after a run, switch the fix off (`active = false`) instead of deleting it. See "Deploy, test, then put the instance back" in `docs/ci-pipelines.md`.
