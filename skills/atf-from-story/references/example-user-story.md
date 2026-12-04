# User Story: P1 incidents require an Assignment group

**Story ID:** STRY-SAMPLE-001 (practice)
**Table:** Incident `[incident]`
**Persona:** Service Desk agent (role `itil`)

## Story

**As a** Service Desk agent,
**I want** the system to require an Assignment group on every Priority 1 – Critical incident before it can be saved,
**so that** critical outages are never left unrouted and a resolver team is engaged immediately.

## Background

On the out-of-box Incident form, **Priority is calculated** from **Impact × Urgency** using the Priority Lookup rules. Impact = 1 – High and Urgency = 1 – High results in Priority = 1 – Critical. Agents set Impact and Urgency, and they don't type Priority directly.

## Acceptance Criteria

**AC1: Form makes the field mandatory**
- **Given** I am an `itil` user on a new or existing Incident form
- **When** Impact and Urgency are set so Priority becomes 1 – Critical
- **Then** the Assignment group field shows as mandatory (red asterisk).

**AC2: Form blocks the save**
- **Given** Priority is 1 – Critical and Assignment group is empty
- **When** I click Submit or Save
- **Then** the record is not saved and I see a message that Assignment group is required.

**AC3: Save succeeds once a group is filled in**
- **Given** Priority is 1 – Critical
- **When** I fill in Assignment group and Submit
- **Then** the record saves with Priority = 1 and the Assignment group I chose.

**AC4: Server-side enforcement (no bypass)**
- **Given** a P1 incident is created or updated **without** the form (import set, REST API, background script, list edit)
- **When** Assignment group is empty
- **Then** the insert or update is aborted and an error message is logged or returned.

**AC5: No change for other priorities**
- **Given** Priority is 2, 3, 4 or 5
- **Then** Assignment group stays optional (current behaviour).

## Suggested implementation (for the developer)

| Piece | Type | Why |
|---|---|---|
| `Incident – P1 requires Assignment group` | **UI Policy** on incident, condition `Priority is 1 - Critical`, action: `assignment_group` Mandatory = true, *Reverse if false* checked | Gives the agent instant feedback on the form (AC1, AC2, AC5) |
| `Block P1 without Assignment group` | **Business Rule**, *before* insert + update, condition `Priority is 1 - Critical` AND `Assignment group is empty`; script calls `gs.addErrorMessage(...)` and `current.setAbortAction(true)` | UI Policies only run in the browser, so this closes the API, import and script path (AC4) |

## Definition of Done
- UI Policy and Business Rule are captured in an update set.
- The ATF suite in `atf-tests.md` passes in the sub-production instance.
- A peer has reviewed the update set.
