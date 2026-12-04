# Debugging a failing ATF test

1. **Read the failing step's result,** its output message and screenshot. Note the exact step and assertion.
2. **Rerun once** to rule out timing. If it passes, log it as possibly flaky and keep watching.
3. **Check the test data and the impersonated user's roles.** Missing roles and missing reference data cause most "not editable" and "reference is NOT valid" errors.
4. **Check what changed recently:** update sets, Business Rules, UI Policies, Data Policies, Change Models, upgrades.
5. **Reproduce by hand** as the same user, or with a background script.
6. **Decide: test defect or product defect.** Fix the test when it assumed something the platform doesn't do; raise a defect when the product broke the rule.

Real example: a form test failed at step 3 with "Field 'type' is not editable". The default Change Model sets and locks Type on new changes, so the test shouldn't set it. Test defect: removed Type from the step, kept an assertion that Type = normal.
