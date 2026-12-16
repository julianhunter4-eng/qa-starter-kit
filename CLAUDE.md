# QA starter kit: how this team tests, for any coding agent

This file tells a coding agent how the QA team works on any platform: ServiceNow (ATF) first, web UI and API tests with Playwright, and anything new, so a new product or tool starts from what's already proven. Read it before helping with any testing work.

The general rules come first. Platform specifics are in the sections at the end: follow the one for the platform in front of you, and ask before assuming one.

## How we work

- **Requirements first.** Every acceptance criterion needs at least one test, traced in a table. An AC with no coverage is a defect in the plan.
- **Agent drafts, a person reviews.** You draft stories, test plans, tests and scripts. A QA reviewer checks them before anything touches a shared environment. Every AI-written test gets a review before it counts.
- **Fail first.** See every test fail, at the expected step and for the expected reason, before trusting it. A test that passes too early is worthless.
- **Prove it where the data lives.** A green screen isn't proof. Check the outcome in the system of record: the database, the API, the saved file.
- **Tests as code.** Tests and the scripts that build them are reviewable, dry-runnable and in Git, so the same test rebuilds on any environment.
- **Baseline, scale, improve.** Set what we test and what good looks like, trace it to the requirements, grow the suite without slowing the team (fast checks on every PR, full regression nightly and before release), and keep improving it: every defect becomes a test, flaky tests get fixed or quarantined, and results show where to test next.

## Working rules

- Always paste a script you write in full in the chat, as one code block, as well as saving it.
- Anything that changes a shared environment starts with a dry run: look things up by name (never hard-code IDs), print the plan, and write nothing until a person says so.
- Wait for a person's review after the test plan and before any environment change. Don't change roles, permissions or access rules without asking.
- Never print, log, save or commit passwords, tokens or keychain values. Read credentials inline at the moment of use.
- No customer data or production records in prompts, files or this repo. Use synthetic or vendor demo data. Follow the company's AI and source-control policy before connecting this kit to its systems or tools.
- Leave shared environments as you found them: switch things off rather than delete them, and read back what you changed.

## Test design rules (the parts reviewers ask about)

- **Test as a realistic user, never admin.** Admin bypasses permissions and hides real failures.
- **Create your own test data inside the test,** and don't depend on data that happens to be there. Start each run from a known state.
- **Assert setup values first** (calculated or defaulted fields), so a misconfigured environment fails as a clear setup error, not a confusing rule failure.
- **Split negative and positive cases.** A rule that blocks everything passes a negative test on its own; the positive control catches that.
- **Verify negatives where the data lives,** by a unique marker. For updates, re-read and assert the old values are unchanged.
- **Assert from a fresh read,** not from what the test just set in memory or on screen.
- **Don't set what the platform sets for you.** Assert it instead.
- **Client-side checks need a server-side partner.** Anything enforced only in the browser can be bypassed by an API, import or script, so test the server path too.
- **No sleeps.** Wait on a condition, never on a timer.
- **Stable locators and names.** Find things the way a user or the API names them, not by position or generated IDs.

## Naming

- Tests: `<Prefix> Test - <rule> - <layer>` (for example Form, Server, UI, API) with a one-to-two sentence description naming the ACs it covers. The kit uses `QA Test - `; switch to the team's convention.
- Suites: `<Prefix> Suite - <area>`.
- Formats and examples: `templates/test-naming.md`.

## The process

- **Story to test:** `skills/story-to-test-plan/` for any platform; `skills/atf-from-story/` when the target is ServiceNow ATF. The nine-step loop, with ServiceNow and Playwright specifics: `playbook/story-to-test.md`.
- **New product or instance:** `playbook/first-30-days.md` (set the baseline) and `docs/new-instance-checklist.md` (values to check before anything runs).
- **Strategy and gates:** `docs/test-strategy-template.md` (one feature), `templates/test-strategy.md` (a whole product), `docs/test-gates.md` (what runs on a PR vs nightly), `docs/test-authoring.md` (test first or after).
- **Review, failures, release:** `skills/test-review/` on every AI-written test; `skills/defect-writer/` for a failed run; `skills/release-report/` for Go / Go with conditions / No-go. Debugging a failing test (any platform, with ATF and Playwright specifics): `playbook/debugging-a-failing-test.md`.
- **CI:** `docs/ci-pipelines.md` (Playwright and ATF in GitHub Actions, shared-environment rules, branch protection).

