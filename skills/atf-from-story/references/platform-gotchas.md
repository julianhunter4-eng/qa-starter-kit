# Platform gotchas found by running real tests (developer instance, Dec 2026)

Check these before finalising a plan or build script. Each one broke a real run.

## Form behaviour that changes what a test can set
- **change_request Type is locked on a new form.** The default Change Model ("Normal") sets Type and makes it read-only. Don't set Type in Set Field Values ("Field 'type' is not editable"). Assert it in Field Values Validation instead. Risk *is* editable.
- **change_request Risk** choices on this instance: High = 2, Moderate = 3, Low = 4 (no Very High). Risk is entered by hand because `glide.ui.risk_calculate_rule` = `ui_action`; if it were `business_rule`, the Calculate Risk BR would overwrite it on save.
- **incident Configuration item depends on Company.** A CI created by Record Insert must have the caller's company (and `operational_status=1`), or Set Field Values fails with "reference is NOT valid".
- **incident Priority** is calculated from Impact × Urgency; set those and assert Priority.

## Building steps by script
- ATF step inputs live in `sys_variable_value` (document = `sys_atf_step`, document_key = step sys_id, variable = `atf_input_variable`). The REST Table API can't write them (ACL 403); a background script or the ATF Builder API (`/api/<namespace>/atf_builder`) can.
- Choice inputs (Submit a Form's assert type) are in `sys_choice` with name `var__m_atf_input_variable_<step config sys_id>`. Values: `form_submission_canceled_in_browser`, `form_submitted_to_server`.
- **Run Server Side Script** needs `jasmine_version` set (from property `sn_atf.jasmine.versions`, e.g. 3.1).
- Data pill format in a field value: `{{step['<step sys_id>'].record_id}}`. In a script: `steps('<step sys_id>').record_id`.
- Re-save each step with `setForceUpdate(true)` so its description rebuilds from the inputs.
- `sys_ui_policy_action.ui_policy` can't be set over REST (ACL role "nobody"); add actions from the related list, a background script, or the ATF Builder API.
- Business Rule names are cut off at 40 characters.

## Before writing the plan, check the instance (read-only) if you can reach it
- Choice values and field defaults for every field the test sets.
- Existing UI Policies, Business Rules and Data Policies on the field, so the test fails first for the right reason.
- Whether the impersonated user has the roles needed (itil, sn_change_write for changes).
- Data impact: how many existing records the new rule would block from saving.
