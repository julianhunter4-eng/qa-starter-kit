# Debugging a failing test

The same six steps on any platform. Platform specifics follow.

1. **Read the failure,** at the exact step and assertion: its message, screenshot, and trace or log.
2. **Rerun once** to rule out timing. If it passes, log it as possibly flaky and keep watching; don't call it green.
3. **Check the test data and the test user's permissions.** Missing roles and missing reference data cause many "not editable", "not found" and "not valid" errors.
4. **Check what changed recently:** app code, configuration, rules, data, platform or browser upgrades, the test itself.
5. **Reproduce by hand** as the same user, or with a small script or API call.
6. **Decide: test defect or product defect.** Ask: *"If I fixed the app, would this test pass with no test changes?"* Yes: product defect, so raise it (`skills/defect-writer/`). No: test defect, so fix the test where it assumed something the product doesn't do, and say why in the PR.

## ServiceNow ATF

- **Where to look:** the failing step's result in the Test Results record, its output message and screenshot.
- **Permissions:** the impersonated user's roles.
- **Recent changes:** update sets, Business Rules, UI Policies, Data Policies, Change Models, upgrades.
- **Reproduce:** by hand as the same user, or with a background script.
- **A form test canceled or never started:** the Client Test Runner wasn't open.

Real example: a form test failed at step 3 with "Field 'type' is not editable". The default Change Model sets and locks Type on new changes, so the test shouldn't set it. Test defect: removed Type from the step, kept an assertion that Type = normal.

## Playwright

- **Where to look:** the HTML report, then the trace (`npx playwright show-report <folder>`, the retry tab, then Trace). In CI, download the `playwright-report` artifact.
- **Flaky vs failed:** in CI a test that passes on retry is reported **flaky**. Treat it as a finding, not a pass.
- **Every test failing in 0 to 1 ms:** the browser never started. That's a setup problem, not a test result (on macOS, check the Firefox `CFFIXED_USER_HOME` fix in the config).
- **A slow failure (about 5 s):** the assertion timed out. Usually the check is wrong or the element never appeared; check the locator before adding waits.
- **Reproduce:** UI mode (`npx playwright test --ui`) or `--headed`, on the same browser project.

## Any other platform

Find its equivalents of: the step-level result and screenshot, the test user's permissions, a change log, and a way to reproduce outside the test. Add a section here once one is proven on a real failure.
