---
name: explain
description: Explain how a file, symbol or code path works (purpose, control flow, dependencies, edge cases)
argument-hint: "[file, symbol or feature]"
model: haiku
allowed-tools: Read Grep Glob
disable-model-invocation: true
---

Explain the requested code clearly and concisely.

Target scope:

- Use the user message to identify the primary target (file path, symbol, or feature).
- Read the files named in the message, whether attached or written as paths or `@file` references.
- If no target is specified, assume an explanation is wanted for uncommitted changes.

Output requirements:

- Start with a 1-2 sentence summary.
- Then explain purpose, control flow, key dependencies, and edge cases.
- End with a short "What to check next" list.

The user's message (empty when none was given):

<prompt>
$ARGUMENTS
</prompt>
