# ATF Test Plan: P1 incidents require an Assignment group

Covers user story **STRY-SAMPLE-001** (see `user-story.md`).
Tool: **Automated Test Framework (ATF)** → *Tests* → New.

ATF rolls back records a test creates when the test finishes, so these tests leave no junk incidents or groups behind.

## Test data

Each test **creates its own data** with a *Record Insert* step instead of relying on records that may not exist in every instance.

| Item | Value |
|---|---|
| Test user | any active user with the `itil` role (for example a dedicated ATF test user) |
| Caller | any active user |
| Assignment group | created per test: `sys_user_group`, Name = `ATF P1 Test Group`, Active = true |
| P1 | Impact `1 - High` + Urgency `1 - High` → Priority `1 - Critical` |
| P3 | Impact `2 - Medium` + Urgency `2 - Medium` → Priority `3 - Moderate` |

> Priority comes from the instance's **Priority Lookup** data. Every test asserts the calculated Priority before it tests the rule, so a customised lookup fails as a clear setup error, not a confusing rule failure.

`<step N>` in a script means that step's sys_id. Insert it with the step-output data pill in the script editor.

---

## Test 1: New P1 incident on the form (AC1, AC2, AC3)

| # | ATF step | Configuration | Expected result | AC |
|---|---|---|---|---|
| 1 | **Record Insert** | Table `sys_user_group`; Name = `ATF P1 Test Group`; Active = true | Group created; outputs `record_id` | Setup |
| 2 | **Impersonate** | User = ITIL test user | Test runs with agent permissions, not admin | n/a |
| 3 | **Open a New Form** | Table = `incident` | Blank Incident form loads | n/a |
| 4 | **Set Field Values** | Caller; Short description = `ATF P1 new`; Impact = `1 - High`; Urgency = `1 - High` | Fields populated | n/a |
| 5 | **Field Values Validation** | Priority = `1 - Critical` | Priority calculated to 1 | Setup check |
| 6 | **Field State Validation** | `assignment_group` → Mandatory | Assignment group is mandatory | AC1 |
| 7 | **Submit a Form** | Assert type = **Form submission canceled in browser** | Save is blocked | AC2 |
| 8 | **Set Field Values** | Assignment group = step 1's group | Field populated | n/a |
| 9 | **Submit a Form** | Assert type = **Form submitted to server** | Record saves; outputs `record_id` | AC3 |
| 10 | **Run Server Side Script** | Script below | DB record is P1 with the group | AC3 |

### Step 10: Server-side script

```javascript
(function(outputs, steps, params, stepResult, assertEqual) {

    var incId = steps('<step 9>').record_id;     // incident saved by step 9
    var grpId = steps('<step 1>').record_id;     // group created by step 1

    var gr = new GlideRecord('incident');
    if (!gr.get(incId)) {
        stepResult.setOutputMessage('Incident ' + incId + ' not found in the database');
        return false;
    }

    assertEqual({ name: 'Priority is 1 - Critical', shouldbe: '1',   value: gr.getValue('priority') });
    assertEqual({ name: 'Assignment group saved',   shouldbe: grpId, value: gr.getValue('assignment_group') });

    stepResult.setOutputMessage('PASS: ' + gr.getValue('number') + ' saved as P1 with ' +
        gr.assignment_group.getDisplayValue());
    return true;

})(outputs, steps, params, stepResult, assertEqual);
```

---

## Test 2: Server-side block on insert, no form (AC4 insert)

A UI Policy never runs for an API call, import or script, so this test exercises the **Business Rule** directly. The negative and positive cases are **separate steps**, so a failure tells you which side broke.

| # | ATF step | Configuration | Expected result | AC |
|---|---|---|---|---|
| 1 | **Record Insert** | Table `sys_user_group`; Name = `ATF P1 Test Group`; Active = true | Group created | Setup |
| 2 | **Run Server Side Script**: *Negative* | Script 2a | P1 insert **without** group is aborted and **not in the DB** | AC4 |
| 3 | **Run Server Side Script**: *Positive control* | Script 2b | P1 insert **with** group saves as P1 | AC4 |

### Script 2a: Negative: P1 without a group is blocked

```javascript
(function(outputs, steps, params, stepResult, assertEqual) {

    // Unique marker so we can prove the record did not land (and not match leftovers)
    var marker = 'ATF-NEG-' + gs.generateGUID();

    var bad = new GlideRecord('incident');
    bad.initialize();
    bad.short_description = marker;
    bad.impact = 1;
    bad.urgency = 1;                    // Priority Lookup -> P1
    var badId = bad.insert();           // before-BR aborts -> no sys_id

    if (badId) {
        stepResult.setOutputMessage('FAIL: P1 incident without Assignment group was saved (' + badId + ')');
        return false;
    }

    // Double-check the DB: a null insert alone could come from some other rule
    var check = new GlideRecord('incident');
    check.addQuery('short_description', marker);
    check.query();
    assertEqual({ name: 'Blocked P1 not in database', shouldbe: false, value: check.hasNext() });

    stepResult.setOutputMessage('PASS: P1 insert without Assignment group was aborted');
    return true;

})(outputs, steps, params, stepResult, assertEqual);
```

