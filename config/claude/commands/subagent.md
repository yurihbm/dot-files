---
description: Delegate a task to a subagent running on a chosen model (haiku, sonnet, opus) and get back only a short report. Use when the user invokes /subagent with a task message, optionally with --model <alias>.
argument-hint: "[--model haiku|sonnet|opus] <task message>"
disable-model-invocation: true
---

Delegate the task below to a single subagent via the Agent tool.

Arguments: $ARGUMENTS

## Steps

1. Parse the arguments. When they contain `--model <value>`, take that flag and its value out; `<value>` is the model. The remaining text is the task message.
   - Accepted values: `haiku`, `sonnet`, `opus`. For any other value, ask the user which model to use and wait.
   - Without `--model`, leave the `model` parameter unset so the subagent's default model applies.
   - With an empty task message, ask the user for it and wait.

2. Build the delegation prompt. The subagent has no access to this conversation, so the prompt is self-contained:
   - The task, stated exactly as the user gave it.
   - A short summary of the current chat (decisions, constraints, relevant files, findings) when it bears on the task. Leave it out when the task stands alone, which keeps the subagent focused.
   - The user rules that must apply (subagents load CLAUDE.md, and restating critical rules makes them stick).
   - A report instruction: "When finished, reply with a short report (max ~200 words, plain summary instead of raw logs or file dumps) in this format. Task: what was asked. How: what you did, key files. Result: done, partial or blocked, plus anything the user must act on."

3. Launch. Call the Agent tool once with the prompt, a short `description`, and `model` when one was given. Set `subagent_type` explicitly: `general-purpose` by default, or `Explore` for read-only search. An explicit type makes the call a regular subagent that honors the `model` parameter (forks run on the main model).

4. Report back. When the subagent finishes (wait for its completion notification if it runs in the background), give the user its summary concisely. When it reports failure or a block, say so plainly. For a follow-up with the same subagent, use SendMessage with its agent ID.
