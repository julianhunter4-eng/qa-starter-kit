# New instance checklist

The examples and scripts in this kit were proven on one ServiceNow developer instance. Values that differ between instances are listed here. Check each one on every instance the tests will run on (dev, test, UAT) before trusting a run. Use a sub-production instance and a read-only look where you can.

## Users and roles

- [ ] **Impersonated test user.** The build scripts impersonate `Beth Anglin` (`IMPERSONATE_USER` in each `CONFIG` block). Pick a real, active user on your instance with the `itil` role and no admin role, or create a dedicated test user.
- [ ] **Change roles.** Change tests need the test user to be able to create and edit changes (`itil`, and `sn_change_write` where the instance uses it).
- [ ] **CI users.** A CI ATF user with `sn_cicd.sys_ci_automation` and `atf_test_designer`, and a separate deploy user with only the admin roles it needs. Grant roles through a group, not directly (Instance Scan flags direct assignment). See `docs/diagrams.md` section 8.
- [ ] **Run Server Side Script access.** `atf_test_designer` can add server script steps. Decide who holds it on a shared instance.

## Choice values and form behaviour

- [ ] **Choice values.** `RISK_HIGH: '2'` is the out-of-box value for High. Check `sys_choice` for `change_request.risk` (and any other choice field a test sets) on your instance.
- [ ] **Change Model.** The default Change Model sets Type and makes it read-only on a new form. Check which model your instance defaults to before a test sets or asserts Type.
- [ ] **Priority Lookup.** Incident Priority comes from Impact × Urgency. Check the Priority Lookup rules if a test asserts a calculated Priority.
- [ ] **Existing data.** Count the records a new rule would affect (for example active changes with Risk = High and no Justification) and agree a clean-up plan before switching the rule on.

## ATF settings

- [ ] **Jasmine version.** Run Server Side Script steps need `jasmine_version`. Read the property `sn_atf.jasmine.versions` and use a version it lists (for example 3.1).
- [ ] **Client Test Runner.** Form tests need a Client Test Runner in a signed-in browser, or a scheduled runner. Server tests don't.
- [ ] **Short descriptions.** The tests find their records by short description (`SHORT_DESCRIPTION` in `CONFIG`). Make sure nothing else on the instance uses the same text.

## Naming

- [ ] **Prefix.** Replace the `QA` prefix in test, suite and check names with the team's prefix (`templates/test-naming.md`).
- [ ] **Business Rule names.** Stay under 40 characters, or the name is cut off.

## Pipeline

- [ ] **Scope.** Replace `x_YOUR_SCOPE` in `templates/atf-pipeline/workflows/` with the scoped app's scope, or plan for update sets if the team doesn't use scoped apps.
- [ ] **Suite sys_ids.** Copy each suite's sys_id from its form header into `ATF_SUITE_SYS_ID` (for `ci/atf-suite.yml`) or `YOUR_GATE_SUITE_SYS_ID` and `YOUR_REGRESSION_SUITE_SYS_ID` (for the templates).
- [ ] **Secrets.** Add `SN_INSTANCE_URL` (`https://YOUR_INSTANCE.service-now.com`), `SN_CI_USER` and `SN_CI_PASSWORD` in GitHub. For `release.yml`, add the same names in the `uat` and `production` environments. A person types the passwords into GitHub; they never go in a file.
- [ ] **Prove the login first.** Run `templates/atf-pipeline/by-hand.sh` before any workflow. `templates/atf-pipeline/ci/sn.sh` has only been checked against a mock of the API, so one manual workflow run comes next.

## Before the first real run

- [ ] Run every build script with `DRY_RUN: true` first and read the plan. Every lookup should pass and nothing should be written.
- [ ] Prove each new test fails first (rule off, red at the expected step), then passes (rule on).
