# Test plan: discount code at checkout

All data here is made up.

## Story

As a shopper, I want to apply a discount code at checkout so that I pay the promotional price.

- **AC1:** Given a valid, unexpired code, when I apply it, then the order total drops by the code's percentage.
- **AC2:** Given an expired code, when I apply it, then I see "This code has expired" and the total doesn't change.
- **AC3:** Only one code can be applied per order.

## Open questions

| # | Question | Test it would add |
|---|---|---|
| Q1 | Is the code case-sensitive (`SAVE10` vs `save10`)? | TC-10: lowercase code applies, or is refused |
| Q2 | Does "expired" mean after the end date, or after the end of that day, and in whose time zone? | TC-11: code used at 23:59 on its last day |
| Q3 | What message shows for a code that doesn't exist? AC2 only covers expired codes. | TC-12: unknown code shows its own message |
| Q4 | Is the discount taken before or after tax and shipping? | TC-13: total with tax and shipping |

## Assumptions

- **Assumption:** percentages are whole numbers from 1 to 100.
- **Assumption:** removing a code is allowed, and puts the total back.

## Test cases

| ID | Title | Type | Technique | Preconditions / data | Steps | Expected result | AC |
|---|---|---|---|---|---|---|---|
| TC-01 | Valid code reduces the total | Positive | Happy path | Cart $100.00; code `SAVE10` (10%, ends next month) | Apply `SAVE10` | Total $90.00; code shown as applied | AC1 |
| TC-02 | Code on its last valid day still works | Edge | Boundary | Code ends today | Apply it | Discount applied | AC1 |
| TC-03 | Code the day after it ends is refused | Negative | Boundary | Code ended yesterday | Apply it | "This code has expired"; total unchanged | AC2 |
| TC-04 | Expired code leaves the stored order unchanged | Negative | Check where it lives | As TC-03 | Apply, then read the order through the API | Order total and discount field unchanged | AC2 |
| TC-05 | Second code is refused | Negative | Decision table | `SAVE10` applied; second valid code `SHIP5` | Apply `SHIP5` | Refused with a message; only `SAVE10` applied | AC3 |
| TC-06 | Replacing a code works | Positive | State transition | `SAVE10` applied | Remove it, apply `SHIP5` | Only `SHIP5` applied, total correct | AC3 |
| TC-07 | 100% code makes the total $0.00, not negative | Edge | Boundary | Code `FREE100` | Apply it | Total $0.00 | AC1 |
| TC-08 | Code applied through the API follows the same rules | Negative | Other entry point | Expired code | POST the code to the order API | 4xx with the expired message; order unchanged | AC2 |
| TC-09 | Orders without a code are unaffected | Regression | Regression | Cart $100.00 | Check out with no code | Total $100.00 | AC1 |

## Traceability

| AC | Covered by | Gaps |
|---|---|---|
| AC1 | TC-01, TC-02, TC-07, TC-09 | Rounding of odd amounts (Q4) |
| AC2 | TC-03, TC-04, TC-08 | Time zone of "expired" (Q2) |
| AC3 | TC-05, TC-06 | None |

## Automation notes

- **API tests (most rules, fast):** TC-03, TC-04, TC-05, TC-07, TC-08. Smoke set on every PR: TC-04, TC-05, TC-08.
- **UI tests:** TC-01 (the shopper sees the new total and the applied code), TC-03 (the message). Smoke: TC-01.
- **Manual:** look and wording of messages until Q3 is answered.

## Out of scope

- Creating and managing codes in the admin screens (a separate story).
- Load on checkout during a sale.
