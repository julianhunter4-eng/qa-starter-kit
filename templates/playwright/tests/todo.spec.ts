import { test, expect } from '@playwright/test';
import { TodoPage } from '../pages/todo-page';

// UI tests for TodoMVC, the Playwright team's own practice app.
// HOW to work the page lives in pages/todo-page.ts; WHAT each test proves (every expect) stays here.

let todoPage: TodoPage;

// Runs before EVERY test in this file. Each test still gets its own fresh page.
test.beforeEach(async ({ page }) => {
  todoPage = new TodoPage(page);
  await todoPage.goto();
});

// @smoke: the most important UI path. Runs on every pull request; everything else runs nightly.
test('add a to-do', { tag: '@smoke' }, async () => {
  await todoPage.addTodo('Update badge reader firmware');

  // CHECK: the list holds exactly this one to-do, and one item is still to do
  await expect(todoPage.titles).toHaveText(['Update badge reader firmware']);
  await expect(todoPage.count).toHaveText('1 item left');
});

test('complete a to-do', async ({ page }) => {
  await todoPage.addTodos('Update badge reader firmware', 'Test the door alarm');

  // DO: tick the first one
  await todoPage.toggle('Update badge reader firmware');

  // CHECK: it's marked done, and only one item is left
  await expect(todoPage.item('Update badge reader firmware')).toHaveClass(/completed/);
  await expect(todoPage.count).toHaveText('1 item left');

  // CHECK: the Active filter shows only the unfinished one
  await page.getByRole('link', { name: 'Active' }).click();
  await expect(todoPage.titles).toHaveText(['Test the door alarm']);

  // CHECK: the Completed filter shows only the finished one
  await page.getByRole('link', { name: 'Completed' }).click();
  await expect(todoPage.titles).toHaveText(['Update badge reader firmware']);
});

test('empty to-do is not added', async () => {
  // DO: press Enter on an empty box, then on a box with only spaces
  await todoPage.newTodo.press('Enter');
  await todoPage.addTodo('   ');

  // CHECK (negative): nothing was added, and the counter isn't shown at all
  await expect(todoPage.items).toHaveCount(0);
  await expect(todoPage.count).toBeHidden();
});
