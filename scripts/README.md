# Background scripts

Run in **System Definition → Scripts - Background**, scope **global**, on a sub-production instance. Both start with `DRY_RUN = true`: run once, read the plan, then set it to `false`.

| Script | What it does | Edit first |
|---|---|---|
| `build-atf-test.js` | Creates an ATF test, its steps and their inputs, then reads every input back. This is the v3 change-risk build (step 9 counts with GlideAggregate). Proven 9/9 on the change-risk example. | `CONFIG` block and the step list. Use `{{Sn}}` for data pills to step n. |
| `reset-by-name.js` | Deletes a test (with steps and results), a UI Policy (with actions) and a Business Rule, found by exact name. Stops if a name matches more than one record. | The names at the top. Deletes are permanent. |

The atf-from-story skill keeps its own copy of the same v3 script at `skills/atf-from-story/references/example-build-script.js`. If you change one, change both.
