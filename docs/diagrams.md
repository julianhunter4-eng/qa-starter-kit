# Diagrams: how the team tests

Eight pictures of the test approach in this kit. GitHub draws them from the Mermaid text below, so edit the text to change a picture. Each one links to the doc that explains it in full.

## 1. From story to release

The path every change takes. Details: `docs/test-strategy-template.md`, `docs/ci-pipelines.md`, `templates/atf-pipeline/`.

```mermaid
%%{init: {"htmlLabels": false, "themeVariables": {"fontSize": "14px"}, "themeCSS": ".edgeLabel rect { opacity: 1 !important; }", "markdownAutoWrap": false, "flowchart": {"htmlLabels": false, "wrappingWidth": 400}}}%%
flowchart LR
    A["1. Story and<br/>acceptance criteria"] --> B["2. Risk and<br/>strategy"]
    B --> C["3. Test plan"]
    C --> D["4. Build the tests<br/>(fail first)"]
    D --> E["5. Pull request gate<br/>PR Gate suite: smoke<br/>+ stories in flight<br/>red blocks the merge"]
    E --> F["6. Merge and promote<br/>Instance Scan gate on<br/>new Critical or High<br/>then UAT"]
    F --> G["7. Nightly regression<br/>Full Regression +<br/>Playwright cross-browser<br/>flaky tests go<br/>to Quarantine"]
    G --> H["8. Release report<br/>Go, Go with conditions,<br/>or No-go"]
```

## 2. Test layers

Test at the lowest layer that can prove the behaviour. Details: `docs/test-strategy-template.md`.

```mermaid
%%{init: {"htmlLabels": false, "themeVariables": {"fontSize": "14px"}, "themeCSS": ".edgeLabel rect { opacity: 1 !important; }", "markdownAutoWrap": false, "flowchart": {"htmlLabels": false, "wrappingWidth": 400}}}%%
flowchart TB
    U["UAT<br/>business sign-off against<br/>the acceptance criteria"]
    P["Playwright UI and API<br/>smoke on every PR,<br/>full browser matrix nightly"]
    F["ATF form tests<br/>nightly, on a scheduled<br/>Client Test Runner"]
    S["ATF server tests<br/>every PR, no browser"]
    U --- P --- F --- S
```

## 3. Guardrails

The rules every test and pipeline follows. Details: `CLAUDE.md`.

```mermaid
%%{init: {"htmlLabels": false, "themeVariables": {"fontSize": "14px"}, "themeCSS": ".edgeLabel rect { opacity: 1 !important; }", "markdownAutoWrap": false, "flowchart": {"htmlLabels": false, "wrappingWidth": 400}}}%%
flowchart LR
    R(("Guardrails"))
    R --> G1["Impersonate a realistic role<br/>such as itil, never admin"]
    R --> G2["Tests create<br/>their own data"]
    R --> G3["Every escaped defect<br/>becomes a test"]
    R --> G4["Flaky tests are fixed or<br/>quarantined within a week"]
    R --> G5["AI-written tests are<br/>reviewed before merge"]
    R --> G6["Secrets live in GitHub,<br/>never in code"]
    R --> G7["Tests are edited<br/>only in dev"]
    R --> G8["Full regression<br/>before every upgrade"]
```

## 4. Suite design

How ATF suites nest. Details: `templates/test-naming.md`, `docs/atf-pipeline-setup.md`.

```mermaid
%%{init: {"htmlLabels": false, "themeVariables": {"fontSize": "14px"}, "themeCSS": ".edgeLabel rect { opacity: 1 !important; }", "markdownAutoWrap": false, "flowchart": {"htmlLabels": false, "wrappingWidth": 400}}}%%
flowchart TB
    FR["Full Regression<br/>nightly, before a release,<br/>after an upgrade"]
    PG["PR Gate"]
    SM["Smoke"]
    CR["Current release<br/>(one child suite<br/>per story)"]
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
    CR -. "after release, a story's<br/>suite moves under its area" .-> AR
```

## 5. Risk-based strategy

How much testing a change gets. Details: `docs/test-strategy-template.md`, `templates/test-strategy.md`.

