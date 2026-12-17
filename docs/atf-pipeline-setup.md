# ATF pipeline setup

How to stand up an ATF merge gate from nothing: build the tests in dev, nest the suites, connect dev, GitHub and the test instance, add the workflow, and turn on the gate. The workflow files are in `templates/atf-pipeline/`. Every value that changes per job is a placeholder such as `YOUR_INSTANCE`, `x_YOUR_SCOPE` or `YOUR_GATE_SUITE_SYS_ID`.

## The big picture

```mermaid
%%{init: {"htmlLabels": false, "themeVariables": {"fontSize": "14px"}, "themeCSS": ".edgeLabel rect { opacity: 1 !important; }", "markdownAutoWrap": false, "flowchart": {"htmlLabels": false, "wrappingWidth": 400}}}%%
flowchart LR
    D["Dev instance<br/>fix, tests and suites<br/>in the scoped app"] -->|"Link 1: Studio commits<br/>(GitHub token)"| G["GitHub repo<br/>one branch per story"]
    G -->|"Link 2: import once,<br/>then apply_changes<br/>(GitHub token)"| T["Test instance<br/>never edited by hand"]
    A["GitHub Actions<br/>atf-gate.yml"] -->|"Link 3: sn_cicd API<br/>(CI service account)"| T
    T -->|"pass and fail counts"| A
    A -->|"atf-smoke check"| G
```

The order: get the instances ready, build the tests, connect the three links, add the workflow, then turn on the gate.

## 1. Get the instances ready

- **Instances:** a dev instance where the fix and tests are built, and a separate test instance where CI runs. On a single developer instance one instance can play both; say so when you report results.
- **Test execution on:** on dev and on the test instance, turn on test and test suite execution under Automated Test Framework > Administration > Properties. It's off by default and stays off in production.
- **Roles in dev:** building tests and suites takes `atf_test_designer` or `atf_test_admin`. Linking the app to GitHub usually takes admin.
- **A browser for form tests:** while you build, the Client Test Runner module opens one in your own session. For CI, open the Scheduled Client Test Runner module on the test instance in its own window, check it shows under Active Scheduled Test Runners, and keep that screen from locking. ServiceNow suggests a virtual machine, since a locked laptop slows runs until steps time out. The other options are Cloud Runner, where the company has it, or a gate that stays server-side.

## 2. Build the tests in dev, inside the app

An ATF test is a record, like a business rule. It reaches GitHub only if it belongs to the scoped app, so build it in dev next to the fix. Give each acceptance criterion its own test.

1. **Pick the app first.** Choose the scoped app in the application picker before you create anything. A test made while Global is selected stays in Global and never reaches the branch.
2. **Create the test.** Automated Test Framework > Tests > New. Name it for the rule it proves, put the story number in the description, and save.
3. **Add the steps.** Add Test Step, pick a category (Server or Form), then the step. A step's output, like the record it inserted, feeds later steps through the data pill picker.
4. **Make it create its own data.** Create a User, Impersonate that user, then insert the records the test needs. ATF rolls back what the test created, and nothing from dev exists on the test instance.
5. **Run it before the fix.** It should go red for the reason you expect. That proves the test can fail.
6. **Run it after the fix.** Green now. Open the result and read each step, not only the overall status.
7. **Check where it lives.** In the Tests list, add the Application column. Every test and suite should show the app, not Global.

### Worked example: the Change Risk rule

The rule: when a Normal change has Risk High, Justification must be filled in before it can be saved. The fix is a UI policy for the form and a business rule for everything else (imports, API calls, scripts). Three tests prove it.

**T2, server test.** Runs on the instance with no browser, in seconds. Build it first.

| # | Step | Settings | Expect |
| --- | --- | --- | --- |
| 1 | Create a User | Role: itil | A user only this test uses |
| 2 | Impersonate | The user from step 1 | Later steps run as that user |
| 3 | Record Insert | change_request: Type Normal, Risk High, a short description, no Justification | Assert type "Record was not inserted" |
| 4 | Record Insert | The same values plus a Justification | The record is inserted |
| 5 | Record Validation | The record from step 4: Risk High, Justification not empty | The record matches |

**T1, form test.** Needs a browser. Nine steps:

