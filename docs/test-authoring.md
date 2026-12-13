# Test authoring guidelines

How to write a test you can trust. This is the full version of the "fail first" rule mentioned in `CLAUDE.md`, `playbook/story-to-test.md` (step 6), `docs/playwright-setup.md` and `docs/atf-pipeline-setup.md`. For the theory (TDD and ATDD), see `docs/how-atf-tests-travel.md`.

## When to write the test: first or after

### Rule 1: See every test fail before you trust it
A test that has only ever passed may not be checking anything. Once it's green, break it on purpose and confirm it goes red:
- Change the expected value (expect "Eggs" instead of "Milk").
- Or break the action (skip the click, use the wrong record).

If it still passes, the assertion is too weak (for example `toBeTruthy()` on text). Fix it, then restore the test.

Check three things when it goes red:
- **It failed at the step you broke**, with a message that names the problem (Expected "Eggs", Received "Milk"). A failure somewhere earlier is a test defect, not proof.
- **It goes green again** once restored. Commit only the restored version.
- **Cleanup still ran.** A red run must not leave test data behind (`finally` in Playwright; ATF rolls back what the test created).

Weak assertions to look for:

| Weak | Strong |
|---|---|
| `toBeTruthy()`, `toBeVisible()` on a value | `toHaveText('Saved')`, `toHaveValue('INC0010001')` |
| "no error shown" | the stored record has the expected values (API GET, Record Validation) |
| a blocked save that is only skipped | *Form submission canceled in browser*, and a count of 0 records saved |

### Rule 2: Choose test-first or test-after by one question
Do we know exactly what "done" looks like before the work starts?

**Test first (yes):**
- Stories with clear acceptance criteria.
- Bug fixes: write a test that reproduces the bug, watch it fail, keep it as a regression guard once the fix lands.
- API and back-end rules with known inputs and outputs.

**Test after (no):**
- UI that is still changing. Wait until the screen is stable before writing locators.
- Existing features with no coverage (building a regression suite).
- Problems found in exploratory testing, automated once understood.

**Mixed stories:** split them. Back-end rules test-first now; the UI checks for the same story after the screen settles. A test written after still has to fail once (Rule 1) before it counts.

### Rule 3: Our default pattern
- During refinement, write test cases from the acceptance criteria (test-first in design).
- Automate them once the screen or API is stable (test-after in code).
- Every bug fix ships with a test that failed before the fix and passes after it.
- The PR shows both runs as evidence: the red run before the fix and the green run after. In CI that can be one run re-run (attempt 1 red, attempt 2 green).
- Never adjust an assertion just to make a red test pass. Decide first: product defect (fix the app) or test defect (fix the test, and say why in the PR). See `playbook/debugging-a-failing-test.md`.

### Applies to
- Playwright: break the assertion locally, run once, confirm red, restore.
- ServiceNow ATF: run the test against a record that violates the rule and confirm the step fails before adding it to a suite.
  - For a new rule, the simplest red run is before the UI Policy or Business Rule exists: the test should fail at the step that checks the rule, with later steps skipped.
  - For a Run Server Side Script step, return `false` with `stepResult.setOutputMessage(...)` on the failing path, so the red run explains itself.
- Manual test cases: run the negative case once and record the actual result before marking the case ready.

### Worked example
`examples/change-risk-justification/`: T1 first failed at step 3, a test defect (it set Type, which the Change Model locks). After that fix it failed first at step 5 as designed (Justification not mandatory), then passed 9/9 once the UI Policy and Business Rule were built.
