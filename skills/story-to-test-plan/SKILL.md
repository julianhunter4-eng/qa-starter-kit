---
name: story-to-test-plan
description: Turn a user story and its acceptance criteria into a tool-agnostic test plan — positive scenarios, edge cases, boundary values, negative tests, role/permission checks and regression — with every test traced back to an acceptance criterion, gaps in the criteria called out as questions, and a traceability table. Use this when the user pastes a story or requirement and asks for test cases, test scenarios, a test plan, edge cases, negative tests, coverage or traceability, or asks "how would you test this?" for any web app, API or Salesforce feature. For ServiceNow stories that need an ATF build (steps, GlideRecord, build scripts), use atf-from-story instead.
---

# Story to test plan

Produce one markdown file, `test-plan.md`, from a user story. It works for any app and any tool: the plan says *what* to test and *why*; automation choices come last.

A worked example is in `references/example-test-plan.md`. Read it before writing, and match its structure and depth. Don't copy its content.

## 1. Read the story like a QA lead

- Number the acceptance criteria AC1, AC2… using the author's wording. Don't rewrite them silently.
- **Find the gaps before writing tests.** For each AC ask: what's the boundary? what's the empty, missing or wrong input? who is *not* allowed? what happens on update, not just create? what about other ways in (API, import, bulk edit)? what existing behaviour must not change? what if it already exists (duplicates, re-issue)? who did it and when (audit trail), especially for approvals and security actions? which time and time zone apply to dates and cut-offs?
- Write each gap as a **question for the product owner** in an "Open questions" section, with the test you'd add once it's answered. Never invent the answer and test it as if it were a requirement.
- Mark any assumption you had to make with **Assumption:** so a reviewer can overrule it.

## 2. Design the tests

Use these techniques where they fit, and name the technique in the table so a reviewer sees why the test exists. A negative test's technique is never "Happy path": name the technique that found it.

| Technique | Use when | Example |
|---|---|---|
| Happy path | Every AC | Valid input saves |
| Equivalence partitions | Inputs fall into groups that behave the same | One test per group, not per value |
| Boundary values | Limits, lengths, dates, amounts | At, just below, just above the limit |
| Negative | Invalid, empty, duplicate, wrong type | Save is refused with a clear message |
| Decision table | Two or more conditions combine | Risk × Type → required or not |
| State transition | Records move through statuses | Allowed and blocked moves |
| Role / permission | Anything with access rules | Allowed role can, others can't |
| Other entry points | Rules enforced in a UI | Same rule via API, import, bulk edit |
| Regression | The change touches shared behaviour | Records the rule shouldn't affect still work |

QA-lead rules, and why:
- **Every AC gets at least one positive and one negative test.** A rule that blocks everything passes a negative test alone; the positive test catches that.
- **One behaviour per test.** When it fails, the name tells you what broke.
- **Tests create their own data.** Never depend on another test or on shared records.
- **Check the result where it lives.** For a save, check the stored record (database, API GET), not only the screen.
- **Test as a realistic role**, not an admin, which can hide permission bugs.
- **Use synthetic data only.** No real customer, client or employee data in tests or examples.
- **Add the non-functional tests the story implies.** A screen or form change gets accessibility checks (keyboard, labels, contrast; WCAG 2.2 AA unless the team uses another standard); a list, search, import or integration gets a performance check at realistic volume. If the story doesn't say how fast or which standard, raise it as an open question.

## 3. Write test-plan.md

Sections, in this order:

1. **Story** — as given, with numbered ACs.
2. **Open questions** — gaps, each with the test it would add.
3. **Assumptions**.
4. **Test cases** — table: `ID | Title | Type | Technique | Preconditions / data | Steps | Expected result | AC`. Type is Positive, Negative, Edge, Permission, Regression. IDs are TC-01, TC-02…
5. **Traceability** — `AC | Covered by | Gaps`. An AC with no test is a defect in the plan: fix it before finishing.
6. **Automation notes** — for each test, where it belongs: API test (fast, most rules), UI test (what users see and click), manual (exploratory, visual, one-off), and which belong in a **smoke set** run on every pull request vs the full regression.
7. **Out of scope** — what you're deliberately not testing, and why.

## 4. Finish

- Check the traceability table: every AC covered, negatives included.
- Then explain in a few lines: how many tests per type, the open questions that matter most, and which tests you'd automate first.
- Say plainly that the plan hasn't been run against the app.
