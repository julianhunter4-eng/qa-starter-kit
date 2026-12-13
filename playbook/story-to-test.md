# From story to passing test: nine steps

The loop I run for every story. Steps 1–3 are agent work I review; 4–9 are the platform.

1. **Start from the story and its acceptance criteria.** Each criterion needs at least one test step.
2. **Agent drafts the ATF test plan** (atf-from-story skill). I review as QA lead and fix gaps: missing update path, mixed negative and positive steps, admin instead of a real role.
3. **Agent writes a build script** that creates the test and its steps, with `DRY_RUN: true`.
4. **Dry run** in Scripts - Background (scope global). It only looks things up and prints the plan. Read the plan before approving.
5. **Real run** with dry run off. Open the test and check each step against the plan.
6. **Fail first.** Run the test before the feature exists. It must fail at the expected step, for the expected reason.
7. **Build the feature** (for example a UI Policy for the form and a before Business Rule for the server), rerun, and it passes.
8. **Add it to a suite**: server tests to the per-PR smoke suite, form tests to the scheduled full regression.
9. **Commit** the story, plan and scripts, so the next story follows the same process and the test can be rebuilt anywhere.

## Why each piece is there

- **Dry run:** the script checks every name it depends on (users, roles, step configs, choice values) and shows exactly what it will create. Nothing is written until I've read it.
- **Fail first:** proves the test can detect the defect. When a step fails earlier than expected, it's usually a test defect (for example setting a field the platform locks), so fix the test, not the app. More in `docs/test-authoring.md`.
- **DB check at the end:** proves what was saved, not just what the form showed.

## Worked example

`examples/change-risk-justification/`: a Normal change with Risk = High needs a Justification. T1 failed at step 3 the first time (test defect: Type locked by the Change Model), was fixed, then failed first at step 5 as designed, then passed 9/9 after the UI Policy and Business Rule were built.
