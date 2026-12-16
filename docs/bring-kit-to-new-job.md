# Bringing This Kit to a New Job

How to move this kit from a personal GitHub repo into an employer's repo, as a reviewed pull request.

**Before you start:** get your manager's or security team's okay to bring in an outside repo. Only copy the generic kit in; never push the employer's code or data back into your personal repo.

## On your personal PC

1. Open qa-starter-kit on GitHub, go to **Settings**, then **Collaborators**, then **Add people**, and add your work GitHub username.

## On the work machine

2. Accept the invite. It's in your work account's email or at github.com/notifications.
3. Get the kit into its own folder. Either click **Code**, then **Download ZIP**, and unzip it, or clone it:

   ```
   git clone https://github.com/YOUR-USERNAME/qa-starter-kit.git
   ```

4. Clone their repo into a separate folder and make a branch:

   ```
   git clone THEIR-REPO-URL
   cd THEIR-REPO-NAME
   git checkout -b add-qa-starter-kit
   ```

5. Copy the kit's pieces into their repo folder: `CLAUDE.md`, `README.md`, `CONTRIBUTING.md`, `skills`, `docs`, `.github`, and any templates, scripts or examples you want. Leave out the kit's `.git` folder.
   - `.github` is hidden. On a Mac press Cmd+Shift+. in Finder; on Windows use View, then Show, then Hidden items.
   - Each person installs the skills on their own machine with `cp -R skills/* ~/.claude/skills/` (see the README's Day one).
   - If they already have a `CLAUDE.md` or `README`, add your text to theirs instead of replacing it.

6. Commit and push:

   ```
   git add .
   git commit -m "Add QA starter kit"
   git push -u origin add-qa-starter-kit
   ```

7. On their GitHub page, click **Compare & pull request**, add a short summary and create it. A teammate reviews and merges.

## Clean up

8. Back on your personal PC, remove your work account from Collaborators.

## After it's merged

- Work through `docs/new-instance-checklist.md` for each instance the tests run on.
- Edit `CLAUDE.md` for their setup: instances, scoped apps or update sets, naming rules, test data rules.
- If they don't use GitHub Actions (for example Azure DevOps or Jenkins), keep the ATF API calls and rewrite the pipeline wrapper.
- Ask their admins for an integration user with the `sn_cicd.sys_ci_automation` role for CI runs.

## If they don't use GitHub

Download the ZIP on your personal PC and bring it in however IT allows. Many companies block USB drives and personal email, so ask IT first. Then start at step 4 in their version control system.

Claude Code on the work machine can run steps 4 to 7 once both folders are there.