1. Create a User with itil.
2. Impersonate that user.
3. Open a New Form on change_request.
4. Set Field Values: Type Normal, Risk High and the required fields.
5. Field State Validation: Justification is mandatory.
6. Submit a Form, assert type "Form submission canceled in browser".
7. Set Field Values: a Justification.
8. Submit a Form, assert type "Form submitted to server".
9. Record Validation: the saved change has Risk High and a Justification.

**T3, regression test.** The other direction: set Risk High and check Justification is mandatory, lower Risk to Moderate and check it isn't, then submit without one and expect "Form submitted to server".

**A smoke test is the same pattern.** Incident create: Create a User with itil, Impersonate, Record Insert on incident with that user as caller plus a short description and category, then Record Validation that State is New and Number isn't empty.

### Habits that keep tests reliable

- **Expect failure on purpose:** Record Insert, Update, Delete and Submit a Form each have an assert type for "this should be blocked". Use them for negative tests instead of a script.
- **Follow updates with a check:** Record Update can succeed even when an ACL blocks the field, so add a Record Validation after it.
- **Scripts last:** Run Server Side Script covers what no step does. Keep it short.
- **No borrowed data:** if a test needs a group, a CI or a user, the test creates it.

## 3. Build and nest the suites

1. Automated Test Framework > Suites > New: "Change Risk CI", with T1, T2 and T3 added as its tests.
2. Create Smoke, Current release, PR Gate, Full Regression and Quarantine the same way, with the app still selected.
3. Nest them with each child's **Parent suite** field. A suite has one parent, so they fit inside each other like boxes. Running a suite runs its children too.
4. Run PR Gate with Run Test Suite and check every child ran.
5. On PR Gate's form, right-click the header and copy the sys_id. That's `YOUR_GATE_SUITE_SYS_ID` in the workflow. Full Regression's is `YOUR_REGRESSION_SUITE_SYS_ID`.

Each box is a suite. A box inside another box has that suite in its Parent suite field.

```mermaid
%%{init: {"htmlLabels": false, "themeVariables": {"fontSize": "14px"}, "themeCSS": ".edgeLabel rect { opacity: 1 !important; }", "markdownAutoWrap": false, "flowchart": {"htmlLabels": false, "wrappingWidth": 400}}}%%
flowchart TB
    subgraph FR["Full Regression: runs every night, no parent"]
        direction TB
        subgraph PG["PR Gate: runs on every PR, parent: Full Regression"]
            direction LR
            subgraph SM["Smoke, parent: PR Gate"]
                sm1["Must-work tests,<br/>like Incident create"]
            end
            subgraph CR["Current release, parent: PR Gate"]
                subgraph CRC["Change Risk CI, parent: Current release"]
                    t123["T1, T2, T3"]
                end
            end
        end
        subgraph AREAS["Area suites, each with parent: Full Regression"]
            direction LR
            inc["Incident"]
            chg["Change"]
            prb["Problem"]
            cat["Catalog"]
            more["one per area"]
        end
    end
    subgraph QU["Quarantine: runs on nothing, no parent"]
        q1["Flaky tests waiting<br/>for a fix"]
    end
```

The "Area suites" box is only a label for the group; there's no suite by that name. Each area suite sits directly under Full Regression.

PR Gate sits inside Full Regression because smoke has to run on pull requests and at night, but a suite can have only one parent. Putting PR Gate under Full Regression gets smoke into both runs.

| Suite | Runs on a pull request? | Runs at night? |
| --- | --- | --- |
| Smoke | Yes, inside PR Gate | Yes, inside PR Gate |
| Current release, with Change Risk CI | Yes, inside PR Gate | Yes, inside PR Gate |
| Incident, Change and the other areas | No | Yes |
| Quarantine | No | No |

- **Child suites:** the ServiceNow docs give no limit on how many child suites a suite has or how deep they go. Tests can't have children.
- **After the release:** set Change Risk CI's parent to Change. Its tests stop running on pull requests but keep running every night.
- **Quarantine:** nothing runs it. Run it by hand to check a fix, then move the test back.

## 4. Connect the three links

Each link has its own login, stored in its own place. Build them in order and prove each one before the next.

| Link | What travels | Signs in with | Stored in |
| --- | --- | --- | --- |
| 1. Dev instance to GitHub | The app as XML: fix, tests and suites | A GitHub token | A credential on dev |
| 2. GitHub to the test instance | A branch of the app, by import or apply_changes | A GitHub token | A credential on the test instance |
| 3. GitHub Actions to the test instance | Load this branch, run this suite, send back results | The CI service account | GitHub Actions secrets |

