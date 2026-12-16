# Contributing

Every change to this kit goes through a branch, a pull request and a review. Nobody pushes to `main`.

## Steps

1. Make a branch from `main` with a short name, for example `add-catalog-tests`.
2. Make the change. Keep one change per pull request where you can.
3. Open a pull request and fill in the template. A teammate reviews it. The author doesn't merge their own pull request.
4. Fix what the review finds, then the reviewer approves and merges.

## Rules

- **No secrets.** No passwords, tokens, API keys or keychain values in any file, commit or pull request text. Credentials live in GitHub secrets, typed in by a person.
- **No real data.** No customer data or production records. Use synthetic data or vendor demo data.
- **Dry run first.** Build and reset scripts start with `DRY_RUN = true`. Say in the pull request that the dry run passed.
- **Fail first.** A new test should be shown red at the expected step (rule off), then green (rule on). Put both results in the pull request.
- **Agent-written work is reviewed like any other.** If a coding agent drafted it, a person still checks every acceptance criterion and step before merge.
- **Keep the guides current.** If you add a platform, a folder or a new kind of check, update `CLAUDE.md` and the folder list in `README.md` in the same pull request. If you find a new platform gotcha, add it to `skills/atf-from-story/references/platform-gotchas.md`.
- **Instance-specific values** (choice values, user names, sys_ids) go in a `CONFIG` block with a comment, and on `docs/new-instance-checklist.md` if they're new.
