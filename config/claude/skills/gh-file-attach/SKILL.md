---
name: gh-file-attach
description: Attaches local images or videos (screenshots, before/after, screen recordings) to GitHub pull requests and issues using the native `gh --attach` flag. Use when asked to add, upload, or embed screenshots, images, or videos in a PR description, PR comment, or issue comment, or as proof of work for a UI change.
---

# gh-file-attach

`gh` can upload local images and videos to GitHub natively with `--attach`. The file is uploaded
to GitHub's `user-attachments` storage and embedded in the body as markdown. No browser
automation or manual upload is needed.

Supported commands (verified on gh 2.103.3):

- `gh pr create`, `gh pr edit`, `gh pr comment`
- `gh issue create`, `gh issue edit`, `gh issue comment`

## Syntax

```sh
--attach '<file>#<alt text>'
```

- Repeat the flag for multiple files (max 50 per command).
- Alt text goes after `#`. Without it the filename is used.
- Videos (`mp4`, `mov`) render as a player and cannot have alt text. Do not add `#...`.
- Only image and video files are accepted.

## Where the file lands

- If the body already references the file, such as `![alt](./login.png)`, that reference is
  rewritten to the uploaded URL. The path in the body must match the `--attach` path exactly.
  Alt text written in the body is kept.
- Attached files the body does not reference are appended to the end of the body.
- With `--body-file`, relative paths resolve against the body file's directory, then the working
  directory.

## Recipes

Create a PR with screenshots appended:

```sh
gh pr create --title "..." --body "..." \
  --attach './before.png#Before' --attach './after.png#After'
```

Place images inside a structured body:

```sh
gh pr create --title "..." --body $'## Screenshots\n\n![Login error](./login.png)\n' \
  --attach ./login.png
```

Comment on an existing PR or issue:

```sh
gh pr comment 13 --attach './login.png#The login error state'
gh issue comment 12 --attach ./demo.mp4
```

Append to an existing PR description (without `--body`, the current body is kept and files are
appended):

```sh
gh pr edit 23 --attach './login.png#The login error state'
```

To place images in a specific spot, read the body, add a section referencing the files, and pass
it with `--body` plus matching `--attach` paths.

## Gotchas

- **A `#` in a filename** is read as the alt text separator. Copy the file to a plain name
  (e.g. in `/tmp`) first.
- **Not idempotent.** Re-running `pr edit` appends the images again, and comments post again. Rewrite the body to remove stale URLs before retrying.
- **Partial failure:** successful uploads are kept, the PR/comment URL is still printed, and the exit
  status is non-zero. Report which files failed.
- Requires push access. Works on GitHub.com and Enterprise Cloud, not Enterprise Server.

## Verify

```sh
gh pr view <PR> --json body,comments \
  | grep -o 'user-attachments/assets' | wc -l
```

The count should match the number of files attached.
