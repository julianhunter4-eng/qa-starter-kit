# Background scripts

Run in **System Definition → Scripts - Background**, scope **global**, on a sub-production instance. Both start with `DRY_RUN = true`: run once, read the plan, then set it to `false`.

| Script | What it does | Edit first |
|---|---|---|
| `build-atf-test.js` | Creates an ATF test, its steps and their inputs, then reads every input back. Proven 9/9 on the change-risk example. | `CONFIG` block and the step list. Use `{{Sn}}` for data pills to step n. |
| `reset-by-name.js` | Deletes a test (with steps and results), a UI Policy (with actions) and a Business Rule, found by exact name. Stops if a name matches more than one record. | The names at the top. Deletes are permanent. |

The atf-from-story skill uses `build-atf-test.js` as its template for new tests.
