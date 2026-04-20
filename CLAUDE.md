<!-- ai-context-sentinel -->
## SYNC PROTOCOL (ai-context-sentinel)

On startup, read `.ai-context/from_cursor.md` to synchronize with the latest IDE code changes.

When your `/usage` exceeds the configured threshold, run `/export .ai-context/from_claude.md` to prepare for handoff.

The master project index is at `.ai-context/context.md` — it contains the active task, recent file changes, and last known errors.
<!-- ai-context-sentinel -->
