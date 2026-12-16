# QA starter kit

My portable testing setup for any test engineer or test architect role: the approach, skills, templates, scripts and playbooks I use to go from a user story to a passing, automated test, on ServiceNow (ATF), on web apps and APIs (Playwright), or on a new platform. Clone it on day one so any Claude Code instance starts with how I work.

## Day one

1. Check the employer's AI and source-control policy before using this kit with their systems, repos or tickets.
2. Clone the repo and open Claude Code in it. It reads `CLAUDE.md` automatically.
3. Install the skills: `cp -R skills/* ~/.claude/skills/`
4. Follow `playbook/first-30-days.md`.

## Contents

### Any platform

- `CLAUDE.md`: how I work, working rules, test design rules, naming, and a section per platform.
- `skills/story-to-test-plan/`: any story → scenarios, edge cases, negative tests, open questions, traceability.
- `skills/test-review/`: any test (ATF, Playwright, manual) → verdict with Must fix / Should fix / Nice to have findings, coverage gaps and what's good. Use it on every AI-written test.
- `skills/defect-writer/`: failed run → product defect, test defect or not yet known, then a bug report, test-fix note or triage checklist.
- `skills/release-report/`: stories, results and defects → covered, failed, at risk, and a Go / Go with conditions / No-go draft for sign-off.
- `playbook/`: story to test (nine steps), first 30 days on a new product, debugging a failing test. Each has the general steps, then ServiceNow and Playwright specifics.
- `templates/`: full test strategy (10 sections, with a filled example: use it for a whole product or program), user story, test naming.
- `docs/test-strategy-template.md`: short test strategy (one to two pages: use it for one feature or story): scope and risks, test layers, when tests run, data and users, entry and exit criteria, metrics.
- `docs/test-authoring.md`: when to write the test (first or after), and seeing every test fail before you trust it.
- `docs/test-gates.md`: what runs on a pull request (story tests + smoke) and what runs nightly (full regression), in any tool.
- `docs/ci-pipelines.md`: plain-language overview of Playwright and ATF in GitHub Actions: workflow basics, secrets, retries and flaky tests, running only when it matters, leaving a shared environment as you found it, triage, and the branch protection gotcha.
- `docs/bring-kit-to-new-job.md`: getting the kit onto a work machine.

### ServiceNow (ATF)

- `skills/atf-from-story/`: requirement → story, ACs, ATF plan, traceability, build script.
- `templates/atf-test-plan.md`, `templates/atf-pipeline/`: ATF test plan; merge-gate, nightly and release workflows.
- `docs/atf-pipeline-setup.md`, `docs/github-flow-and-atf-cicd.md`, `docs/how-atf-tests-travel.md`: setting up ATF in CI/CD, and how tests move between instances.
- `ci/`: GitHub Actions template that runs an ATF suite through the CI/CD API.
- `scripts/`: dry-run-first background scripts (build a test, reset by name).
- `atf-builder/`: Scripted REST API for writing ATF step inputs over REST.
- `courses/instance-scan.html`: Instance Scan course; open it in a browser.
- `examples/change-risk-justification/`: a complete worked example.

### Playwright (web UI and API)

- `templates/playwright/` and `docs/playwright-setup.md`: Playwright UI and API tests, with GitHub Actions workflows: everything on every PR, or a smoke + changed-tests PR gate and a nightly cross-browser matrix. Includes an ATF side-by-side table.

### A new platform

Start with the "Any platform" files and the "anything else" section of `CLAUDE.md`. Once something is proven on a real run, add its own section here and in `CLAUDE.md`.

## Diagrams

- [Test architecture and framework](https://lucid.app/lucidchart/3e652933-ca92-4794-a2fb-1050e0225d61/edit) (Lucidchart): the kit's approach as pictures, one tab each for the architecture, test strategy, strategy reference, CI pipeline, story to test, and who can do what. The diagram is private to my Lucid account, so the link opens only when I'm signed in.

## Rules for this repo

- Private. Only my own practice work: no client or employer data.
- No passwords, tokens, instance credentials or keychain values, ever. `.gitignore` blocks the usual files; check `git diff --staged` before each commit.
