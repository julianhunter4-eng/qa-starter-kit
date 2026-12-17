# GitHub Flow and ATF in CI/CD

A quick reference for how a team moves changes through GitHub, and how ServiceNow ATF plugs in as an automated check.

## The big picture

Every change follows one loop: branch off main, commit on the branch, open a pull request, get it reviewed and tested, merge it into main, delete the branch.

- **Git** is the tool that tracks every change to a set of files.
- **GitHub** is the website that holds a team's repo, runs the reviews and runs CI.
- **Main** is the branch the team trusts. It's what CI runs and what ships, so nobody works on it directly.
- **GitHub flow** is GitHub's name for this branch-based workflow. You can run every step on the website, the command line or GitHub Desktop.

## The flow at a glance

```mermaid
%%{init: {"htmlLabels": false, "themeVariables": {"fontSize": "14px"}, "themeCSS": ".edgeLabel rect { opacity: 1 !important; }", "markdownAutoWrap": false, "flowchart": {"htmlLabels": false, "wrappingWidth": 400}}}%%
flowchart LR
    A["main"] -->|create branch| B["your branch"]
    B -->|"commit + push"| C["pull request"]
    C --> D{"review +<br/>status checks"}
    D -->|"changes requested<br/>or red check"| B
    D -->|"approved + green"| E["merge into main"]
    E -->|"delete branch,<br/>pull main"| A
```

Your branch leaves main, collects commits and comes back only after review and green checks. Main keeps moving with teammates' merges the whole time, and review fixes loop back to the same branch.

## Key terms

| Term | What it means |
| --- | --- |
| Repo (repository) | The project folder on GitHub: files plus their full change history. |
| Clone | Download a repo to your laptop, once. |
| Branch | Your own named copy of main for one task, like `high-impact-location-test`. Main stays untouched. |
| Commit | A save on your branch, with a short message on what changed, like "fix typo". |
| Push | Upload your branch's commits to GitHub, so others can see them and your work is backed up. |
| Pull | Download teammates' latest changes into your copy. |
| Pull request (PR) | Your ask to bring a branch into main. Shows the diff, collects review comments and runs checks. |
| Draft PR | A pull request marked not ready, for early feedback. |
| Diff | The differences between two versions: removed lines in red, added lines in green. |
| Review | Teammates comment on the whole PR or on single lines, then approve or ask for changes. |
| Status checks | Automated tests that run on every push and PR, called CI (continuous integration). Red means something broke. |
| Merge | Bring the approved branch into main. The PR keeps its comments and commits as history. |
| Merge conflict | Two branches changed the same lines. Someone picks which version stays before the merge. |
| Revert | A new commit that undoes an earlier change, keeping both in the history. |
| Protected main | A setting that blocks direct pushes to main and can require approvals and green checks. |
| GitHub Actions | GitHub's built-in CI, for example a workflow that runs an ATF smoke suite. |

## Step by step on the GitHub website

1. **Create a branch.** On the repo's Code tab, open the branch dropdown that says main, type a short descriptive name and click Create branch. Or edit a file and pick "Create a new branch for this commit".
2. **Make changes and commit.** Open the file, click the pencil, edit, then Commit changes with a message that says what changed.
   - Keep each commit to one complete change, so it can be reverted on its own.
3. **Open a pull request.** Pull requests tab, New pull request, compare your branch with main, check the diff, then Create pull request with a title and a short summary of what it fixes.
4. **Review and checks.** Reviewers comment and approve. Status checks run. Fix anything on the same branch and the PR updates itself.
5. **Merge.** Merge pull request, then Confirm merge. GitHub blocks this if there are conflicts or protected-branch rules aren't met.
6. **Delete the branch.** Click Delete branch on the merged PR. The PR and its commits stay in the history, and the branch can be restored.

## Team rules of thumb

