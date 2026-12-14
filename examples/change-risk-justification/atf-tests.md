# ATF Test Plan: High-risk Normal changes require a Justification

Covers user story **STRY-SAMPLE-003** (see `user-story.md`).
Kept deliberately small: **3 tests**. ATF rolls back every change these tests create.

## Test data

| Item | Value |
|---|---|
| Test user | Beth Anglin (`itil`, `sn_change_write`), via **Impersonate** |
| Type | `normal`, set automatically: a new change form takes Type from the default Change Model ("Normal") and locks the field, so tests don't set it |
| Risk | High = `2`, Moderate = `3` |
| Justification | `ATF: badge reader firmware update at HQ` |

No Record Insert setup is needed: a change request needs no other records to save.

`<step N>` in a script means that step's sys_id, filled in from the step-output data pill.

---

## Test 1: QA Test - High Risk Change Needs Justification - Form

**Description:** Checks that an agent raising a new Normal change with Risk = High on the form must fill in Justification. The save is blocked without it and succeeds with it.
**ACs:** AC1, AC2, AC3

| # | ATF step | Configuration | Expected result | AC |
|---|---|---|---|---|
| 1 | **Impersonate** | Beth Anglin | Runs as an itil agent, not admin | n/a |
| 2 | **Open a New Form** | Table = `change_request` | Blank change form loads | n/a |
| 3 | **Set Field Values** | Short description = `ATF high risk change`; Risk = High | Fields set | n/a |
| 4 | **Field Values Validation** | Type = Normal AND Risk = High | Type came from the default Change Model, Risk held (setup check) | Setup |
| 5 | **Field State Validation** | `justification` → Mandatory | Justification is mandatory | AC1 |
| 6 | **Submit a Form** | Assert type = **Form submission canceled in browser** | Save is blocked | AC2 |
| 7 | **Set Field Values** | Justification = `ATF: badge reader firmware update at HQ` | Field set | n/a |
| 8 | **Submit a Form** | Assert type = **Form submitted to server** | Change saves; outputs `record_id` | AC3 |
| 9 | **Run Server Side Script** | Script below | DB record is Normal, High, with the Justification; exactly **1** change saved, so the blocked save in step 6 left nothing in the DB | AC2, AC3 |

### Step 9 script

Why a script and not **Record Validation**: Record Validation checks the values on one record you point it to. It can't count, and it can't see a record that shouldn't exist. Step 6 only proves the *browser* blocked the save; the count below proves nothing reached the database, and that step 8 saved only once.

```javascript
(function(outputs, steps, params, stepResult, assertEqual) {

    var chgId = steps('<step 8>').record_id;     // change saved by step 8

    var gr = new GlideRecord('change_request');
    if (!gr.get(chgId)) {
        stepResult.setOutputMessage('Change ' + chgId + ' not found in the database');
        return false;
    }

    assertEqual({ name: 'Type is normal',      shouldbe: 'normal', value: gr.getValue('type') });
    assertEqual({ name: 'Risk is High',        shouldbe: '2',      value: gr.getValue('risk') });
    assertEqual({ name: 'Justification saved', shouldbe: 'ATF: badge reader firmware update at HQ',
                  value: gr.getValue('justification') });

    // Count the changes this test saved. Step 6 only proved the browser blocked the save;
    // this proves nothing reached the database, and that step 8 saved only once.
    // ATF rolls back earlier runs, so only this run's change should match.
    var ga = new GlideAggregate('change_request');
    ga.addQuery('short_description', 'ATF high risk change');
    ga.addQuery('sys_created_by', 'beth.anglin');
    ga.addAggregate('COUNT');
    ga.query();
    var saved = ga.next() ? parseInt(ga.getAggregate('COUNT'), 10) : 0;
    assertEqual({ name: 'Exactly one change saved (blocked save left nothing behind)', shouldbe: 1, value: saved });

    stepResult.setOutputMessage('PASS: ' + gr.getValue('number') + ' saved as High risk with a Justification; ' +
        'exactly 1 change saved, so the blocked save in step 6 left nothing in the database');
    return true;

})(outputs, steps, params, stepResult, assertEqual);
```

---

## Test 2: QA Test - High Risk Change Needs Justification - Server

**Description:** Checks that the rule can't be bypassed off the form: a High-risk Normal change inserted by script without a Justification is rejected, and one with a Justification saves.
**ACs:** AC4

