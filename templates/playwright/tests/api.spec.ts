import { test, expect } from '@playwright/test';

// API tests against the local json-server (started by webServer in playwright.config.ts).
// No browser: the `request` fixture sends HTTP calls straight to the API.
// ATF tie-in: like "Send REST Request - Inbound" + "Assert Status Code" + "Assert JSON Response Payload Element".

// @smoke: the most important API path.
test('create, read and delete a to-do', { tag: '@smoke' }, async ({ request }) => {
  // Unique title, like 'ATF-NEG-' + gs.generateGUID(), so this test can't mix up its data with anyone else's.
  const title = `API test ${Date.now()}`;

  // DO: create it
  const created = await request.post('/todos', { data: { title, completed: false } });

  // CHECK: 201 Created, and the response echoes what we sent plus a new id
  expect(created.status()).toBe(201);
  const body = await created.json();
  expect(body.title).toBe(title);
  expect(body.id).toBeTruthy();

  // CHECK: a fresh read returns the same item (don't trust the POST response alone)
  const read = await request.get(`/todos/${body.id}`);
  expect(read.status()).toBe(200);
  expect((await read.json()).title).toBe(title);

  // DO: clean up
  const deleted = await request.delete(`/todos/${body.id}`);
  expect(deleted.ok()).toBeTruthy();

  // CHECK: it's really gone
  const after = await request.get(`/todos/${body.id}`);
  expect(after.status()).toBe(404);
});

test('missing to-do returns 404', async ({ request }) => {
  // Negative test: ask for something that doesn't exist, expect a clean 404 (not a crash, not a 200)
  const res = await request.get('/todos/does-not-exist');
  expect(res.status()).toBe(404);
});
