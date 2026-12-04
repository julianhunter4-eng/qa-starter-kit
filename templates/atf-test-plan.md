# ATF test plan: <story ID> <rule>

| | |
|---|---|
| Story | <story ID> |
| Test user | <name> (`itil`, plus any needed roles), via **Impersonate** |
| Suite | `QA Suite - <area>` |

## Test 1: QA Test - <rule> - Form

**Description:** <one or two sentences: what an agent experiences, and that the save is blocked without the field and succeeds with it>. Covers AC1, AC2, AC3.

| # | ATF step | Configuration | Expected result | AC |
|---|---|---|---|---|
| 1 | Impersonate | <itil user> | Runs as an agent, not admin | n/a |
| 2 | Open a New Form | `<table>` | Form opens | n/a |
| 3 | Set Field Values | <fields that put the record in the restricted state> | Values set | n/a |
| 4 | Field Values Validation | <defaulted or calculated fields> | Setup is as expected | n/a |
| 5 | Field State Validation | <field> Mandatory | Mandatory | AC1 |
| 6 | Submit a Form | assert *Form submission canceled in browser* | Blocked | AC2 |
| 7 | Set Field Values | <field> = "ATF: <marker>" | Value set | n/a |
| 8 | Submit a Form | assert *Form submitted to server* | Saved | AC3 |
| 9 | Run Server Side Script | read the record from step 8 with GlideRecord | Stored values match | AC3 |

## Test 2: QA Test - <rule> - Server

**Description:** <one or two sentences>. Covers AC4.

| # | ATF step | Configuration | Expected result | AC |
|---|---|---|---|---|
| 1 | Impersonate | <itil user> | Runs as an agent | n/a |
| 2 | Run Server Side Script | insert in restricted state **without** the field, unique marker | Not saved (query by marker finds 0) | AC4 |
| 3 | Run Server Side Script | same insert **with** the field | Saved | AC4 |

## Test 3: QA Test - <regression case> - Form

**Description:** records outside the rule behave as before. Covers AC5.

## Traceability

| AC | Requirement | Covered by |
|---|---|---|
| AC1 | Mandatory on the form | T1 step 5 |
| AC2 | Save blocked | T1 step 6 |
| AC3 | Save succeeds | T1 steps 8–9 |
| AC4 | Server insert and update | T2 steps 2–3 (update path: <test or known gap>) |
| AC5 | Regression | T3 |

## Known gaps

- <what is deliberately not covered, for example message text, REST-level tests, other record types>
