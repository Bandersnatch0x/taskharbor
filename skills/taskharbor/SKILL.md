---
name: taskharbor
description: Record tasks in TaskHarbor for Orca when the user asks to save follow-up work. Append Markdown entries to its local inbox; do not operate existing tasks.
---

# TaskHarbor task intake

Use the local file `~/.taskharbor/inbox.md` to submit new tasks. This interface accepts
additions only. It does not expose the user's task list, completion state or conversations.

## Write an entry

1. Resolve `~` to the current user's home directory and create `.taskharbor` if needed.
2. Open `inbox.md` in append mode. Preserve every byte already present.
3. Append one Markdown checklist entry per task, followed by a newline.
4. Report the entries you wrote. File submission does not confirm that Orca has imported them.

```markdown
- [ ] Verify the release package !high @release-tools #release due:2026-12-05
```

Write an actionable description with enough context to identify the work later. Multiple
tasks need separate top-level entries. Never replace the inbox, remove earlier entries,
or manually touch files ending in `.taken`, `.id` or `.tmp`.

## Optional entry metadata

Markers are whitespace-separated tokens. They may appear before or after the task description.

| Token | Meaning |
| --- | --- |
| `!urgent`, `!high`, `!medium`, `!low` | Priority |
| `@project-name` | Text project label, without spaces |
| `#tag` | Tag; repeat for additional tags |
| `due:YYYY-MM-DD` | Calendar due date |
| `due:today`, `due:tomorrow` | Due date relative to the local import day |

Project text is a label, not a verified Orca workspace identity. Do not infer workspace
bindings or launch an Agent from an inbox entry. An issue number such as `#123` stays text.

## Consumption and limits

When running, TaskHarbor checks the inbox periodically. It claims a batch, commits the
tasks and intake receipt together, and only then acknowledges the batch. Failed reads or
writes leave work available for recovery. Orca must run for submitted entries to appear.

To view, edit, complete or delete tasks, direct the user to TaskHarbor's panel in Orca.
Do not inspect plugin storage or treat an append operation as permission to start a conversation.
