---
name: refactor
description: Propose 2-4 refactor options with trade-offs and a recommended next step; plans only, no edits
argument-hint: "[file, symbol or feature]"
allowed-tools: Read Grep Glob
disable-model-invocation: true
---

Analyze the requested scope and propose practical refactor options. This skill is read-only: present the options and wait for the user to choose before changing any file.

Context snapshot:

- Diff summary:
  !`git diff --stat`

Target scope:

- Use the user message to identify the primary target (file path, symbol, or feature).
- Read the files named in the message, whether attached or written as paths or `@file` references.
- If no target is specified, assume refactor options are wanted for uncommitted changes.

Output requirements:

- Produce 2-4 concrete refactor options with trade-offs.
- Recommend one "best next step".

The user's message (empty when none was given):

<prompt>
$ARGUMENTS
</prompt>
