# ATF pipeline templates

Starter files for an ATF merge gate on GitHub Actions. The full walkthrough is in `docs/atf-pipeline-setup.md`.

| File | Copy to | What it does |
| --- | --- | --- |
| `ci/sn.sh` | `ci/sn.sh` in the app's repo | Wraps the ServiceNow CI/CD API: apply a branch, run a suite and fail on any failure, publish, install, rollback, scan |
| `workflows/atf-gate.yml` | `.github/workflows/` | Runs the PR Gate suite on every pull request into `main`; its job `atf-smoke` is the check the gate requires |
| `workflows/nightly.yml` | `.github/workflows/` | Runs Full Regression on `main` on a weekday schedule |
| `workflows/release.yml` | `.github/workflows/` | After a merge: smoke on `main`, publish a version, install on UAT, then prod after a reviewer approves |
| `by-hand.sh` | Run from a terminal | The same API calls one at a time, to prove the CI login before any workflow runs |

## Fill in before use

- `x_YOUR_SCOPE`: the scoped app's scope.
- `YOUR_GATE_SUITE_SYS_ID`, `YOUR_REGRESSION_SUITE_SYS_ID`: copied from each suite's form header.
- Repository secrets `SN_INSTANCE_URL` (`https://YOUR_INSTANCE.service-now.com`), `SN_CI_USER`, `SN_CI_PASSWORD` (the same names as `ci/atf-suite.yml`), and the same names inside the `uat` and `production` environments for `release.yml`. Never put a password in these files.
- If the repo keeps scripts somewhere other than `ci/`, change the `bash ci/sn.sh` lines.

## Status

`sn.sh` was checked against a mock of the API, not a real instance. Run `by-hand.sh` and one manual workflow run (Actions > ATF merge gate > Run workflow) before trusting it. Publish and install need instances that share a company app repo, so `release.yml` can't run on a single PDI.
