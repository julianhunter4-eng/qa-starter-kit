# Playwright setup

How to stand up UI and API test automation with Playwright, run it on every pull request, and explain it in ServiceNow terms. The starter files are in `templates/playwright/`.

## The big picture

```mermaid
%%{init: {"htmlLabels": false, "themeVariables": {"fontSize": "14px"}, "themeCSS": ".edgeLabel rect { opacity: 1 !important; }", "markdownAutoWrap": false, "flowchart": {"htmlLabels": false, "wrappingWidth": 400}}}%%
flowchart LR
    P["Pull request"] --> A["GitHub Actions<br/>fresh Ubuntu machine"]
    A --> C["Check out the PR's code,<br/>npm ci, install browsers"]
    C --> W["webServer starts<br/>json-server from<br/>fresh seed data"]
    W --> U["UI tests<br/>Chromium, Firefox,<br/>WebKit"]
    W --> I["API tests<br/>api project,<br/>no browser"]
    U --> Rp["HTML report and traces<br/>uploaded as an artifact"]
    I --> Rp
    Rp --> K["Pass or fail<br/>check on the PR"]
```

## 1. Prerequisites

- **Node.js LTS** from https://nodejs.org (on a Mac, the `.pkg`). Check with `node --version` and `npm --version`.
- **git** and the GitHub CLI `gh`, signed in, for step 5.

## 2. Create the project

Either start from nothing:

```bash
mkdir my-tests && cd my-tests && git init
npm init playwright@latest -- --quiet --lang=ts --browser=chromium
```

Or copy `templates/playwright/` (rename `gitignore` to `.gitignore`, and move `workflows/` to `.github/workflows/`), then:

```bash
npm ci
npx playwright install chromium firefox webkit
npx playwright test
```

## 3. Write UI tests

The shape of every test: **FIND** an element, **DO** something, **CHECK** the result.

- **Find with locators that read like the page:** `getByRole('checkbox')`, `getByPlaceholder(...)`, `getByTestId(...)`. Narrow a list with `.filter({ hasText: ... })` and chain to look inside one item.
- **Don't add sleeps.** Actions wait for the element, and `expect` retries for 5 seconds. A slow failure (about 5 s) usually means the check is wrong or the element never appeared.
- **`test.beforeEach`** runs before every test; each test still gets its own fresh page.
- **Negative tests** prove something didn't happen: `toHaveCount(0)`, `toBeHidden()`.
- **Fail first:** run each new test once with a deliberately wrong expectation and see it go red, then fix it. See `docs/test-authoring.md`.
- **Watch it, then keep the record:** run new tests in UI mode (`--ui`) to see every step with before and after snapshots, like watching in the Client Test Runner. After the full run, open the HTML report (`show-report`): that's the Test Results record you'd attach as release evidence.
- **Check where the data lives:** after a save, read the stored data (an API GET, or `page.evaluate` for browser storage), not only the screen.
- **Plain values don't retry:** `await expect(locator)` waits and retries; `expect(value)` reads once. For a value that may arrive a moment later, use `expect.poll(() => ...)`.
- **`toHaveText` ignores spaces at the start and end.** If spaces matter (trimming), also check the raw text: `expect.poll(() => locator.allTextContents()).toEqual([...])`.

### Page objects

A page object is a class that knows how to work one page: its **locators** (where things are) and **actions** (what a user does). Tests call `todoPage.addTodo('...')` instead of repeating the same three lines, so a page change is fixed in one place. Keep every `expect` in the tests, so each test still shows what it proves. See `templates/playwright/pages/todo-page.ts`. ATF parallel: a custom step configuration you build once and reuse.

### Data-driven tests

Put inputs and expected results in an array and loop over it to create one test per row: each row passes or fails on its own. Choose rows as equivalence partitions (plain, trimmed, special characters, accents and emoji, long). ATF parallel: a parameterized test with data sets.

## 4. Write API tests

The `request` fixture sends HTTP calls with no browser:

```ts
test('create, read and delete', async ({ request }) => {
  const created = await request.post('/todos', { data: { title } });
  expect(created.status()).toBe(201);
  // ...then GET it again, DELETE it, and expect a 404
});
```

