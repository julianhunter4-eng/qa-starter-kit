# CI: an ATF suite on every pull request

`atf-suite.yml` starts an ATF suite through ServiceNow's CI/CD API (`POST /api/sn_cicd/testsuite/run`), polls `/api/sn_cicd/progress/{id}` every 10 seconds, reads `/api/sn_cicd/testsuite/results/{id}`, writes a results table to the run summary, and fails the check unless the suite succeeded.

## Set up

1. On the instance, create a web-service-only user with `sn_cicd.sys_ci_automation` and `atf_test_designer` (better: through a group, so access reviews can see it; Instance Scan flags direct role assignments). Then read its roles back: on an instance without script governance, ServiceNow adds new users to the "Conditional Script Writer" group on its own. And note that `atf_test_designer` lets this password edit and delete tests, not just run them (see "Who logs in" in `docs/ci-pipelines.md`).
2. Build a suite of **server-side** tests only. Form tests need a browser running a Client Test Runner, which a GitHub runner doesn't have.
3. In the GitHub repo, add secrets `SN_INSTANCE_URL`, `SN_CI_USER`, `SN_CI_PASSWORD` (a person types the password into GitHub) and the variable `ATF_SUITE_SYS_ID`.
4. Copy `atf-suite.yml` to `.github/workflows/`. Change the folders in the `changes` job's filter to the ones that affect the instance, so docs-only PRs skip the suite. Run it once by hand (Actions → Run workflow, which always runs the suite), then make it a required check with branch protection.

Runs queue one at a time (`concurrency`, never cancelled), because they share one instance.

## Reading a red check

Open the run summary for the counts, then the suite result link for each step's output. Decide test defect or product defect before changing anything.

## Next steps

- Add an Instance Scan step before ATF (`/api/sn_cicd/instance_scan/...`), gating on new Critical and High findings.
- In a real team the app lives in the repo through source control integration, and the workflow first applies the PR's branch to a test instance.
- If the pipeline changes the instance before testing, add `deploy` and `reset` jobs around `atf`, with their own least-privilege user. Reset switches things off; it never deletes. See "Deploy, test, then put the instance back" in `docs/ci-pipelines.md`.