A workflow that only calls `testsuite/run` needs link 3 alone. `apply_changes` needs all three.

### Link 1: dev instance to GitHub

1. **Make the repo.** On GitHub, create a private repo for the app, with a README so `main` exists.
2. **Make a token.** Avatar > Settings > Developer settings > Personal access tokens > Fine-grained tokens > Generate new token. Pick only this repository, set an expiry date, and set Contents to Read and write (Metadata comes with it). Copy it now; GitHub shows it once.
3. **Store it in dev.** Connections & Credentials > Credentials > New > Basic Auth Credentials. User name: your GitHub user name. Password: the token.
4. **Link the app.** System Applications > ServiceNow Studio, open the app from the Apps tab, then App details > Source control > Link to source control. URL: the repo. Branch: `main` (it defaults to `sn_instances/YOUR_INSTANCE`). Credential: the one you just made.
5. **Check GitHub.** `main` now holds the app's files beside the README, tests and suites included.

### Link 2: GitHub to the test instance

1. **Store a token there too.** The same kind of Basic Auth credential, on the test instance, with a token that can read the repo.
2. **Import the app once.** On the test instance, ServiceNow Studio > Home > Create > Import app. URL: the repo. Branch: `main`, spelled exactly as on GitHub. Credential: the one on this instance. From then on, `apply_changes` moves that app to whatever branch the workflow names.
3. **Leave it alone there.** Never edit the app on the test instance. The next run overwrites the edit, and it never reached GitHub.

**One PDI as both:** the app is already there, so skip the import. `apply_changes` then switches that same app to the pull request's branch, so commit in Studio before a run.

### Link 3: GitHub Actions to the test instance

1. **A CI service account.** On the test instance: User Administration > Users > New. A user ID like `svc_atf_ci`, tick Web service access only so nobody can sign in to the UI with it, save, set a password, and add the role `sn_cicd.sys_ci_automation`. Never a person's admin account.
2. **GitHub secrets.** In the repo: Settings > Secrets and variables > Actions > New repository secret. Add `SN_INSTANCE_URL` (`https://YOUR_INSTANCE.service-now.com`), `SN_CI_USER` and `SN_CI_PASSWORD`. They never go in the workflow file.
3. **Prove it by hand.** Run the calls in `templates/atf-pipeline/by-hand.sh` as the CI user. A progress id back means the link works.

**Two logins, never swapped:** Studio reaches GitHub with a GitHub token. The workflow reaches ServiceNow with the CI service account. Neither is anyone's own admin password.

### Prove each link before moving on

| Link | Proof | If it fails |
| --- | --- | --- |
| 1. Dev to GitHub | Linking finishes, and `main` shows the app's files | Authentication error: the token expired, covers another repo, or lacks Contents read and write |
| 2. GitHub to test | Import app finishes, and the app opens in Studio there | The branch name must match exactly; that instance needs its own credential |
| 3. Actions to test | The by-hand calls return a progress id | 401: wrong user name or password. 403: the role is missing |
| The workflow | Actions tab > ATF merge gate > Run workflow goes green | That button appears only once the workflow file is on `main` |

## 5. Day to day, a story moves like this

1. In Studio, Source control > Switch branch to `main`, which pulls in what's been merged. Commit or discard changes first; a switch pulls the whole branch.
2. Source control > Create branch, named for the story, like `change-risk-justification`. Studio moves you onto it.
3. Build the fix and the tests, then Source control > Commit changes.
4. On GitHub, open a pull request from that branch into `main`. The workflow starts.
5. Red: fix in dev and commit again on the same branch. Green and approved: merge.
6. Back to step 1 for the next story.

The workflow files sit in the same repo, added on GitHub, since Studio commits only the app. After the next Studio commit, check that `.github` and `ci` are still there.

## 6. Add the workflow

Copy from `templates/atf-pipeline/` into the app's repo:

