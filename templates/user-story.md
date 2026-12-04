# User Story: <one-line rule>

**Story ID:** <ID>
**Table:** <Label> `[<table_name>]`
**Persona:** <who> (role `<role>`)

## Story

**As a** <persona>,
**I want** <the rule>,
**so that** <the business reason>.

## Background

- Why the rule matters to the business.
- Instance facts checked read-only: choice values, field defaults, existing UI Policies, Business Rules and Data Policies on the field.

## Acceptance Criteria

**AC1 (form, new record):** Given <state>, when <action>, then <field> is mandatory.
**AC2 (save blocked):** Given <state> and <field> empty, when the user saves, then the save is blocked with a message.
**AC3 (save succeeds):** Given <state> and <field> filled, when the user saves, then the record saves.
**AC4 (server, insert and update):** Given a script, import or API call, when a record in <state> with <field> empty is inserted or updated, then it is rejected.
**AC5 (regression):** Given a record not in <state>, when it is saved without <field>, then it saves as before.

## Suggested implementation

- Client side: UI Policy on `<table>` when <condition>, action <field> Mandatory = true (on load, reverse if false).
- Server side: before insert/update Business Rule with condition <condition>^<field>ISEMPTY, `gs.addErrorMessage(...)` and `current.setAbortAction(true)`.

> **Data impact:** <N> existing records would be blocked from saving. Plan a data fix or limit the rule to new records.

## Definition of Done

- [ ] UI Policy and Business Rule in an update set (or the scoped app)
- [ ] ATF tests in `atf-tests.md` pass; the server test is in the PR smoke suite
- [ ] Instance Scan of the update set has no new Critical or High findings
