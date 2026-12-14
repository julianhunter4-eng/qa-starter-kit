# QA starter kit: how I test ServiceNow, for any Claude I work with

I'm a ServiceNow QA lead (CSA and ATF certified). This file tells a coding agent how I work, so a new instance, team or project can start from what I've already proven. Read it before helping with any testing work.

## How I work

- **Requirements first.** Every acceptance criterion needs at least one test step, traced in a table. An AC with no coverage is a defect in the plan.
- **Agent drafts, I review.** You draft stories, test plans and build scripts. I review as QA lead before anything touches an instance.
- **Fail first.** Run a new test before the feature exists and watch it fail at the expected step. A test that passes too early is worthless.
- **Prove it in the database.** The last step of a form test reads the record back with GlideRecord.
- **Scripts, not clicks.** Tests are built by reviewable, dry-runnable scripts that live in Git and rebuild the same test on any instance.

## Working rules

- Always paste a script you write in full in the chat, as one code block, as well as saving it.
- Build scripts start with `DRY_RUN: true`, look everything up by name, never hard-code sys_ids, and print the plan before writing anything.
- Wait for my review after the test plan and before any instance change. Don't change roles or ACLs without asking.
- Never print, log, save or commit passwords, tokens or keychain values. Read credentials inline at the moment of use.
- No client or employer data in prompts, files or this repo. Check the employer's AI and source-control policy before connecting this kit to their instance or tools.

## Test design rules (the parts reviewers ask about)

- Impersonate a realistic role (for example itil), never admin: admin bypasses ACLs and hides failures.
- Create test data inside the test; don't depend on instance data. ATF rolls back what it creates.
- Assert setup values first (calculated or defaulted fields), so a misconfigured instance fails as a clear setup error.
- Split negative and positive cases into separate steps. A rule that blocks everything passes a negative test alone.
- Verify negatives in the database by a unique marker; for updates, re-read and assert old values are unchanged.
- Don't set fields the platform sets for you (for example change Type from the Change Model). Assert them instead.
- UI Policies and Client Scripts run only in the browser. Pair them with a server-side rule (before Business Rule with setAbortAction, or a Data Policy) and test the server path headless.

## Naming

- Tests: `<Prefix> Test - <rule> - <Form or Server>` with a one-to-two sentence description naming the ACs it covers. The kit uses `QA Test - `; switch to the team's convention.
- Suites: `<Prefix> Suite - <area>`. Business Rule names max out at 40 characters.

## The process

See [playbook/story-to-test.md](playbook/story-to-test.md) (nine steps) and [playbook/first-30-days.md](playbook/first-30-days.md) (setting a testing baseline on a new product). Debugging: [playbook/debugging-a-failing-test.md](playbook/debugging-a-failing-test.md).

## What's where

| Folder | Use |
|---|---|
| `skills/atf-from-story/` | Claude Code skill: requirement → story, ACs, ATF plan, traceability, build script. Copy to `~/.claude/skills/`. Its `references/platform-gotchas.md` lists what broke real runs. |
| `templates/` | User story, ATF test plan, test name and description formats. |
| `scripts/` | Generic background scripts: build an ATF test, reset by name. Config at the top. |
| `ci/` | GitHub Actions template that runs an ATF suite through the CI/CD API. |
| `atf-builder/` | Scripted REST API that writes ATF step inputs and UI Policy Actions when ACLs block the Table API. |
| `courses/` | Instance Scan course (single HTML page). |
| `examples/change-risk-justification/` | A full worked example that passed: story, plan, build scripts for T1 (v3, 9/9) and T3 (7/7), fix, server test, and a by-hand reset (deletes records: never in CI). |

## Platform lessons (short form; full list in the skill's gotchas file)

- The REST Table API can't write ATF step inputs (`sys_variable_value`) or `sys_ui_policy_action.ui_policy`. Use a background script or the ATF Builder API.
- Form tests need a Client Test Runner in a signed-in browser. CI runners have no browser, so PR checks run server-side tests; form tests run on a scheduled runner or the Cloud Runner.
- Run Server Side Script steps need `jasmine_version` set (for example 3.1).
- Instance Scan checks how things are built; ATF checks what they do. Scan the update set before promoting it and gate on new Critical and High findings. ServiceNow's ATF Health Check suites scan the tests themselves.
