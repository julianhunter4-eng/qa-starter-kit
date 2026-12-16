# From story to passing test: nine steps

The loop I run for every story, on any platform. Steps 1–3 are agent work I review; 4–9 are the platform. How each step looks on ServiceNow ATF and on Playwright is in the table below.

1. **Start from the story and its acceptance criteria.** Each criterion needs at least one test.
2. **Agent drafts the test plan** (`story-to-test-plan` skill on any platform; `atf-from-story` for ServiceNow ATF). I review as QA lead and fix gaps: missing update path, mixed negative and positive steps, admin instead of a real role, no check where the data lives.
3. **Agent writes the test,** or a script that builds it, so it can be reviewed and rerun.
4. **Dry run or first look.** Before anything changes a shared environment, check what will be created and read it. For code-only tests, read the test and run it locally.
5. **Real run.** Build or add the test, then check each step against the plan.
6. **Fail first.** Run the test before the feature exists. It must fail at the expected step, for the expected reason.
7. **Build the feature,** rerun, and it passes.
8. **Add it to the gates:** the story's tests and a smoke set on every PR, everything in the nightly full regression (`docs/test-gates.md`).
9. **Commit** the story, plan and tests (or build scripts), so the next story follows the same process and the test can be rebuilt anywhere.

## On each platform

| Step | ServiceNow ATF | Playwright (web UI and API) |
|---|---|---|
| 2. Plan | `atf-from-story`: ATF steps, Run Server Side Script where no step can check it, traceability | `story-to-test-plan`: scenarios, edge cases, negatives, UI and API layers, traceability |
| 3. Test | A background build script with `DRY_RUN: true` that creates the test and its steps (`scripts/build-atf-test.js`) | A spec file, with page objects for repeated actions (`templates/playwright/`) |
| 4. Dry run | Run the script in Scripts - Background (scope global). It looks up every name and prints the plan; nothing is written | Read the spec; run it locally in UI mode (`npx playwright test --ui`) |
| 5. Real run | Dry run off; open the test and check each step | Run headless; check the report and trace |
| 6. Fail first | Run before the UI Policy or Business Rule exists | Run before the feature exists, or push one wrong expectation to the PR and watch it go red |
| 7. Feature | For example a UI Policy for the form and a before Business Rule for the server | The app change |
| 8. Gates | Server tests in the per-PR smoke suite; form tests in the scheduled full regression (they need a Client Test Runner) | `@smoke` and the story's tests on the PR; the full cross-browser run nightly |
| End-of-test proof | Re-read the record with GlideRecord | A GET after the POST, or an API check after the UI action |

## Why each piece is there

- **Dry run or first look:** a build script checks every name it depends on (users, roles, step types, choice values) and shows exactly what it will create. Nothing changes until a person has read it.
- **Fail first:** proves the test can detect the defect. When a step fails earlier than expected, it's usually a test defect (for example setting a field the platform locks), so fix the test, not the app. More in `docs/test-authoring.md`.
- **Proof where the data lives at the end:** proves what was saved, not just what the screen showed.

## Worked example (ServiceNow)

`examples/change-risk-justification/`: a Normal change with Risk = High needs a Justification. T1 failed at step 3 the first time (test defect: Type locked by the Change Model), was fixed, then failed first at step 5 as designed, then passed 9/9 after the UI Policy and Business Rule were built.
