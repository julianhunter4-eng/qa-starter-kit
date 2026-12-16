# Test strategy template (one to two pages)

A short test strategy for one new feature or story. Copy this file, replace the `<blanks>`, and delete the guidance lines in *italics*. Each section has one small example from a ServiceNow feature: **Justification becomes mandatory when a change's Risk is High.**

- Worked example of the same feature, from story to passing tests: `examples/change-risk-justification/`.
- **Which template?** This short one is for one feature or story. For a whole product or program, use the full 10-section `templates/test-strategy.md` (with `templates/test-strategy-example.md`).

| | |
|---|---|
| Feature | `<name>` |
| Owner | `<QA lead>` |
| Agreed with | `<tech lead, product owner>` |
| Last reviewed | `<date>` |

---

## 1. Scope and risks

**What the feature does:** `<one sentence: the rule, and what happens when it's broken>`

*Example: When a change's Risk is High, Justification is mandatory; a save without it is blocked on the form and on the server.*

**In scope:**
- `<behaviour or component>`

*Example: Business Rule that blocks a High-risk save with no Justification, including REST API, list edit and import saves.*

**Out of scope:** *(each item says why)*
- `<item>`: `<why>`

*Example: CAB approval workflow: a separate process with its own tests.*

**Risk grid**

*Impact: money, compliance, users blocked, data lost. Likelihood: new code, complex logic, integrations, bug history.*
*High + High or Medium = **Highest**. Low + Low = **Lowest**. Not every row can be Highest: if everything is top priority, nothing is.*

| Behaviour | Impact | Likelihood | Priority |
|---|---|---|---|
| `<behaviour>` | `<High / Medium / Low>` | `<High / Medium / Low>` | `<Highest / High / Medium / Low / Lowest>` |
| *Save through REST API with no Justification is blocked* | *High* | *High* | *Highest* |

---

## 2. Test layers (pyramid)

```
        UAT                    few, slow, manual
      UI (ATF form / Playwright)
    API / ATF server-side
  Unit / script                many, fast, automated
```

*Push each check to the lowest layer that can prove it. Business Rules and ACLs belong at the server layer. Only form behaviour (mandatory, visible, read-only) needs UI. UAT checks usability and wording, not rules.*

| Layer | What we check here |
|---|---|
| UAT | `<checks>` |
| UI (ATF form / Playwright) | `<checks>` |
| API / ATF server-side | `<checks>` |
| Unit / script | `<checks, or "None, because ...">` |

*Example (server-side): REST API save with Risk High and no Justification is refused, and 0 records are saved.*
*Example (unit / script): None, because the rule is a simple Business Rule condition with no script include. If logic moves into a script include, add unit tests.*

*"None, because..." is a valid answer. "None" with no reason is not.*

---

## 3. When tests run

**On every PR:** *Highest rows only: fast and reliable. Note any CI skip rules.*
- `<tests>`
- CI skip rules: `<rule, or "none">`

*Example: Server-side ATF tests for the REST API and form-save blocks. ATF skips docs-only PRs.*

**Nightly / before release:** *Medium and Low rows, slower UI tests, UAT.*
- `<tests>`

*Example: Form test that Justification shows as mandatory at High and optional below it; UAT with a change manager before go-live.*

---

## 4. Test data, environments, users

**Data:** `<how tests get and clean up data>`
*Tests create their own records and clean up: ATF rolls back what it creates; API fixtures delete theirs in teardown. Never depend on shared records or another test.*

*Example: Each test creates its own change request; ATF rolls it back after the run.*

**Environments:** `<where each kind of testing happens>`
*Build in dev, CI runs against test, UAT in UAT.*

*Example: Tests built in dev; CI runs the ATF suite on the test instance; UAT on the UAT instance.*

**Users:** `<role the tests run as>`, `<how CI signs in>`
*Impersonate the real role, never admin: admin skips ACLs and hides permission bugs. CI signs in as a separate integration user whose credentials live in GitHub secrets.*

*Example: Tests impersonate an itil user; CI uses a web-service-only integration user.*

---

## 5. Entry and exit criteria

**Entry (ready to test):**
- `<criteria>`

*Example: Acceptance criteria signed off; Business Rule and UI Policy deployed to the test instance; an itil test user exists.*

**Exit (ready to ship):**
- `<criteria>`

*Example: All Highest tests pass in CI; no open Critical or High defects; Medium and Low defects logged with a fix plan; UAT sign-off from a change manager.*

*Use severity, not "no open defects". A rule of zero open defects is never met, so it gets ignored.*

---

## 6. Metrics

*Each metric names the action it drives. A number nobody acts on isn't worth collecting.*

| Metric | Action it drives |
|---|---|
| `<metric>` | `<what we do when it moves>` |
| *CI pass rate on PRs* | *If it drops, sort failures into product vs test defects before merging anything else.* |
| *Flaky tests (passed only on retry)* | *Fix or quarantine within the sprint, so the team keeps trusting red runs.* |
| *Defect leakage (bugs found in UAT or production)* | *Add a test at the lowest layer that could have caught it.* |
