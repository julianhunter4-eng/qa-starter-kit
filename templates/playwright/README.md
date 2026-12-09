# Playwright starter

A working Playwright project with UI and API tests and a GitHub Actions workflow. It comes from my Playwright lab, where every test was run red first and then green, locally and in CI. The walkthrough is in `docs/playwright-setup.md`.

| File | Copy to | What it does |
| --- | --- | --- |
| `package.json`, `package-lock.json` | repo root | Pinned versions: `@playwright/test` 1.65.2, `json-server` 1.0.0-beta.15 |
| `playwright.config.ts` | repo root | UI tests in three browser projects (`chromium`, `firefox`, `webkit`) and API tests once in `api` (no browser); a `webServer` that starts json-server from fresh seed data; CI settings (retries 2, workers 1, trace on first retry); a Mac-only fix so Firefox launches on macOS 27 |
| `gitignore` | `.gitignore` | Rename it with the dot. Skips `node_modules`, reports, `api/db.json` and `.DS_Store` |
| `pages/todo-page.ts` | `pages/` | Page object: the page's locators and actions (`addTodo`, `toggle`, `delete`…) in one place. Tests keep every `expect` |
| `tests/todo.spec.ts` | `tests/` | UI examples against the public TodoMVC demo, written with the page object: add, complete and filter, and a negative test |
| `tests/api.spec.ts` | `tests/` | API examples: create, re-read, delete and prove it's gone (404); a missing item returns 404 |
| `api/db.seed.json` | `api/` | Seed data for the local json-server |
| `workflows/playwright.yml` | `.github/workflows/` | Runs every test on each PR and push to `main`, and uploads the HTML report with traces as an artifact, even when tests fail |

## Swap before real use

- **UI tests:** write one page object per real page (copy the shape of `pages/todo-page.ts`), then replace the TodoMVC tests.
- **Browsers:** all three run on every PR here. On a bigger suite, run `chromium` on PRs and all three nightly.
- **API tests:** point the `api` project's `baseURL` at the real API, or keep json-server as a stand-in. If the real API needs a login, read it from a repository secret through an environment variable. Never write a token into these files.
- **Node version:** the workflow uses `lts/*`. Pin it if the team pins one.

## Status

Updated Dec 9, 2026: cross-browser and the page object, proven in the lab with 41 results green on macOS and on GitHub's `ubuntu-latest` (13 UI tests × 3 browsers + 2 API tests). This template keeps the first 3 UI tests, so it runs 11.

Proven in the lab on Dec 8, 2026: 5 of 5 passing on macOS and on GitHub's `ubuntu-latest`, with a deliberate CI failure in between (red, report artifact with the trace, then green). Branch protection was not turned on there, so the check doesn't block merges until you require it.
