# QA starter kit for ServiceNow

My portable testing setup: the approach, skill, templates, scripts and playbook I use to go from a user story to a passing, automated ATF test. Clone it on day one so any Claude Code instance starts with how I work.

## Day one

1. Check the employer's AI and source-control policy before using this kit with their instance, repos or tickets.
2. Clone the repo and open Claude Code in it. It reads `CLAUDE.md` automatically.
3. Install the skills: `cp -R skills/* ~/.claude/skills/`
4. Follow `playbook/first-30-days.md`.

## Contents

- `CLAUDE.md`: approach, working rules, test design rules, platform lessons.
- `skills/atf-from-story/`: requirement → story, ACs, ATF plan, traceability, build script.
- `skills/story-to-test-plan/`: any story → scenarios, edge cases, negative tests, open questions, traceability (tool-agnostic).
- `skills/defect-writer/`: failed run → product defect, test defect or not yet known, then a bug report, test-fix note or triage checklist.
- `skills/release-report/`: stories, results and defects → covered, failed, at risk, and a Go / Go with conditions / No-go draft for sign-off.
- `skills/test-review/`: any test (ATF, Playwright, manual) → verdict with Must fix / Should fix / Nice to have findings, coverage gaps and what's good. Use it on every AI-written test.
- `templates/`: full test strategy (10 sections, with a filled example: use it for a whole product or program), user story, ATF test plan, naming.
- `scripts/`: dry-run-first background scripts (build a test, reset by name).
- `playbook/`: story-to-test (nine steps), first 30 days, debugging a failing test.
- `docs/test-strategy-template.md`: short test strategy (one to two pages: use it for one feature or story): scope and risks, test layers, when tests run, data and users, entry and exit criteria, metrics. For a whole product or program, use the full `templates/test-strategy.md`.
- `docs/test-authoring.md`: when to write the test (first or after), and seeing every test fail before you trust it.
- `docs/test-gates.md`: what runs on a pull request (story tests + smoke) and what runs nightly (full regression), in any tool.
- `docs/ci-pipelines.md`: plain-language overview of Playwright and ATF in GitHub Actions: workflow basics, secrets, retries and flaky tests, the ATF CI/CD API, running ATF only when it matters, triage, and the branch protection gotcha.
- `ci/`: GitHub Actions template that runs an ATF suite through the CI/CD API.
- `templates/playwright/` and `docs/playwright-setup.md`: Playwright UI and API tests outside ServiceNow, with GitHub Actions workflows: everything on every PR, or a smoke + changed-tests PR gate and a nightly cross-browser matrix.
- `atf-builder/`: Scripted REST API for writing ATF step inputs over REST.
- `courses/instance-scan.html`: Instance Scan course; open it in a browser.
- `examples/change-risk-justification/`: a complete worked example.

## Rules for this repo

- Private. Only my own practice work: no client or employer data.
- No passwords, tokens, instance credentials or keychain values, ever. `.gitignore` blocks the usual files; check `git diff --staged` before each commit.
