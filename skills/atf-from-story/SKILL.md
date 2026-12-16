---
name: atf-from-story
description: Turn a ServiceNow requirement or user story into testable acceptance criteria and a ServiceNow Automated Test Framework (ATF) test plan, with form-based steps, Run Server Side Script steps using GlideRecord, negative and positive cases, and an AC-to-step traceability table. Use this whenever the user mentions ATF, Automated Test Framework, ServiceNow test plans, test cases for a UI Policy, Business Rule, Client Script or Data Policy, writing acceptance criteria for a ServiceNow story, even if they don't say "ATF" explicitly (for example "how would I test that P1 incidents need a group?").
---

# ATF from a user story

Produce two markdown files from a ServiceNow requirement, and a build script when asked:

1. `user-story.md`: story, background, numbered acceptance criteria (AC1…), suggested implementation, Definition of Done.
2. `atf-tests.md`: ATF tests that cover every AC, plus a traceability table.
3. `t1-steps.js` (when the user asks to script a test): a background script that builds that test and its steps. See section 7.

Before writing, read `references/platform-gotchas.md`. Every item in it broke a real test run. If you can reach the instance read-only, check the things its last section lists, and put what you found in the story's Background.

A complete worked example is in `references/example-user-story.md` and `references/example-atf-tests.md` (incident form: Priority 1 requires an Assignment group). Read both before writing, and match their structure and depth. Don't copy their content unless the requirement is the same.

If the user gives only a requirement, write the story first. If they give a story, keep their wording and add or sharpen the ACs. Ask where to save only if there's no obvious folder; otherwise save in the folder they named or the current one.

## 1. Write acceptance criteria that can be tested

- Use Given / When / Then, one behaviour per AC.
- Cover all of these where they apply. They are the cases reviewers most often find missing:
  - **Form behaviour** (field mandatory, visible or read-only) on **new and existing** records.
  - **Save blocked** when the rule is broken, and **save succeeds** when it is met.
  - **Server-side enforcement** on **insert and update** (API, import, script, list edit), because UI Policies and Client Scripts run only in the browser.
  - **Regression**: records the rule should *not* affect behave as before.
- Watch for **calculated fields**. For example, incident Priority comes from Impact × Urgency through Priority Lookup, so tests set the inputs and then assert the calculated value.

Suggest the implementation pair: a client-side piece (UI Policy or Client Script) for user feedback, and a server-side piece (*before* Business Rule with `current.setAbortAction(true)`, or a Data Policy) to stop every path round the form.

## 2. Design the tests

Use one ATF test per scenario. Typical set:

| Test | Purpose |
|---|---|
| Happy path on the form (new record) | mandatory state, blocked save, successful save, DB check |
| Server-side insert | negative and positive control as **separate** steps |
| Regression | unaffected records stay unaffected |
| Update / escalation of an existing record | the rule holds when an existing record changes into the restricted state, both on the form and server-side |

QA-lead rules, and why they matter:
- **Impersonate a realistic role** (for example `itil`), never admin, because admin can bypass ACLs and hide real failures.
- **Create your own test data** with *Record Insert* steps (groups, parent records) instead of naming instance data like "Service Desk", which may not exist everywhere. ATF rolls back what the test creates.
- **Assert setup values first**, such as a calculated Priority, so a misconfigured instance fails as a clear setup error, not a confusing rule failure.
- **Split negative and positive cases into separate steps.** A rule that blocks *everything* passes a negative test on its own; the positive control catches that, and separate steps show which side broke.
- **Verify negatives in the database.** A null `insert()` only shows *something* blocked it. Query by a unique marker (`'ATF-NEG-' + gs.generateGUID()`). For updates, re-read the record and assert the old values are unchanged.
- **Assert outcomes from a fresh GlideRecord read**, not the in-memory object.
- **Prefer out-of-box steps; use Run Server Side Script when no step can check it.** Record Validation checks the values on one record. A script earns its place when it proves something didn't happen, counts records (GlideAggregate), checks several records or tables, or needs logic in the condition. When a form test ends with a script, make it do one of those: for example count the records the test saved and expect exactly 1, so a save the browser "blocked" is proven absent from the database too. Say in the plan why the step is a script.
- **Don't set fields the platform sets for you** (for example change Type from the Change Model). Assert them instead.

Name each test `QA Test - <rule> - <Form or Server>` and give it a one-to-two sentence description plus the ACs it covers.

## 3. ATF step vocabulary

Use real ATF step names:
- Form: **Impersonate**, **Open a New Form**, **Open an Existing Record**, **Set Field Values**, **Field Values Validation**, **Field State Validation** (Mandatory / Not mandatory / Read only / Visible), **Submit a Form**, with assert type *Form submitted to server* or *Form submission canceled in browser*, and **UI Message Validation**.
- Server: **Record Insert**, **Record Update**, **Record Query**, **Record Validation**, **Run Server Side Script**.

Present each test as a table: `# | ATF step | Configuration | Expected result | AC`.

## 4. Server-side script template

```javascript
(function(outputs, steps, params, stepResult, assertEqual) {

    var id = steps('<step N sys_id>').record_id;   // output of an earlier step

    var gr = new GlideRecord('<table>');
    if (!gr.get(id)) {
        stepResult.setOutputMessage('Record ' + id + ' not found');
        return false;                                // fails the step
    }

    assertEqual({ name: '<readable check>', shouldbe: '<expected>', value: gr.getValue('<field>') });

    stepResult.setOutputMessage('PASS: <what was proven>');
    return true;

})(outputs, steps, params, stepResult, assertEqual);
```

Notes: use `getValue()` for stored values (choice fields compare as strings, for example `'1'`), use `.nil()` for empty references, and use `outputs.record_id = ...` to pass a record to later steps. Tell the reader that `<step N sys_id>` is filled in from the step-output data pill in the script editor.

## 5. Finish the plan

- **Suite**: group the tests into one Test Suite to run before promoting the update set.
- **Traceability table**: `AC | Requirement | Covered by`. Every AC maps to at least one specific test and step, and insert and update paths are listed separately. An AC with no coverage is a defect in the plan, so fix it before finishing.
- **Known gaps**: list what's deliberately not covered (for example message text, REST-level tests).

## 6. Explain it

After saving, explain each test step by step in plain language: what the step does, why it's there, and which AC it proves. Explain each GlideRecord line in the scripts. Point out the QA-lead choices (role impersonation, created test data, split negative and positive steps, DB re-reads) because those are the parts reviewers ask about. Say that the plan hasn't been run on an instance, so step options and field labels may need small changes.

## 7. Build script (when asked)

Use `references/example-build-script.js` as the template. It passed 9/9 on a real instance. It builds the change-risk example (`examples/change-risk-justification/`), not the incident example above, so take its structure, not its steps. Keep its structure:
- `DRY_RUN: true` by default: look everything up by name (users, roles, step configs, input variables, choice values, fields) and print one "Plan N" line per step. Write nothing.
- With `DRY_RUN: false`: create the test (name, description), insert each step, fill its inputs in `sys_variable_value`, re-save the step, read every input back and warn on mismatches.
- Use `{{Sn}}` placeholders for data pills, replaced by real step sys_ids as steps are created.
- Never hardcode sys_ids. Stop with a clear message if a lookup fails or the test already has steps.

Save it in the story's folder, paste the full script in the chat as one code block, and tell the user to run the dry run first in Scripts - Background (scope: global).

