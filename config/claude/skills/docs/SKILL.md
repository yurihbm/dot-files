---
name: docs
description: Write or improve developer docs (doc comments, README, module docs) for a file, symbol or feature
argument-hint: "[file, symbol or feature]"
model: haiku
disable-model-invocation: true
---

Create or improve developer-facing documentation for the requested scope.

Target scope:

- Use the user message to identify the primary target (file path, symbol, or feature).
- Read the files named in the message, whether attached or written as paths or `@file` references.
- If no target is specified, assume documentation is wanted for uncommitted changes.

Documentation requirements:

- Explain what it does, how it is used, key inputs/outputs, and constraints.
- Include examples when helpful.
- Match existing project terminology and style.
- Use documentation comments for variable, function, and class-level explanations.
- Use README or markdown files for broader feature, module, or folder explanations.
- Keep each piece of documentation as short as its content allows.

When finished, summarize in a few lines which files you changed or created.

The user's message (empty when none was given):

<prompt>
$ARGUMENTS
</prompt>