| Template | Goes to | Change before use |
| --- | --- | --- |
| `ci/sn.sh` | `ci/sn.sh` | Nothing |
| `workflows/atf-gate.yml` | `.github/workflows/atf-gate.yml` | `x_YOUR_SCOPE`, `YOUR_GATE_SUITE_SYS_ID` |
| `workflows/nightly.yml` | `.github/workflows/nightly.yml` | `x_YOUR_SCOPE`, `YOUR_REGRESSION_SUITE_SYS_ID`, the schedule |
| `workflows/release.yml` | `.github/workflows/release.yml` | `x_YOUR_SCOPE`, `YOUR_GATE_SUITE_SYS_ID`, the uat and production environments |

If the repo keeps scripts somewhere other than `ci/`, change the `bash ci/sn.sh` lines to match.

The workflow makes four API calls and waits. All paths sit under `/api/sn_cicd` on the instance.

| Step | Call | What comes back |
| --- | --- | --- |
| 1. Load the branch | `POST /sc/apply_changes` | A progress id. Query: `app_scope` or `app_sys_id`, plus `branch_name`. |
| 2. Start the suite | `POST /testsuite/run` | A new progress id. Query: `test_suite_sys_id` or `test_suite_name`. |
| 3. Wait | `GET /progress/{id}` | `status`: 0 pending, 1 running, 2 successful, 3 failed, 4 canceled. When done, `links.results.id`. |
| 4. Read results | `GET /testsuite/results/{id}` | `test_suite_status` and the rolled-up success, failure, error and skip counts. |

- **Red means red:** the script fails the job when failures plus errors are above zero, or when the suite ran no tests.
- **The job's name is the check's name:** here it's `atf-smoke`, which the gate requires.
- **Caps on time:** `timeout-minutes` stops a stuck job, and the script gives up on a run still going after its limit.
- **One run at a time:** the concurrency group queues pull requests, because they share one test instance. Keep `cancel-in-progress: false`: cancelling the GitHub job doesn't stop a suite already running on ServiceNow, so a new run would collide with it anyway. Name the group after the instance, not the PR, so different PRs wait for each other too. Proven on a PDI: two runs started 4 s apart; the second job waited until the first finished, and the two ATF results were created 18 s apart, never overlapping.
- **Branch name through an env variable:** a crafted branch name can't run commands that way.
- **Form tests in CI:** `testsuite/run` also takes `browser_name`, `browser_version`, `os_name` and `os_version`, which must match a scheduled client test runner.
- **Ready-made actions:** ServiceNow published GitHub actions such as sncicd-apply-changes and sncicd-tests-run that wrap these calls, with no formal support. Many teams call the API with curl, as `sn.sh` does.
- **Tested how far:** `sn.sh` was checked against a mock of the API, not a real instance. Run `by-hand.sh` and one manual workflow run before trusting it.

## 7. Turn on the gate

Until `main` is protected, a red check is only advice. Set the rule under Settings > Rules > Rulesets, or the older Settings > Branches, for `main`:

1. Require a pull request before merging.
2. Require status checks to pass, and add `atf-smoke`. It shows in the list only after it has run once.
3. Require branches to be up to date, so green was earned against the latest `main`.
4. Block force pushes and deletion of `main`.
5. Apply the rule to admins too, or the gate has a back door.
6. On a team, require one approving review as well as the green check.

**Plan limit:** on GitHub's free plan, branch protection, rulesets and environment approvals work on public repos only. A private repo needs Pro, Team or Enterprise. On a private free repo the check still runs, but nothing blocks the merge.

A gate worth having is **fast** (minutes), **stable** (no flaky tests), **meaningful** (fails only when something real broke) and **owned** (QA decides which tests sit on it, with the dev leads).

## 8. Test the pipeline like any other feature

A gate you haven't seen fail isn't proven. Run these once and keep the run links and a screenshot of the blocked Merge button.

| Case | How | Expected |
| --- | --- | --- |
| Green path | Pull request with passing tests | Check green, Merge allowed, summary shows the counts |
| Forced red | Break one test, or back out the fix, in dev and commit to the branch | `atf-smoke` red, Merge blocked, the failing test named |
| Recovery | Fix in dev, commit to the same branch | A new run goes green |
| Direct push | Push a commit straight to `main` | Rejected by the rule |
| Wrong suite | On a test branch, set a bad suite sys_id and run | Fails fast with a clear message, no hang |
| Bad login | Lock the CI user, run, then unlock it | Fails at the first call with HTTP 401 |
| UI test, no runner | Add one form test with no client test runner open | Stops at the time limit |
| Sleeping instance | Run while the instance is hibernating | Fails at the first call; wake it and re-run |
| Two at once | Push to two pull requests together | The second waits in the queue; both finish clean |
| Repeatability | Re-run a green run three times | Same result every time |

