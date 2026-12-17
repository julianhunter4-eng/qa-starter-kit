# How ATF Tests Travel: From Story to Production

How a story's ATF tests are built, where they live, and how ServiceNow and GitHub work together to run them. Pairs with [github-flow-and-atf-cicd.md](github-flow-and-atf-cicd.md).

Worked example used throughout:

> When a Normal change has Risk = High, Justification must be filled in before it can be saved.

## Two systems, two jobs

- **ServiceNow builds and runs.** The dev instance is where the fix and the tests are built. A test instance is where the automated check runs.
- **GitHub stores and decides.** It holds the official copy, runs the Action, and allows or blocks the merge.

They talk in only two places:

1. **Studio to GitHub:** Studio's source control commits the scoped app (fix and tests) to a branch as XML.
2. **GitHub Action to ServiceNow:** the Action calls the test instance's CI/CD API: load this branch, run this suite, report the result.

```mermaid
%%{init: {"htmlLabels": false, "themeVariables": {"fontSize": "14px"}, "themeCSS": ".edgeLabel rect { opacity: 1 !important; }", "markdownAutoWrap": false, "flowchart": {"htmlLabels": false, "wrappingWidth": 400}}}%%
flowchart TD
    A["Dev instance<br/>Dev builds the fix,<br/>QA builds the tests"] -->|Studio commit| B["GitHub branch<br/>and pull request"]
    B -->|"PR opened or new push"| C["GitHub Action"]
    C -->|"apply_changes,<br/>run suite"| D["Test instance<br/>loads the branch,<br/>runs ATF"]
    D -->|results| E["Pull request check<br/>green or red"]
    E -->|"approved + green"| F["Merge to main"]
    E -->|"red: fix on<br/>the same branch"| A
```

## The flow end to end

1. **Story ready:** BA and QA agree the acceptance criteria before development starts.
2. **Test plan:** QA turns each criterion into tests.
3. **Developer builds the fix** in the dev instance, inside the story's scoped app or update set.
4. **QA builds the tests** in the same scoped app or update set, so they travel with the fix.
5. **Pull request:** the developer commits from Studio to a branch and opens a PR. The Action runs the suite on a test instance and reports the result as the PR's check.
6. **Merge:** reviewed and green, it merges to main. The Action runs again, often with Instance Scan, and promotes the change to the next instance (UAT).
7. **Regression:** the tests stay in the suite for good, so a later change that breaks the rule fails the suite.

Without GitHub, steps 5 and 6 become: complete the update set, move it to the test instance, run the suite there.

## Step 1: the dev instance

Both halves of the story are built here, before anything reaches GitHub.

**The developer builds the fix:**
- **UI Policy:** on the Change form, when Type is Normal and Risk is High, Justification becomes mandatory.
- **Business Rule:** blocks a save without Justification even when it doesn't come through the form (imports, API calls, scripts).

**QA builds the tests** in the same scope:
- **T1, form test:** as an itil user, set Risk to High, check Justification is mandatory and submit is blocked, then fill it in and save.
- **T2, server test:** insert a High risk change with no Justification and expect the save to fail.
- **T3, regression test:** set Risk to High and check Justification is mandatory, then lower it to Moderate and check it turns optional, and save without one.

Add all three to a suite (for example "Change Risk CI") and run it in dev. Before the fix, all three fail: T1 and T3 because Justification isn't mandatory at High risk, T2 because the change saves. After it, all three pass. At this point everything is still just records in the dev instance.

## Step 2: Studio to GitHub

- **One-time setup:** an admin links the scoped app to a GitHub repo in Studio's source control settings.
- **Branch:** the developer creates a branch for the story in Studio, like `change-risk-justification`.
- **Commit:** Commit Changes turns every record in the app into an XML file and pushes it to the branch: UI Policy, Business Rule, tests and suite.
- **Pull request:** on GitHub, open a PR from the branch into main. Reviewers see the fix and the tests side by side in the diff.

The tests on GitHub are copies. They still live and run in ServiceNow. Menu names in Studio vary by release; the steps are the same.

## Step 3: the GitHub Action

A workflow file in the repo (for example `.github/workflows/atf.yml`) that GitHub runs by itself. It starts a short-lived machine that calls the test instance's CI/CD API:

| Step | API call | Meaning |
| --- | --- | --- |
| 1 | `POST /api/sn_cicd/sc/apply_changes` | Load this branch into the test instance. |
| 2 | `POST /api/sn_cicd/testsuite/run` | Run the suite. |
| 3 | `GET /api/sn_cicd/progress/{id}` | Are you done yet? (polled) |
| 4 | `GET /api/sn_cicd/testsuite/results/{id}` | How many passed and failed? |

If any test failed, the Action fails, and the PR's check turns red. It logs in as an integration user with the CI/CD role, with the password in GitHub Secrets, never in the workflow file.

### When it runs

Set in the `on:` section of the workflow file:

```yaml
on:
  pull_request:
  push:
    branches: [main]
```

It runs once per event:

1. **PR opened:** first run. Commits on the branch before the PR exists trigger nothing.
2. **Each new commit pushed to the open PR** (like a review fix): another run. Only the newest result decides the merge.
3. **Merged to main:** last run, confirming main is still green and often promoting the change.

Many teams also add a nightly scheduled run or a manual run button.

The tests themselves run inside the test instance at the `testsuite/run` step. GitHub only waits for the result.

## Step 4: the test instance

A separate ServiceNow instance, not dev.

- **Why separate:** it proves the change works from what's in GitHub alone. In dev, a test can pass by accident because of leftover records or half-finished config.
- **Load:** `apply_changes` pulls the branch's XML and updates the scoped app.
- **Run:** server tests (T2) run straight away.
- **Form tests:** T1 and T3 need a browser open on that instance. For CI, set up a scheduled client test runner that stays open unattended, or form tests sit waiting.
- **Report:** results are saved on the instance and read back by the Action.

**Rule that follows:** tests create their own data (their own change record, their own CI, their own user context). Nothing from the dev instance exists on the test instance.

## Where the tests live

In every instance the app is promoted to: dev, test, UAT, and usually production. Each has its own copy.

- **Edit only in dev.** A change made on the test instance is overwritten by the next `apply_changes` and never reaches GitHub. Fix in dev, commit, let it flow up again.
- **Dev** is where you change it, **GitHub** holds the official version, **other instances** get copies.
- **Production:** ServiceNow keeps ATF execution off by default, since tests create and delete records.

## Tests as code

The tests travel with the development because they are part of the deliverable:

- built in dev alongside the fix
- committed to the same branch
- reviewed in the same pull request
- promoted through every instance

A story isn't done until its tests ship with it. QA builds part of the product, not a check at the end.

## TDD and ATDD

Tests as code and CI can exist without being test driven. What makes it test driven is the order.

- **Test driven development (TDD):** write the test first, watch it fail, then build just enough to make it pass. Example: T1 and T2 go red before the UI Policy and Business Rule exist, then green after.
- **Acceptance test driven development (ATDD):** tests come from the story's acceptance criteria before the build, so QA and the BA shape them, not only the developer. This is the model this kit follows: story and criteria, then test plan, then build, then tests that prove each criterion.

If tests are written after the fix, you still have tests as code running in CI, just not TDD. For when to choose each, see `docs/test-authoring.md`.

## Sources

- [ServiceNow CI/CD API reference](https://www.servicenow.com/docs/r/zurich/api-reference/rest-apis/cicd-api.html)
- GitHub Docs: "Events that trigger workflows" and "GitHub flow"
