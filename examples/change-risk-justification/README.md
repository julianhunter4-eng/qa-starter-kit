# Worked example: High-risk Normal changes need a Justification

A complete run of the story-to-test loop on a personal developer instance (Dec 2026). Instance-specific facts (choice values, record counts) are from that instance; check yours.

| File | What it is |
|---|---|
| `user-story.md` | Story, 5 ACs, suggested implementation, data impact |
| `atf-tests.md` | T1 Form (9 steps), T2 Server, T3 regression, traceability |
| `t1-steps.js` | Build script for T1 (dry run first). v2: doesn't set Type, which the Change Model locks |
| `fix-backup.js` | Builds the UI Policy, its action and the Business Rule (dry run first) |
| `reset.js` | Deletes T1, the UI Policy and the Business Rule so the demo can run again |
| `t2-server-test.json` | T2 as ATF Builder API input; fill in the itil user's sys_id |

Result: T1 failed at step 3 (test defect), was fixed, failed first at step 5 as designed, then passed 9/9 after the fix. T2 ran in GitHub Actions: red without the Business Rule, green with it.