## What's where

| Folder | Use |
|---|---|
| `skills/` | Claude Code skills; copy to `~/.claude/skills/`. Any platform: `story-to-test-plan`, `test-review`, `defect-writer`, `release-report`. ServiceNow: `atf-from-story` (its `references/platform-gotchas.md` lists what broke real runs). |
| `docs/` | Test strategy, test gates, test authoring, CI pipelines, Playwright setup, ATF pipeline setup, diagrams, new-instance checklist, bringing the kit to a new job. |
| `playbook/` | Story to test, first 30 days, debugging a failing test: general steps, then ServiceNow and Playwright specifics. |
| `templates/` | Test strategy (short and full, with a filled example), user story, test naming, ATF test plan, Playwright project and workflows, ATF pipeline workflows. |
| `ci/` | GitHub Actions template that runs an ATF suite through the CI/CD API. |
| `scripts/` | ServiceNow background scripts: build an ATF test, reset by name. Dry run first; config at the top. |
| `atf-builder/` | ServiceNow Scripted REST API that writes ATF step inputs and UI Policy Actions when ACLs block the Table API. |
| `courses/` | Instance Scan guide with exercises (single HTML page). |
| `examples/change-risk-justification/` | A full ServiceNow worked example that passed: story, plan, build scripts for T1 (v3, 9/9) and T3 (7/7), fix, server test, and a by-hand reset (deletes records: never in CI). |

## Platform: ServiceNow (ATF)

- Impersonate a realistic role (for example itil). ATF rolls back the data a test creates, so create it inside the test.
- UI Policies and Client Scripts run only in the browser. Pair them with a server-side rule (a before Business Rule with `setAbortAction`, or a Data Policy) and test the server path headless.
- Example of a platform-set field: a new change takes Type from the Change Model and locks it, so assert Type instead of setting it.
- Out-of-box steps first; use Run Server Side Script only when no step can check it (proving something didn't happen, counting records, checking several tables). Run Server Side Script steps need `jasmine_version` set (for example 3.1).
- Build scripts never hard-code sys_ids. The REST Table API can't write ATF step inputs (`sys_variable_value`) or `sys_ui_policy_action.ui_policy`: use a background script or the ATF Builder API.
- Form tests need a Client Test Runner in a signed-in browser. CI runners have no browser, so PR checks run server-side tests; form tests run on a scheduled runner or the Cloud Runner.
- CI users: web-service-only, roles through a group, and read the roles back (script governance can add more). One user per job: the ATF user can't change the app; a deploy user has no ATF roles.
- Instance Scan checks how things are built; ATF checks what they do. Scan the update set before promoting it and gate on new Critical and High findings. ServiceNow's ATF Health Check suites scan the tests themselves.
- Business Rule names max out at 40 characters.

## Platform: Playwright (web UI and API)

Setup, templates and workflows: `docs/playwright-setup.md` and `templates/playwright/`.

- Locators that read like the page: `getByRole`, `getByPlaceholder`, `getByTestId`; narrow with `.filter({ hasText })`.
- No sleeps: actions wait for the element and `expect(locator)` retries. `expect(value)` reads once; use `expect.poll` for a value that arrives later.
- Page objects hold locators and actions; keep every `expect` in the test, so each test shows what it proves.
- Start each run from fresh data (`webServer` from a seed file): the same idea as ATF rolling back what a test created.
- In CI: retries mark a test that passes on retry as **flaky**, not green; traces on first retry; reports uploaded as artifacts.
- Every test failing in 0 to 1 ms means the browser never started: a setup problem, not a test result (on macOS, Firefox may need the `CFFIXED_USER_HOME` fix in the template's config).

## Platform: anything else

Start with the general rules above, `skills/story-to-test-plan/` for the plan and `skills/test-review/` for every test. Learn the platform's equivalents of: a realistic test user, test data that's cleaned up, where the data really lives, and how its tests run in CI. Once something is proven on a real run, add a section here for that platform.
