# User Story: High-risk Normal changes require a Justification

**Story ID:** STRY-SAMPLE-003 (sample)
**Table:** Change Request `[change_request]`
**Persona:** Security operations engineer raising changes (role `itil`)

## Story

**As a** security operations engineer raising a change,
**I want** the system to require a Justification on every Normal change whose Risk is High before it can be saved,
**so that** the Change Advisory Board knows why a risky change (for example, a firmware update on site badge readers or a change to the access-control integration) is needed before they approve it.

## Background

- On the developer instance this was built on, Risk choices are **High (2)**, **Moderate (3)** and **Low (4)**. Risk is set by hand: the property `glide.ui.risk_calculate_rule` is `ui_action`, so the *Calculate Risk* business rule does not overwrite it on save.
- **Justification** is an existing field on the form's **Planning** tab. Nothing makes it mandatory today (no UI Policy, Business Rule or Data Policy on it).

## Acceptance Criteria

**AC1: Form makes Justification mandatory**
- **Given** I am an `itil` user on a new Normal change
- **When** I set Risk to High
- **Then** Justification shows as mandatory.

**AC2: Form blocks the save**
- **Given** a Normal change with Risk = High and an empty Justification
- **When** I click Submit
- **Then** the change is not saved.

**AC3: Save succeeds once Justification is filled in**
- **Given** a Normal change with Risk = High
- **When** I fill in Justification and Submit
- **Then** the change saves with Risk = High and my Justification.

**AC4: Server-side enforcement (no bypass)**
- **Given** a Normal change with Risk = High is created **without** the form (REST API, import, script)
- **When** Justification is empty
- **Then** the insert is aborted with an error message; with a Justification it saves.

**AC5: Lower risk stays optional**
- **Given** a Normal change with Risk = Moderate or Low (including one switched down from High on the form)
- **Then** Justification is optional and the change saves without it.

## Suggested implementation (for the developer)

| Piece | Type | Why |
|---|---|---|
| `Change - High risk Normal requires Justification` | **UI Policy** on change_request, condition `Type is Normal` AND `Risk is High`, action: `justification` Mandatory = true, *Reverse if false* checked | Instant feedback on the form (AC1, AC2, AC5) |
| `Block High risk change w/o Justification` | **Business Rule**, *before* insert + update, condition `Type is Normal` AND `Risk is High` AND `Justification is empty`; script calls `gs.addErrorMessage(...)` and `current.setAbortAction(true)` | Closes the API, import and script paths (AC4) |

> **Build note:** the UI Policy Action can be added from the policy's related list or with the ATF Builder API (`/ui_policy_action`).

> **Data impact:** the developer instance this was built on had **38 active Normal changes with Risk = High and no Justification**. Once the Business Rule is active, each one is blocked from saving until someone adds a Justification. On a real instance this needs a data clean-up or a rule that only applies to new changes.

## Definition of Done
- UI Policy and Business Rule are captured in an update set.
- The ATF tests in `atf-tests.md` pass on the test instance.
- A peer has reviewed the update set.
