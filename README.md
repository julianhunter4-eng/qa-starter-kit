# QA starter kit

A testing starter kit for a QA team: the approach, skills, templates, scripts and playbooks for going from a user story to a passing, automated test, on ServiceNow (ATF), on web apps and APIs (Playwright), or on a new platform. Open Claude Code in this repo and it starts from the team's testing rules in `CLAUDE.md`.

## Day one

1. Check the company's AI and source-control policy before using this kit with its systems, repos or tickets.
2. Clone the repo and open Claude Code in it. It reads `CLAUDE.md` automatically.
3. Install the skills: `cp -R skills/* ~/.claude/skills/`
4. Point the kit at your instance: `docs/new-instance-checklist.md`.
5. Follow `playbook/first-30-days.md`.
6. Before your first change to the kit, read `CONTRIBUTING.md`.

## Contents

### Any platform

- `CLAUDE.md`: how the team works with a coding agent: working rules, test design rules, naming, and a section per platform.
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
- `docs/diagrams.md`: the approach as diagrams (flow, test layers, suites, CI pipeline, story to test with AI, who can do what). They render on GitHub and anyone can edit them.
- `docs/new-instance-checklist.md`: every value to check or change when the kit meets a new instance or app.
- `docs/bring-kit-to-new-job.md`: moving the kit from a personal repo into a company repo.

### ServiceNow (ATF)

- `skills/atf-from-story/`: requirement → story, ACs, ATF plan, traceability, build script.
- `templates/atf-test-plan.md`, `templates/atf-pipeline/`: ATF test plan; merge-gate, nightly and release workflows.
- `docs/atf-pipeline-setup.md`, `docs/github-flow-and-atf-cicd.md`, `docs/how-atf-tests-travel.md`: setting up ATF in CI/CD, and how tests move between instances.
- `ci/`: GitHub Actions template that runs an ATF suite through the CI/CD API.
- `scripts/`: dry-run-first background scripts (build a test, reset by name).
- `atf-builder/`: Scripted REST API for writing ATF step inputs over REST.
- `courses/instance-scan.html`: Instance Scan guide with hands-on exercises; open it in a browser.
- `examples/change-risk-justification/`: a complete worked example.

### Playwright (web UI and API)

- `templates/playwright/` and `docs/playwright-setup.md`: Playwright UI and API tests, with GitHub Actions workflows: everything on every PR, or a smoke + changed-tests PR gate and a nightly cross-browser matrix. Includes an ATF side-by-side table.

### A new platform

Start with the "Any platform" files and the "anything else" section of `CLAUDE.md`. Once something is proven on a real run, add its own section here and in `CLAUDE.md`.

## Rules for this repo

- No passwords, tokens, instance credentials or keychain values, ever. `.gitignore` blocks the usual files; check `git diff --staged` before each commit.
- No customer data or production records. Examples use synthetic data or the vendor's demo data.
- Every change goes through a pull request and a review. See `CONTRIBUTING.md`.
