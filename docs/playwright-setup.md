# Playwright setup

How to stand up UI and API test automation with Playwright, run it on every pull request, and explain it in ServiceNow terms. The starter files are in `templates/playwright/`.

## The big picture

```mermaid
flowchart LR
    P[Pull request] --> A[GitHub Actions<br/>fresh ubuntu machine]
    A --> C[checkout the PR's code<br/>npm ci<br/>install Chromium]
    C --> W[webServer starts json-server<br/>from fresh seed data]
    W --> U[UI tests<br/>chromium project]
    W --> I[API tests<br/>api project, no browser]
    U --> R[HTML report + traces<br/>uploaded as an artifact]
    I --> R
    R --> K[pass / fail check on the PR]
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
npx playwright install chromium
npx playwright test
```

## 3. Write UI tests

The shape of every test: **FIND** an element, **DO** something, **CHECK** the result.

- **Find with locators that read like the page:** `getByRole('checkbox')`, `getByPlaceholder(...)`, `getByTestId(...)`. Narrow a list with `.filter({ hasText: ... })` and chain to look inside one item.
- **Don't add sleeps.** Actions wait for the element, and `expect` retries for 5 seconds. A slow failure (about 5 s) usually means the check is wrong or the element never appeared.
- **`test.beforeEach`** runs before every test; each test still gets its own fresh page.
- **Negative tests** prove something didn't happen: `toHaveCount(0)`, `toBeHidden()`.
- **Fail first:** run each new test once with a deliberately wrong expectation and see it go red, then fix it.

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
2. On a branch, add `.github/workflows/playwright.yml`, push, and open a PR. The first run shows as a check on the PR.
3. **Fail first in CI:** push one wrong expectation to the PR, watch it go red, download the `playwright-report` artifact and open the trace (`npx playwright show-report <folder>`, then the retry tab, then Trace). Fix it and watch it go green.
4. **Make it a gate:** Settings > Branches > add a rule for `main`, require status checks, and pick the `test` job. Until then the check reports but doesn't block.

What `CI=true` changes through the config: `retries: 2` (a test that passes on retry is reported **flaky**, not green), `workers: 1`, `trace: 'on-first-retry'`, and `webServer` never reuses a server.

## 6. Everyday commands

| Command | What it does |
| --- | --- |
| `npx playwright test` | Run all tests, headless |
| `npx playwright test --ui` | UI mode: pick tests, watch each step, time-travel through them |
| `npx playwright test --headed` | Show the browser while tests run |
| `npx playwright test --project=api` | Only the API tests |
| `npx playwright test --project=chromium` | Only the UI tests |
| `npx playwright test --trace on` | Record a trace for every test |
| `npx playwright show-report` | Open the last HTML report (keeps running until Ctrl+C) |
| `npx playwright codegen <url>` | Record clicks into test code: a starting point, always reviewed |

## 7. ATF side by side

| Playwright | ATF |
| --- | --- |
| `page.goto` + `fill` + `press` | Open a New Form, Set Field Values, Submit a Form |
| `expect(...).toHaveText` | Field Values Validation |
| Negative test (`toHaveCount(0)`) | Submit a Form with "Form submission canceled in browser" |
| `request.post` + `expect(status)` | Send REST Request – Inbound, Assert Status Code, Assert JSON Response Payload Element |
| GET after POST | Re-reading a record with a fresh GlideRecord |
| `webServer` from fresh seed data | ATF rolling back what a test created |
| Trace viewer | Step results and screenshots in the Test Results |
| Workflow tests **the PR's own code** on a fresh machine | Workflow tests **the instance's live state**, so the branch is applied to a test instance first |

Line for interviews: "Same gate pattern in both: PR, automated tests, a pass or fail check, and a report as evidence. In Playwright the code under test lives in the repo. In ServiceNow you push the app to an instance first, then run ATF against it."
