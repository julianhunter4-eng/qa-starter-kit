# Test review: discount code checkout test (example)

All data is made up. The test under review, as an AI assistant first wrote it:

```ts
test('discount', async ({ page }) => {
  await page.goto('https://shop-test.example.com/login');
  await page.fill('#user', 'admin');
  await page.fill('#pass', 'Admin123!');
  await page.click('text=Sign in');
  await page.goto('https://shop-test.example.com/cart/4411');   // existing cart
  await page.fill('.promo input', 'SAVE10');
  await page.click('.promo button');
  await page.waitForTimeout(3000);
  try {
    await expect(page.locator('.total')).toBeVisible();
  } catch (e) {
    console.log('total not shown');
  }
});
```

## Verdict: Changes required

The test can pass while the discount is completely broken: its only check is that a total is visible, inside a `try` that swallows the failure. It also signs in as admin with a password in the code and reuses a shared cart.

## What it covers

- Story "Discount code at checkout", AC1 (valid code reduces the total): intended, but not actually checked.
- AC2 and AC3: not covered.

## Findings

| # | Severity | Where | Finding | Why it matters | Suggested fix |
|---|---|---|---|---|---|
| 1 | Must fix | lines 10–14 | The assertion is inside `try/catch`, so it can never fail | A broken discount still shows green | Remove the `try/catch` |
| 2 | Must fix | line 11 | Only checks the total is visible, not its value | Any total passes, including no discount | `await expect(page.getByTestId('order-total')).toHaveText('$90.00')` |
| 3 | Must fix | lines 3–4 | Signs in as admin, password in the code | Admin hides permission bugs; the password is now in git and in traces | Sign in as a shopper test account through stored auth state; read secrets from the environment |
| 4 | Must fix | line 6 | Uses existing cart 4411 | Depends on shared data that another test or person can change; doesn't exist on other environments | Create the cart in the test (API call in `beforeEach` or a fixture) with a $100.00 item |
| 5 | Should fix | line 9 | `waitForTimeout(3000)` | Slow, and still flaky when the server takes 3.1 s | Delete it: the `toHaveText` assertion waits by itself |
| 6 | Should fix | lines 7–8, 11 | CSS locators `.promo input`, `.total` | Break on a restyle | `getByLabel('Discount code')`, `getByRole('button', { name: 'Apply' })`, `getByTestId('order-total')` |
| 7 | Should fix | whole test | Screen only; nothing checks the stored order | The screen can show $90.00 while the order saves $100.00 | After applying, GET the order through the API and assert `discount: 10` and `total: 90.00` |
| 8 | Nice to have | line 1 | Name "discount" says nothing | A red result doesn't say what broke | `'valid code reduces the total by its percentage (AC1)'` |

## Coverage gaps

- No negative tests: expired code (AC2), second code (AC3).
- No evidence the test has ever been red. After the fixes, run it once expecting `$80.00` to see it fail.

## What's good

- It targets the right story and the most important AC.
- It uses Playwright's `expect`, so once the `try/catch` is gone it waits correctly.

## How this was checked

Read the test and the story's ACs. Didn't run it: it needs the test site and an account.