```mermaid
%%{init: {"htmlLabels": false, "themeVariables": {"fontSize": "14px"}, "themeCSS": ".edgeLabel rect { opacity: 1 !important; }", "markdownAutoWrap": false, "flowchart": {"htmlLabels": false, "wrappingWidth": 400}}}%%
flowchart LR
    A["Find the risks"] --> B["Score impact<br/>x likelihood"]
    B --> C{"Risk level"}
    C -- High --> H["Automated +<br/>exploratory"]
    C -- Medium --> M["Automated"]
    C -- Low --> L["Smoke only"]
    H --> D["Pick the lowest layer<br/>that proves it"]
    M --> D
    L --> D
    D --> E["Entry and<br/>exit criteria"]
    E --> F["Metrics: requirement coverage,<br/>defect escape rate,<br/>pass and flaky rate,<br/>automation coverage"]
```

## 6. CI pipeline for ATF

What the GitHub Actions workflow in `ci/atf-suite.yml` does on each run. Details: `ci/README.md`, `docs/ci-pipelines.md`.

```mermaid
%%{init: {"htmlLabels": false, "themeVariables": {"fontSize": "14px"}, "themeCSS": ".edgeLabel rect { opacity: 1 !important; }", "markdownAutoWrap": false, "flowchart": {"htmlLabels": false, "wrappingWidth": 400}}}%%
flowchart LR
    T["Trigger"] -- "pull request or<br/>push to main" --> CH{"Changed files<br/>affect the instance?"}
    T -- "manual run" --> ST
    CH -- "no, docs only" --> SK["Skip<br/>(counts as passing)"]
    CH -- yes --> ST["Start the ATF suite<br/>(CI user)"]
    ST --> W["Wait for the result<br/>(poll until done)"]
    W --> RP["Report pass or fail:<br/>any failed test<br/>fails the check"]
    RP --> PC["Check result<br/>on the PR"]
```

Runs queue one at a time (a concurrency group), so two suites never run on the same instance at once. Form tests need a browser, so they run on a scheduled runner, not in this workflow.

## 7. Story to test with a coding agent

How the `atf-from-story` skill fits into review. Details: `skills/atf-from-story/SKILL.md`, `examples/change-risk-justification/`.

```mermaid
%%{init: {"htmlLabels": false, "themeVariables": {"fontSize": "14px"}, "themeCSS": ".edgeLabel rect { opacity: 1 !important; }", "markdownAutoWrap": false, "flowchart": {"htmlLabels": false, "wrappingWidth": 400}}}%%
flowchart TB
    R["Requirement"] --> D["Skill drafts the story<br/>and acceptance criteria<br/>(reads the instance<br/>read-only)"]
    D --> V{"Reviewer: one<br/>behaviour per<br/>criterion?"}
    V -- no --> Q["Open questions back<br/>to the business"]
    Q --> D
    V -- yes --> B["Skill writes the<br/>build script<br/>(DRY_RUN on by default)"]
    B --> DR{"Dry run: every<br/>lookup passes,<br/>nothing written?"}
    DR -- no --> FX["Fix the script"]
    FX --> DR
    DR -- yes --> FF["Fail first: rule off,<br/>test red at the<br/>expected step"]
    FF --> GR["Rule on:<br/>test green"]
    GR --> PRQ["Branch and pull request<br/>CI runs the server suite"]
```

## 8. Who can do what

Accounts and roles for the pipeline. Details: `ci/README.md`, `docs/atf-pipeline-setup.md`.

```mermaid
%%{init: {"htmlLabels": false, "themeVariables": {"fontSize": "14px"}, "themeCSS": ".edgeLabel rect { opacity: 1 !important; }", "markdownAutoWrap": false, "flowchart": {"htmlLabels": false, "wrappingWidth": 400}}}%%
flowchart TB
    GS["GitHub secrets<br/>the only place<br/>CI passwords live"]
    CI["CI ATF user<br/>sn_cicd.sys_ci_automation<br/>+ atf_test_designer<br/>runs suites, can't change<br/>Business Rules or UI Policies<br/>impersonates an itil<br/>test user, never admin"]
    DU["Deploy user<br/>machine identity<br/>business_rule_admin +<br/>ui_policy_admin only<br/>no ATF roles"]
    DEV["Developers<br/>build in dev only<br/>never run reset<br/>scripts in CI"]
    GS --> CI
    GS --> DU
    GRP["Roles come from a group<br/>(Instance Scan flags<br/>direct role assignment)"]
    GRP -.-> CI
    GRP -.-> DU
```

**Watch item:** `atf_test_designer` can add Run Server Side Script steps, which run as server code. Scope that role down, or limit who holds it, on any shared instance.