- **One branch per task.** Unrelated changes get separate branches, so one delay doesn't hold up the rest and reviews stay small.
- **Never commit straight to main.** Commits go on your branch; changes reach main only through an approved, merged pull request.
- **Start fresh from the latest main.** After a merge, delete the branch, pull main, and branch off again for the next task.
- **Keep a long-running branch current.** If main moves while you work, bring main's changes into your branch (merge or rebase) instead of starting over.
- **Delete branches after merging.** Their commits already live on main. Long-lived branches like main, develop or release branches are the exception.
- **Write clear names and messages.** Branches like `increase-test-timeout`, commits like "fix typo" or "add High Impact location test".

## Fixing mistakes

- **Review comments:** fix on the same branch, commit and push. No new pull request; the open one updates itself.
- **Merge conflict:** GitHub won't merge until it's resolved. Pick which version of the conflicting lines stays, commit that on your branch, or talk it through in the PR.
- **Undo a merge:** open the closed PR and click Revert. GitHub makes a new PR that removes the change; merge it. History shows both.
- **Deleted a branch too soon:** the merged PR has a Restore branch button.

## ServiceNow ATF in CI/CD

ATF is the test suite; ServiceNow's CI/CD API lets a GitHub Action run it from outside the instance, so every pull request gets an ATF pass or fail as one of its checks.

```mermaid
%%{init: {"htmlLabels": false, "themeVariables": {"fontSize": "14px"}, "themeCSS": ".edgeLabel rect { opacity: 1 !important; }", "markdownAutoWrap": false, "flowchart": {"htmlLabels": false, "wrappingWidth": 400}}}%%
flowchart LR
    A["Developer commits<br/>on a branch through<br/>Studio source control"] --> B["Pull request opened"]
    B --> C["GitHub Action starts"]
    C --> D["apply_changes: branch<br/>loaded into the<br/>test instance"]
    D --> E["ATF suite runs<br/>in ServiceNow"]
    E --> F{"Results back<br/>to GitHub"}
    F -->|"any test failed"| G["Red check:<br/>merge blocked"]
    F -->|"all passed"| H["Green check:<br/>merge allowed"]
    H --> I["Merged to main:<br/>smoke on main, publish,<br/>install to UAT"]
    G -->|"fix on the same branch"| A
```

GitHub hands the branch to a ServiceNow test instance, ATF runs there, and the result decides whether the pull request can merge. ServiceNow only runs the tests and reports; GitHub's branch protection is what blocks the merge.

1. **Code on GitHub:** the scoped app is linked to a repo through ServiceNow Studio's source control, and developers commit on branches.
2. **PR opened:** a GitHub Action loads that branch into a test instance, runs the ATF suite and waits for the result. Red blocks the merge.
3. **Merged to main:** the Action runs again on main, often with an Instance Scan and a publish or install to the next instance.

| API call | What it does |
| --- | --- |
| `POST /api/sn_cicd/sc/apply_changes` | Pulls the branch's changes into the instance. |
| `POST /api/sn_cicd/testsuite/run?test_suite_sys_id=…` | Starts the ATF suite and returns a progress link. |
| `GET /api/sn_cicd/progress/{id}` | Checked until the run finishes. |
| `GET /api/sn_cicd/testsuite/results/{id}` | Pass and fail counts, which decide the check. |

The workflow's triggers and steps:

```yaml
on:
  pull_request:
  push:
    branches: [main]
jobs:
  atf:
    runs-on: ubuntu-latest
    steps:
      # 1. apply_changes   2. run suite   3. poll progress   4. fail if any test failed
```

- **Ready-made actions:** ServiceNow publishes sncicd-apply-changes, sncicd-tests-run and sncicd-instance-scan on GitHub, or the steps call the API directly with curl.
- **Login:** an integration user with the `sn_cicd.sys_ci_automation` role, stored in GitHub Secrets, never in the workflow file.
- **What breaks it:** a sleeping instance fails every run; tests that rely on existing records go flaky, so tests create their own data; two PRs testing on one instance at once collide.
- **Global scope:** changes outside a scoped app still move by update sets, not source control.

## Sources

- [ServiceNow CI/CD API reference](https://www.servicenow.com/docs/r/zurich/api-reference/rest-apis/cicd-api.html)
- GitHub Docs: "GitHub flow" and "Hello World"