- A **separate project** (`api`) with a `baseURL` keeps API tests away from the browser.
- **`webServer`** in the config starts the API before the run (here json-server, from a fresh copy of the seed file) and stops it after.
- **Re-read after a write**, and **prove a delete** with a 404. Use a unique value (`Date.now()`) so parallel tests don't share data.
- API tests run in about 30 ms; UI tests take about 600 ms. Check most rules at the API level and keep a smaller set of UI tests for what users see and click.

## 5. Run it on every pull request

1. Push the project to a private repo: `gh repo create OWNER/NAME --private --source . --remote origin --push`.
2. On a branch, add the workflows, push, and open a PR. The first run shows as a check on the PR. Pick one setup:
   - **Small suite:** `playwright.yml` runs everything on every PR (job `test`).
   - **Split, once the suite is slow:** `pr-smoke.yml` (job `smoke`) on every PR, and `nightly-full.yml` (job `full`) nightly and from the Run workflow button. See "Smoke on PRs, full regression nightly" below and `docs/test-gates.md`.
3. **Fail first in CI:** push one wrong expectation to the PR, watch it go red, download the `playwright-report` artifact and open the trace (`npx playwright show-report <folder>`, then the retry tab, then Trace). Fix it and watch it go green.
4. **Make it a gate:** Settings > Branches > add a rule for `main`, require status checks, and pick the gate's job (`test` or `smoke`). Until then the check reports but doesn't block. Also require branches to be up to date and include administrators. Free private repos can't use branch protection (GitHub answers 403); it needs a paid plan or a public repo.
5. **Renaming the job renames the check.** If the required check is `test` and the job becomes `smoke`, every PR waits forever for "test: Expected, waiting for status". Change the required check in the same change.

### Cross-browser

Each UI test runs in every browser project: `chromium` (Chrome, Edge), `firefox`, and `webkit` (Safari's engine, and every browser on iPhone). The API project runs once. Playwright's WebKit is not Safari itself, so a real iPhone check still matters. On a large suite, run `chromium` on every PR and all three nightly and before release.

**macOS 27 and Firefox:** Playwright's Firefox can quit at launch with "Could not find profile folder", because macOS privacy protection blocks the real `~/Library/Application Support/Firefox`. The template's config gives Firefox an empty stand-in home folder (`CFFIXED_USER_HOME`) on Macs only. Every test failing in 0 to 1 ms means the browser never started: a setup problem, not a test result.

**CI install timeouts:** installing three browsers downloads many Linux libraries. If the install step is cancelled at the job's time limit, the tests were skipped, not failed: rerun once. If it keeps happening, run in the Playwright container (below).

### Smoke on PRs, full regression nightly

- **Tag the gate's tests:** `test('add a to-do', { tag: '@smoke' }, async () => …)`. The tag shows in reports. Pick them with the smoke-fit test in `docs/test-gates.md`.
- **`pr-smoke.yml` runs two things:** `--grep @smoke` (critical paths, Chromium + API), then `--only-changed=origin/main`, the story's own tests. Both are in one job, so either failing turns the `smoke` check red; the second runs even if the first failed (`if: !cancelled()`), and each writes its own report folder (`PLAYWRIGHT_HTML_OUTPUT_DIR`) so the second doesn't overwrite the first.
- **`--only-changed` works on whole files:** it runs every test in the test files the branch changed, plus test files that import a changed file (change a page object and every test using it runs). It can't see app changes the tests don't import, which is why smoke always runs too. It needs the full history (`fetch-depth: 0`), and `--pass-with-no-tests` so a PR with no test changes still passes.
- **`nightly-full.yml` has no `push` trigger:** with several merges a day, a full run per merge would queue up. So a merge to `main` starts nothing; that's intended, not broken.
- **Scheduled runs:** cron is in UTC, uses `main`'s copy of the workflow, can start late when GitHub is busy, and is turned off after 60 days without activity in a public repo.
- **`concurrency` with `cancel-in-progress: true`** lets only the latest run finish. That's right for Playwright, where each job has its own machine. For ATF it's the opposite: see `docs/atf-pipeline-setup.md`.

### Measure, then speed up: the Playwright container

Time each step before choosing a fix: `gh run view <id> --json jobs` gives every step's start and end. In one measured setup, installing browsers was 60 s of an 80 s nightly and 22 to 64 s of a 44 to 89 s PR gate, while the tests took 14 s and 7 s.

- **Caching the browsers (`actions/cache`) doesn't fix it:** it saves the browser download, not the Linux libraries that `--with-deps` installs from Ubuntu's package server, which was the slow, unreliable part. Playwright's docs don't recommend it either.
- **Run in Playwright's image instead:** `container: image: mcr.microsoft.com/playwright:v1.65.2-noble` with `options: --user 1001` (GitHub's runner user, so the job can write to the checkout). Node, all three browsers and their libraries are already in it, so setup-node and the install step go. Measured result: the gate took 33 s and the nightly 45 s, with a steady 20 s image pull instead of a variable install.
- **The tag must match `@playwright/test` in `package-lock.json`.** Update both together, or tests fail with "Executable doesn't exist".

