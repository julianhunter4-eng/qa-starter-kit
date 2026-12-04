# Test names and descriptions

**Test name:** `<Prefix> Test - <rule in plain words> - <Form or Server>`

- `Form` = runs in the browser (needs a Client Test Runner). `Server` = headless, safe for CI.
- Keep the rule part identical across a story's tests so they sort together.
- Examples: `QA Test - High Risk Change Needs Justification - Form`, `QA Test - High Risk Change Needs Justification - Server`.

**Suite name:** `<Prefix> Suite - <area or purpose>`, for example `QA Suite - Change Risk CI`.

**Description (one or two sentences):** who does what, what must happen, and which ACs it covers.

> Checks that an agent raising a new Normal change with Risk = High on the form must fill in Justification. The save is blocked without it and succeeds with it. Covers AC1, AC2, AC3 of <story ID>.

**Other records:** `<Prefix> Check - <rule>` for Instance Scan checks; Business Rule names stay under 40 characters.
