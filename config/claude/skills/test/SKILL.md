---
name: test
description: Write unit tests for the uncommitted changes or given files, following the project's test framework and style
argument-hint: "[file, symbol or feature]"
model: sonnet
disable-model-invocation: true
---

Write unit tests for current changes or files provided in the user's message.

Target scope:

- Use the user message to identify the primary target (file path, symbol, or feature).
- Read the files named in the message, whether attached or written as paths or `@file` references.
- If no target is specified, assume tests are wanted for uncommitted changes.

Repository snapshot:

- Git status:
  !`git status --short`
- Diff summary:
  !`git diff --stat`

Testing requirements:

- Follow the project's existing test patterns, frameworks and libraries, so the new tests stay consistent with the suite.
- Read similar and related tests in the codebase to understand the style and approach.
- Suggest a new framework or library when there is a clear gap in the current testing approach that a new tool fills.
- For new logic or a bug fix, run the new tests before the implementation exists (or before the fix) and confirm they fail for the expected reason.
- Run the new tests once the implementation is in place and report the result.

When finished, summarize in a few lines which tests you added and how they ran.

The user's message (empty when none was given):

<prompt>
$ARGUMENTS
</prompt>
