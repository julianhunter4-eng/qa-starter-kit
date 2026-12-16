# Diagrams: how the team tests

Eight pictures of the test approach in this kit. GitHub draws them from the Mermaid text below, so edit the text to change a picture. Each one links to the doc that explains it in full.

## 1. From story to release

The path every change takes. Details: `docs/test-strategy-template.md`, `docs/ci-pipelines.md`, `templates/atf-pipeline/`.

```mermaid
flowchart LR
    A["1. Story and acceptance criteria"] --> B["2. Risk and strategy"]
    B --> C["3. Test plan"]
    C --> D["4. Build the tests<br/>(fail first)"]
    D --> E["5. Pull request gate<br/>PR Gate suite: smoke + stories in flight<br/>red blocks the merge"]
    E --> F["6. Merge and promote<br/>Instance Scan gate on new Critical/High<br/>then UAT"]
    F --> G["7. Nightly regression<br/>Full Regression + Playwright cross-browser<br/>flaky tests go to Quarantine"]
    G --> H["8. Release report<br/>Go / Go with conditions / No-go"]
```

## 2. Test layers

Test at the lowest layer that can prove the behaviour. Details: `docs/test-strategy-template.md`.

```mermaid
flowchart TB
    U["UAT<br/>business sign-off against the acceptance criteria"]
    P["Playwright UI and API<br/>smoke on every PR, full browser matrix nightly"]
    F["ATF form tests<br/>nightly, on a scheduled Client Test Runner"]
    S["ATF server tests<br/>every PR, no browser"]
    U --- P --- F --- S
```

## 3. Guardrails

The rules every test and pipeline follows. Details: `CLAUDE.md`.

```mermaid
flowchart LR
    R(("Guardrails"))
    R --> G1["Impersonate a realistic role such as itil, never admin"]
    R --> G2["Tests create their own data"]
    R --> G3["Every escaped defect becomes a test"]
    R --> G4["Flaky tests are fixed or quarantined within a week"]
    R --> G5["AI-written tests are reviewed before merge"]
    R --> G6["Secrets live in GitHub, never in code"]
    R --> G7["Tests are edited only in dev"]
    R --> G8["Full regression before every upgrade"]
```

## 4. Suite design

How ATF suites nest. Details: `templates/test-naming.md`, `docs/atf-pipeline-setup.md`.

```mermaid
flowchart TB
    FR["Full Regression<br/>nightly, before a release, after an upgrade"]
    PG["PR Gate"]
    SM["Smoke"]
    CR["Current release<br/>(one child suite per story)"]
    AR["Area suites"]
    I["Incident"]
    C["Change"]
    PR["Problem"]
    CA["Catalog"]
    Q["Quarantine<br/>runs on nothing"]
    FR --> PG
    FR --> AR
    PG --> SM
    PG --> CR
    AR --> I
    AR --> C
    AR --> PR
    AR --> CA
    CR -. "after release, a story's suite moves under its area" .-> AR
```

## 5. Risk-based strategy

How much testing a change gets. Details: `docs/test-strategy-template.md`, `templates/test-strategy.md`.

```mermaid
flowchart LR
    A["Find the risks"] --> B["Score impact x likelihood"]
    B --> C{"Risk level"}
    C -- High --> H["Automated + exploratory"]
    C -- Medium --> M["Automated"]
    C -- Low --> L["Smoke only"]
    H --> D["Pick the lowest layer that proves it"]
    M --> D
    L --> D
    D --> E["Entry and exit criteria"]
    E --> F["Metrics: requirement coverage, defect escape rate,<br/>pass and flaky rate, automation coverage"]
```

## 6. CI pipeline for ATF

What the GitHub Actions workflow in `ci/atf-suite.yml` does on each pull request. Details: `ci/README.md`, `docs/ci-pipelines.md`.

```mermaid
flowchart LR
    T["Trigger: pull request or manual run"] --> CH{"Changes that need tests?"}
    CH -- "docs only" --> SK["Skip"]
    CH -- yes --> DP["Apply the branch<br/>(deploy user)"]
    DP --> AT["Run the ATF server suite<br/>(CI user), poll until done,<br/>fail on any failure"]
    AT --> RS["Reset, always<br/>switch changes off, never delete"]
    RS --> PC["Check result on the PR"]
```

One run at a time (a concurrency group), so two pull requests don't change the same instance at once. Form tests need a browser, so they run on a scheduled runner, not in this workflow.

## 7. Story to test with a coding agent

How the `atf-from-story` skill fits into review. Details: `skills/atf-from-story/SKILL.md`, `examples/change-risk-justification/`.

```mermaid
flowchart TB
    R["Requirement"] --> D["Skill drafts the story and acceptance criteria<br/>(reads the instance read-only)"]
    D --> V{"Reviewer: one behaviour per criterion?"}
    V -- no --> Q["Open questions back to the business"]
    Q --> D
    V -- yes --> B["Skill writes the build script<br/>(DRY_RUN on by default)"]
    B --> DR{"Dry run: every lookup passes,<br/>nothing written?"}
    DR -- no --> FX["Fix the script"]
    FX --> DR
    DR -- yes --> FF["Fail first: fix off,<br/>test red at the expected step"]
    FF --> GR["Fix on: test green"]
    GR --> PRQ["Branch and pull request<br/>CI runs the server suite"]
```

## 8. Who can do what

Accounts and roles for the pipeline. Details: `ci/README.md`, `docs/atf-pipeline-setup.md`.

```mermaid
flowchart TB
    GS["GitHub secrets<br/>the only place CI passwords live"]
    CI["CI ATF user<br/>sn_cicd.sys_ci_automation + atf_test_designer<br/>runs suites, can't change Business Rules or UI Policies<br/>impersonates an itil test user, never admin"]
    DU["Deploy user<br/>machine identity<br/>business_rule_admin + ui_policy_admin only<br/>no ATF roles"]
    DEV["Developers<br/>build in dev only<br/>never run reset scripts in CI"]
    GS --> CI
    GS --> DU
    GRP["Roles come from a group<br/>(Instance Scan flags direct role assignment)"]
    GRP -.-> CI
    GRP -.-> DU
```

**Watch item:** `atf_test_designer` can add Run Server Side Script steps, which run as server code. Scope that role down, or limit who holds it, on any shared instance.
