import { type Page, type Locator } from '@playwright/test';

/**
 * Page object for the TodoMVC page.
 *
 * It knows HOW to work the page: where things are (locators) and what a user does (actions).
 * It never decides pass or fail: the tests keep every expect(), so each test still shows what it proves.
 * If the page changes, fix it here once instead of in every test.
 */
export class TodoPage {
  static readonly URL = 'https://demo.playwright.dev/todomvc';

  // Locators: where things are. readonly, so a test can't replace one by mistake.
  readonly newTodo: Locator;
  readonly items: Locator;
  readonly titles: Locator;
  readonly count: Locator;
  readonly clearCompletedButton: Locator;

  constructor(readonly page: Page) {
    this.newTodo = page.getByPlaceholder('What needs to be done?');
    this.items = page.getByTestId('todo-item');
    this.titles = page.getByTestId('todo-title');
    this.count = page.getByTestId('todo-count');
    this.clearCompletedButton = page.getByRole('button', { name: 'Clear completed' });
  }

  async goto() {
    await this.page.goto(TodoPage.URL);
  }

  async addTodo(title: string) {
    await this.newTodo.fill(title);
    await this.newTodo.press('Enter');
  }

  async addTodos(...titles: string[]) {
    for (const title of titles) await this.addTodo(title);
  }

  /** One row, found by its text, so tests never depend on the row's position. */
  item(title: string): Locator {
    return this.items.filter({ hasText: title });
  }

  async toggle(title: string) {
    await this.item(title).getByRole('checkbox').check();
  }

  /** Double-clicks a row and returns its edit box, so the test can check it and type. */
  async startEdit(title: string): Promise<Locator> {
    const row = this.item(title);
    await row.dblclick();
    return row.getByRole('textbox', { name: 'Edit' });
  }

  /** The delete button only appears on hover, so it's returned for tests that check it's hidden first. */
  deleteButton(title: string): Locator {
    return this.item(title).getByRole('button', { name: 'Delete' });
  }

  async delete(title: string) {
    await this.item(title).hover();
    await this.deleteButton(title).click();
  }

  async clearCompleted() {
    await this.clearCompletedButton.click();
  }

  /** The app's saved list from local storage (where the data lives), without the random ids. */
  async savedTodos(): Promise<{ title: string; completed: boolean }[]> {
    const saved = await this.page.evaluate(() => JSON.parse(localStorage.getItem('react-todos') ?? '[]'));
    return saved.map((t: { title: string; completed: boolean }) => ({ title: t.title, completed: t.completed }));
  }
}