## 9. Smoke versus full regression

| Part | Smoke (the gate) | Full regression |
| --- | --- | --- |
| Purpose | Prove the instance still works for each key role | Prove nothing else broke, edge cases included |
| When | Every pull request, after each merge, after a deploy | Nightly, before every release, after upgrades and clones |
| Size | A few minutes; set a time budget and keep it | As large as it needs; hours is fine overnight |
| Test types | Mostly server-side; one or two form tests at most | Server, form, portal, notifications, integrations |
| Flaky tests | None: one comes off the gate at once | Tracked and fixed; quarantined if they block |

**The smoke-fit test, all six must be yes:** it covers a path a key role uses every day; if it broke, users or the release would stop; it runs in seconds; it has never failed without a real defect; it creates its own data; it runs server-side, or the runner it needs is always on.

**Example ITSM smoke suite:** Incident create, Incident routing by category, Incident resolve, Normal change create, Normal change approval records, the most-used catalog item, and self-service Incident through the record producer.

**What full regression adds:** every state change, every UI policy and client script both ways, access by role (including what each role must not see), all catalog items, notifications, SLAs, every approval route, integrations against mocks, portal pages, imports and scheduled jobs.

## 10. After the merge

`release.yml` runs the gate suite again on `main`, publishes the app to the company app repo as a new version (`POST /app_repo/publish`), installs it on UAT (`POST /app_repo/install`), then waits for a required reviewer on the production environment before installing on prod. `POST /app_repo/rollback` returns to the last good version. Nightly regression and an Instance Scan suite keep running alongside.

- **Global scope:** the pipeline moves the scoped app only. Global changes still travel by update set.
- **Not yet proven:** publish and install need instances that share a company app repo, so a single developer instance can't run this part. Treat it as a design until it has run on the team's instances.

## Troubleshooting

| Symptom | Likely cause | Fix |
| --- | --- | --- |
| Form tests wait, then time out; server tests pass | No client test runner open on the test instance, or its browser and OS don't match | Keep a scheduled runner up on a machine that never locks, use Cloud Runner, or move form tests to nightly |
| HTTP 401 on the first call | Wrong secret, expired password or locked CI user | Update the GitHub secret; agree a rotation with security |
| HTTP 403 | CI user lacks `sn_cicd.sys_ci_automation` | Grant the role |
| Passes in dev, fails in test | The test leans on data or config that exists only in dev | Have the test create its own records; check the dependency is in the app |
| apply_changes fails | Wrong branch, app not linked on the test instance, or someone edited the app there | Import from source control once; never edit on the test instance |
| Every call fails or returns a web page | The instance is hibernating | Wake it and re-run |
| Red, then green, with no change | A flaky test: timing, shared data or test order | Quarantine it, fix the cause, return it to the gate |
| Two pull requests break each other | Both ran on one instance at once | A shared concurrency group, or one instance per pull request |
| Red check, Merge still works | No rule on `main`, wrong check name, or a private repo on the free plan | Require the job's exact name; check the plan |
| The suite ran no tests | Wrong suite sys_id, empty suite or inactive tests | Copy the sys_id again; check the tests are active |
| Linking or importing the app fails to sign in | The GitHub token expired, covers another repo, or lacks Contents read and write | Make a new token and update the credential on that instance |
| A test passes in dev but isn't on the branch | It was built while Global was selected | Get it into the app's scope and commit again; check the Application column |
| Studio won't switch branch | Changes that aren't committed | Commit or discard them, then switch |
| Tests won't start at all | Test execution is off on that instance | Turn it on in the ATF properties, on non-production instances only |

## Sources

- ServiceNow docs: CI/CD API reference (`sn_cicd`)
- ServiceNow docs: Automated Test Framework (tests, test suites, client test runner, ATF properties)
- ServiceNow docs and developer walkthrough: source control in ServiceNow Studio (link, create and switch branch, commit, import app)
- GitHub Docs: fine-grained personal access tokens, Actions secrets, environments, rulesets and protected branches
