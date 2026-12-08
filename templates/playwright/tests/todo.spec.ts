import { test, expect } from '@playwright/test';

// UI tests for TodoMVC, the Playwright team's own practice app.
const APP = 'https://demo.playwright.dev/todomvc';

// Runs before EVERY test in this file. Each test still gets its own fresh page.
test.beforeEach(async ({ page }) => {
  await page.goto(APP);
});

test('add a to-do', async ({ page }) => {
  // FIND the input box by its placeholder text, as a user sees it
  const newTodo = page.getByPlaceholder('What needs to be done?');

  // DO: type the to-do and press Enter
  await newTodo.fill('Update badge reader firmware');
  await newTodo.press('Enter');

  // CHECK: the list holds exactly this one to-do
  await expect(page.getByTestId('todo-title')).toHaveText(['Update badge reader firmware']);

  // CHECK: the counter shows one item still to do
  await expect(page.getByTestId('todo-count')).toHaveText('1 item left');
});

test('complete a to-do', async ({ page }) => {
  const newTodo = page.getByPlaceholder('What needs to be done?');

  // Setup: two to-dos
  await newTodo.fill('Update badge reader firmware');
  await newTodo.press('Enter');
  await newTodo.fill('Test the door alarm');
  await newTodo.press('Enter');

  // DO: tick the first one
  const firstTodo = page.getByTestId('todo-item').filter({ hasText: 'Update badge reader firmware' });
  await firstTodo.getByRole('checkbox').check();

  // CHECK: it's marked done, and only one item is left
  await expect(firstTodo).toHaveClass(/completed/);
  await expect(page.getByTestId('todo-count')).toHaveText('1 item left');

  // CHECK: the Active filter shows only the unfinished one
  await page.getByRole('link', { name: 'Active' }).click();
  await expect(page.getByTestId('todo-title')).toHaveText(['Test the door alarm']);

  // CHECK: the Completed filter shows only the finished one
  await page.getByRole('link', { name: 'Completed' }).click();
  await expect(page.getByTestId('todo-title')).toHaveText(['Update badge reader firmware']);
});

test('empty to-do is not added', async ({ page }) => {
  // DO: press Enter on an empty box, then on a box with only spaces
  const newTodo = page.getByPlaceholder('What needs to be done?');
  await newTodo.press('Enter');
  await newTodo.fill('   ');
  await newTodo.press('Enter');

  // CHECK (negative): nothing was added, and the counter isn't shown at all
  await expect(page.getByTestId('todo-item')).toHaveCount(0);
  await expect(page.getByTestId('todo-count')).toBeHidden();
});