### Script 2b: Positive control: P1 with a group saves

This step proves the rule blocks only the bad case. A rule that rejects every P1 would pass 2a and fail here.

```javascript
(function(outputs, steps, params, stepResult, assertEqual) {

    var good = new GlideRecord('incident');
    good.initialize();
    good.short_description = 'ATF P1 with group - should save';
    good.impact = 1;
    good.urgency = 1;
    good.assignment_group = steps('<step 1>').record_id;
    var goodId = good.insert();

    if (!goodId) {
        stepResult.setOutputMessage('FAIL: P1 incident WITH Assignment group was blocked');
        return false;
    }

    var check = new GlideRecord('incident');
    check.get(goodId);
    assertEqual({ name: 'Priority is 1', shouldbe: '1', value: check.getValue('priority') });

    outputs.record_id = goodId;
    stepResult.setOutputMessage('PASS: P1 with group saved as ' + check.getValue('number'));
    return true;

})(outputs, steps, params, stepResult, assertEqual);
```

---

## Test 3: Regression, P3 stays optional (AC5)

| # | ATF step | Configuration | Expected result | AC |
|---|---|---|---|---|
| 1 | **Impersonate** | ITIL test user | n/a | n/a |
| 2 | **Open a New Form** | `incident` | n/a | n/a |
| 3 | **Set Field Values** | Caller; Short description; Impact = `2 - Medium`; Urgency = `2 - Medium` | Fields populated | n/a |
| 4 | **Field Values Validation** | Priority = `3 - Moderate` | Priority calculated to 3 | Setup check |
| 5 | **Field State Validation** | `assignment_group` → Not mandatory | Group is optional | AC5 |
| 6 | **Submit a Form** | Assert type = **Form submitted to server** | Saves without a group | AC5 |

---

## Test 4: Escalate an existing P3 to P1 with no group (AC1, AC2, AC4 update)

This is the real-world gap: an incident is logged as P3 and unassigned, then escalated to P1 later. The rule must hold **on update**, both on the form and server-side.

| # | ATF step | Configuration | Expected result | AC |
|---|---|---|---|---|
| 1 | **Record Insert** | Table `incident`; Caller; Short description = `ATF P3 to escalate`; Impact = `2`; Urgency = `2`; Assignment group = *empty* | Existing P3, unassigned incident; outputs `record_id` | Setup |
| 2 | **Impersonate** | ITIL test user | n/a | n/a |
| 3 | **Open an Existing Record** | Table `incident`; Record = step 1's `record_id` | Incident form loads | n/a |
| 4 | **Field Values Validation** | Priority = `3 - Moderate` | Starts as P3 | Setup check |
| 5 | **Set Field Values** | Impact = `1 - High`; Urgency = `1 - High` | Priority recalculates | n/a |
| 6 | **Field State Validation** | `assignment_group` → Mandatory | Field becomes mandatory on escalation | AC1 |
| 7 | **Submit a Form** | Assert type = **Form submission canceled in browser** | Update blocked on the form | AC2 |
| 8 | **Run Server Side Script** | Script 4a | Server-side update to P1 is aborted; DB still shows P3 | AC4 |

### Script 4a: Server-side update is blocked

```javascript
(function(outputs, steps, params, stepResult, assertEqual) {

    var incId = steps('<step 1>').record_id;

    // Escalate to P1 without a group, the way an integration or script would
    var gr = new GlideRecord('incident');
    if (!gr.get(incId)) {
        stepResult.setOutputMessage('Setup problem: incident ' + incId + ' not found');
        return false;
    }
    gr.impact = 1;
    gr.urgency = 1;
    gr.update();                        // before-BR should abort

    // Re-read from the DB: don't trust the in-memory object
    var check = new GlideRecord('incident');
    check.get(incId);

    assertEqual({ name: 'Priority unchanged (still 3)', shouldbe: '3',  value: check.getValue('priority') });
    assertEqual({ name: 'Assignment group still empty', shouldbe: true, value: check.assignment_group.nil() });

    stepResult.setOutputMessage('PASS: escalation of ' + check.getValue('number') +
        ' to P1 without a group was aborted');
    return true;

})(outputs, steps, params, stepResult, assertEqual);
```

---

## Suite
Put Tests 1–4 in a **Test Suite** named `Incident – P1 Assignment group` and run it before promoting the update set.

## Traceability

| AC | Requirement | Covered by |
|---|---|---|
| AC1 | Group mandatory on form when P1 | T1 step 6 (new); T4 step 6 (escalated) |
| AC2 | Form save blocked without group | T1 step 7 (new); T4 step 7 (escalated) |
| AC3 | Save succeeds with group | T1 steps 9–10 |
| AC4 | Server-side block, insert | T2 step 2 (negative); T2 step 3 (positive control) |
| AC4 | Server-side block, update | T4 step 8 |
| AC5 | Other priorities unaffected | T3 steps 5–6 |

## Known gaps / optional additions
- The error message text from `gs.addErrorMessage` is not asserted. Add a *UI Message Validation* step after T1 step 7 if the wording is part of the requirement.
- List-edit and REST paths are covered indirectly by the Business Rule tests (T2, T4), not driven through their own UI or API. Add a *REST* step test if the integration is high-risk.
