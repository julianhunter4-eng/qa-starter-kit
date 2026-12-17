# Test authoring guidelines

How to write a test you can trust, and why each test fails first. This is the full version of the "fail first" rule mentioned in `CLAUDE.md`, `playbook/story-to-test.md` (step 6), `docs/playwright-setup.md` and `docs/atf-pipeline-setup.md`. For the theory (TDD and ATDD), see `docs/how-atf-tests-travel.md`.

## Why fail first

A test that has only ever passed proves nothing. It might check the wrong field or the wrong record, or pass whatever the app does. Seeing it go red first, for the right reason, is what earns it a place in the suite.

```mermaid
%%{init: {"htmlLabels": false, "themeVariables": {"fontSize": "14px"}, "themeCSS": ".edgeLabel rect { opacity: 1 !important; }", "markdownAutoWrap": false, "flowchart": {"htmlLabels": false, "wrappingWidth": 400}}}%%
flowchart LR
    A["Story and<br/>acceptance criteria"] --> B["Write the test<br/>from the criteria"]
    B --> C{"Run it before the<br/>feature is built"}
    C -- "Passes too early" --> X["Test is broken:<br/>fix the test"]
    C -- "Fails for the<br/>wrong reason" --> X
    X --> B
    C -- "Fails for the<br/>right reason" --> D["Build the feature"]
    D --> E["Rerun: passes"]
    E --> F["PR check, then<br/>regression suite"]
```

What a red run first gives you:

1. **Proof the test can catch a problem.** If the feature isn't built and the test still passes, the test is broken. You find out now, not months later when a real defect slips past it.
2. **Proof it fails for the right reason.** The failure should match the missing requirement. In the worked example, the first failure was at step 3, a test defect (the test set a field the Change Model locks). After that fix it failed at step 5 with "Justification not mandatory", which is exactly the rule the story asked for. That's the failure you want.
3. **A test of what was asked for, not of what got built.** Tests written after the code tend to copy what the code does, defects included. Writing the test from the acceptance criteria first keeps it tied to the requirement.
4. **A clear definition of done.** The feature is built until the test turns green. Nobody has to guess whether the story is finished, and nothing extra gets built.
5. **Gaps in the requirement, found early.** If you can't write a test that fails, the acceptance criteria are probably too vague. Fix them in refinement, before anyone builds the wrong thing.
6. **A suite you can trust later.** Every test in it has been seen to fail. When one goes red six months from now, people treat it as a real break, not noise.
7. **Testing that keeps up.** Each test is ready when its feature is, and CI runs it on the pull request. Coverage grows with every story instead of waiting for a test phase, so testing stops being the bottleneck, even in agile.

The question that ties it together, from `playbook/debugging-a-failing-test.md`: "If I fixed the app, would this test pass with no test changes?" A test that failed first for the right reason already answers yes.

**When you can't fail first** (an existing feature with no test): break it on purpose, as Rule 1 below explains.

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