### Matrix: one job per browser

`nightly-full.yml` runs `project: [chromium, firefox, webkit, api]` as a matrix: four jobs on four machines at the same time, shown as `full (chromium)`, `full (firefox)`… A failure names its browser without opening a log.

- **`fail-fast: false`:** otherwise GitHub cancels the other jobs when one fails, and you can't tell one broken browser from all of them.
- **One report name per job** (`full-regression-report-${{ matrix.project }}`), or the uploads collide.
- **Cost:** each job pulls the image, so a tiny suite barely gets faster (42 s vs 45 s); a big one takes about as long as its slowest browser instead of the sum.
- **Proven:** a temporary Firefox-only failure turned only `full (firefox)` red, and the other three still finished green.

### Test a workflow change before it reaches main

A workflow that has a `workflow_dispatch` trigger on `main` can be run from any branch: `gh workflow run nightly-full.yml --ref my-branch` uses the branch's copy of the file. Prove the change there, then merge.

What `CI=true` changes through the config: `retries: 2` (a test that passes on retry is reported **flaky**, not green), `workers: 1`, `trace: 'on-first-retry'`, and `webServer` never reuses a server.

## 6. Everyday commands

| Command | What it does |
| --- | --- |
| `npx playwright test` | Run all tests, headless |
| `npx playwright test --ui` | UI mode: pick tests, watch each step, time-travel through them |
| `npx playwright test --headed` | Show the browser while tests run |
| `npx playwright test --project=api` | Only the API tests |
| `npx playwright test --project=chromium` | Only the UI tests, in Chromium (also `firefox`, `webkit`) |
| `npx playwright test --trace on` | Record a trace for every test |
| `npx playwright show-report` | Open the last HTML report (keeps running until Ctrl+C) |
| `npx playwright codegen <url>` | Record clicks into test code: a starting point, always reviewed |

## 7. ATF side by side

| Playwright | ATF |
| --- | --- |
| `page.goto` + `fill` + `press` | Open a New Form, Set Field Values, Submit a Form |
| `expect(...).toHaveText` | Field Values Validation |
| Negative test (`toHaveCount(0)`) | Submit a Form with "Form submission canceled in browser" |
| Page object (`TodoPage`) | Custom step configuration, reused across tests |
| Data-driven test (one test per row) | Parameterized test with data sets |
| UI mode (`--ui`) | Watching a test run in the Client Test Runner |
| HTML report | The Test Results record, attached as release evidence |
| `request.post` + `expect(status)` | Send REST Request – Inbound, Assert Status Code, Assert JSON Response Payload Element |
| GET after POST | Re-reading a record with a fresh GlideRecord |
| `webServer` from fresh seed data | ATF rolling back what a test created |
| Trace viewer | Step results and screenshots in the Test Results |
| Workflow tests **the PR's own code** on a fresh machine | Workflow tests **the instance's live state**, so the branch is applied to a test instance first |
| `@smoke` tag and `--grep @smoke` | A Smoke suite inside the PR Gate suite |
| `--only-changed`, the story's tests on its PR | The Current release suite inside PR Gate |
| `nightly-full.yml` on a schedule | Full Regression on a schedule (`nightly.yml`) |
| Matrix: one job per browser | One job per instance on each supported release: "passes on Yokohama, fails on Zurich" |
| `cancel-in-progress: true`: each job has its own machine | `cancel-in-progress: false`: runs share one instance, so they queue |
| Playwright container: browsers ready every run | A scheduled Client Test Runner that's always open |

In one line: "Same gate pattern in both: PR, automated tests, a pass or fail check, and a report as evidence. In Playwright the code under test lives in the repo. In ServiceNow you push the app to an instance first, then run ATF against it."
