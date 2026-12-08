# Defect writer examples

All data is made up. The three examples use the discount-code story from story-to-test-plan's example.

---

## Example A: product defect

**Call: product defect.** The test expects a $0.00 total for a 100% code, which is what AC1 implies (the total drops by the code's percentage, so it can't go below zero). Rerun failed the same way, the data is created by the test, and a direct API call gives the same result, so the app is wrong.

### Bug: 100% discount code makes the order total negative when shipping is added

- **Summary:** Applying a 100% code to an order with shipping gives a total of -$5.00 instead of $0.00.
- **Environment:** test site `https://shop-test.example.com`, build 2026.12.3, Chromium 1.65, role: shopper, 8 Dec 2026 14:20 UTC.
- **Preconditions and test data:** cart with one item at $100.00, standard shipping $5.00; code `FREE100` (100%, ends next month), created by the test.

**Steps to reproduce**
1. Sign in as a shopper.
2. Add the $100.00 item to the cart and choose standard shipping.
3. At checkout, apply `FREE100`.

- **Expected:** total $0.00, or $5.00 if shipping isn't discounted (AC1; see open question Q4 on the plan).
- **Actual:** total shows -$5.00, and the order API returns `"total": -5.00`.
- **Evidence:** TC-07 failed at `expect(total).toHaveText('$0.00')`, received `-$5.00`; CI run link; trace `test-results/discount-TC-07/trace.zip`.
- **Severity:** High: a negative total could refund money. **Priority:** High: codes go live with the holiday sale.
- **Traceability:** story Discount code at checkout, AC1, TC-07.
- **Notes:** reproduces every time; no workaround for shoppers.
- **Regression test:** TC-07, plus a new API test for 100% codes with shipping.

---

## Example B: test defect

**Call: test defect.** The test fails with a strict mode violation on `getByText('SAVE10')`: the code appears twice on the page (in the input and in the "applied" badge). The app behaves as AC1 says; the locator is too loose.

- **What failed:** TC-01 at `page.getByText('SAVE10').isVisible()`: "strict mode violation: resolved to 2 elements".
- **Why the app is right:** the screenshot shows the code applied and the total at $90.00, as AC1 requires.
- **Fix:**
  ```ts
  // before
  await expect(page.getByText('SAVE10')).toBeVisible();
  // after: check the applied-code badge only
  await expect(page.getByTestId('applied-code')).toHaveText('SAVE10');
  ```
- **How to confirm:** rerun TC-01; it should pass. Change the expected code to `SAVE20` once to check it can still fail.
- **Lesson:** text locators break when the same text shows twice; prefer a role or test id for checks.

---

## Example C: not yet known

**Call: not yet known.** TC-05 timed out waiting for the "Only one code per order" message in one CI run, and passed on retry. That's flaky, not a confirmed bug.

Next checks, in order:
1. **Open the trace from the failed attempt** at the failing step: was the message slow, missing, or covered by a spinner? Missing means product; slow or covered points at timing.
2. **Check the test data:** did the test create both codes itself, or reuse one another test changed?
3. **Compare with the last green run:** same build? Any deploy in between?
4. **Reproduce by API:** apply two codes through the order API ten times. A wrong answer even once is a product bug.
5. **If it's timing:** wait on the message with an assertion, never a sleep, and keep the test in the quarantine list until it's been green for a week.