| # | ATF step | Configuration | Expected result | AC |
|---|---|---|---|---|
| 1 | **Impersonate** | Beth Anglin | Runs as an itil agent | n/a |
| 2 | **Run Server Side Script** | Negative script below | Insert blocked, nothing in the DB | AC4 |
| 3 | **Run Server Side Script** | Positive script below | Insert succeeds, Justification saved | AC4 |

Negative and positive are separate steps on purpose: a rule that blocked *every* change would pass step 2 alone, and step 3 catches that.

### Step 2 script (negative)

```javascript
(function(outputs, steps, params, stepResult, assertEqual) {

    var marker = 'ATF-NEG-' + gs.generateGUID();   // unique, so we can search for it

    var gr = new GlideRecord('change_request');
    gr.initialize();
    gr.setValue('type', 'normal');
    gr.setValue('risk', '2');
    gr.setValue('short_description', marker);
    // Justification deliberately left empty
    gr.insert();

    var check = new GlideRecord('change_request');
    check.addQuery('short_description', marker);
    check.query();
    assertEqual({ name: 'No change saved without Justification', shouldbe: false, value: check.hasNext() });

    stepResult.setOutputMessage('PASS: High-risk change without Justification was blocked');
    return true;

})(outputs, steps, params, stepResult, assertEqual);
```

### Step 3 script (positive)

```javascript
(function(outputs, steps, params, stepResult, assertEqual) {

    var gr = new GlideRecord('change_request');
    gr.initialize();
    gr.setValue('type', 'normal');
    gr.setValue('risk', '2');
    gr.setValue('short_description', 'ATF-POS high risk change');
    gr.setValue('justification', 'ATF: badge reader firmware update at HQ');
    var id = gr.insert();

    var check = new GlideRecord('change_request');      // fresh read from the DB
    if (!id || !check.get(id)) {
        stepResult.setOutputMessage('High-risk change WITH Justification was not saved');
        return false;
    }
    assertEqual({ name: 'Justification saved', shouldbe: 'ATF: badge reader firmware update at HQ',
                  value: check.getValue('justification') });

    outputs.record_id = id;
    stepResult.setOutputMessage('PASS: ' + check.getValue('number') + ' saved with a Justification');
    return true;

})(outputs, steps, params, stepResult, assertEqual);
```

---

## Test 3: QA Test - Lower Risk Change Justification Optional - Form

**Description:** Checks that Justification turns optional again when Risk is lowered from High to Moderate, and that a Moderate-risk Normal change saves without one.
**ACs:** AC5 (and AC1 again, as the starting point)

| # | ATF step | Configuration | Expected result | AC |
|---|---|---|---|---|
| 1 | **Impersonate** | Beth Anglin | Runs as an itil agent | n/a |
| 2 | **Open a New Form** | Table = `change_request` | Blank change form loads | n/a |
| 3 | **Set Field Values** | Short description = `ATF moderate risk change`; Risk = High | Fields set (Type is already Normal from the default Change Model) | n/a |
| 4 | **Field State Validation** | `justification` → Mandatory | Mandatory at High (proves the next step really changes something) | AC1 |
| 5 | **Set Field Values** | Risk = Moderate | Field set | n/a |
| 6 | **Field State Validation** | `justification` → Not mandatory | Optional again | AC5 |
| 7 | **Submit a Form** | Assert type = **Form submitted to server** | Saves with no Justification | AC5 |

---

## Suite

`QA Suite - Change Risk Justification`: T1, T2, T3. Run it before promoting the update set.

## Traceability

| AC | Requirement | Covered by |
|---|---|---|
| AC1 | Justification mandatory at High (form) | T1 step 5; T3 step 4 |
| AC2 | Save blocked without Justification (form, then checked in the DB) | T1 step 6 (browser); T1 step 9 count (database) |
| AC3 | Save succeeds with Justification (form) | T1 steps 8, 9 |
| AC4 | Server-side insert blocked / allowed | T2 steps 2, 3 |
| AC5 | Optional at Moderate, including High → Moderate | T3 steps 6, 7 |

## Known gaps (kept out to stay simple)

- **Update path:** raising an existing Low-risk change to High is not tested. The Business Rule runs on update too, so this is a good next test.
- Emergency and Standard changes aren't checked; the rule only targets Normal.
- The error message text isn't asserted.
