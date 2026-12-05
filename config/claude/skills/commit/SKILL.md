---
name: commit
description: Commit the current changes with a concise message that matches the repo's style (never pushes)
model: haiku
disable-model-invocation: true
allowed-tools: Bash(git status *) Bash(git diff *) Bash(git log *) Bash(git add *) Bash(git commit *)
---

Commit the current changes. When there are no staged or unstaged changes, say so and stop.

1. Run `git status` and `git diff` (staged and unstaged) to see what changed, and `git log --oneline -5` to match this repo's commit message style.
2. Choose the files to commit. When the user already staged files, commit only those. Otherwise stage the relevant changed and new files by name (`git add <file>`; `git add -A` and `git add .` stage too much). Skip files that look like secrets (.env, credentials, keys) and warn if any were skipped.
3. Write the message in the repo's existing style, focused on why the change was made:
   - A summary line of 60 characters or less.
   - Optionally, a body after a blank line, wrapped at 80 characters per line.
4. Create a new commit; leave the history as is (no amend), run hooks, and leave pushing to the user.
5. Run `git status` to confirm the commit succeeded. When a pre-commit hook fails, fix the issue, re-stage, and create a new commit.
