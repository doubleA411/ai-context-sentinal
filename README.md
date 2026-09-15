# AI Context Sentinel

Local context infrastructure for switching between **Cursor** and **Claude Code** without rebuilding the state of a repository by hand.

Sentinel combines Git state, a lightweight repository map, Cursor's local workspace database, and Claude Code usage signals into a shared `.ai-context/` handoff directory. It runs locally and does not send repository context to a hosted Sentinel service.

## Why it exists

AI coding tools retain different slices of a development session. Moving from an IDE agent to a terminal agent usually means repeating the active task, changed files, errors, and recent decisions. Sentinel turns that information into an explicit, inspectable handoff protocol.

## How it works

```mermaid
flowchart LR
    G[Git status + diff + file map] --> C[context.md]
    D[Cursor state.vscdb] --> U[from_cursor.md]
    L[Claude Code /usage] --> W[sentinel watch]
    W --> C
    W --> U
    X[Manual Claude /export] --> H[from_claude.md]
    C --> R[Shared .ai-context directory]
    U --> R
    H --> R
    R --> CC[CLAUDE.md protocol]
    R --> CR[.cursorrules snapshot]
```

The result is deliberately file-based: developers can inspect, edit, exclude, or delete every piece of captured context.

## Install

The package is not currently published to the npm registry. Install the CLI directly from GitHub:

```bash
npm install --global github:doubleA411/ai-context-sentinel
```

Or run it from a source checkout:

```bash
git clone https://github.com/doubleA411/ai-context-sentinel.git
cd ai-context-sentinel
npm install
npm link
```

**Requirements:** Node.js 18+, Git, Cursor, and Claude Code.

## Quick start

Run these commands from the repository whose context you want to preserve:

```bash
sentinel init
sentinel watch
```

`sentinel init` creates the local context directory and configuration, adds `.ai-context/` to `.gitignore`, injects a small read protocol into `CLAUDE.md` and `.cursorrules`, and configures a Claude Code Stop hook.

When Sentinel reports that Claude usage has crossed the configured threshold, capture the Claude session explicitly:

```text
/export .ai-context/from_claude.md
```

## Commands

| Command | What it does |
|---|---|
| `sentinel init` | Creates the handoff directory, config, agent rules, and Claude Stop hook |
| `sentinel watch` | Polls Cursor context and Claude usage in the foreground |
| `sentinel sync` | Performs a one-shot Cursor and repository context sync |
| `sentinel sync --cursor-only` | Refreshes only the Cursor handoff |
| `sentinel sync --claude-only` | Refreshes the repository context; Claude session export remains manual |
| `sentinel status` | Reports usage levels and last-sync timestamps |

## Context artifacts

All generated handoff files live in `.ai-context/`, which is ignored by Git by default.

| File | Contents | Updated by |
|---|---|---|
| `context.md` | Active task, Git changes, recent commits, repository map, and recent errors | Sentinel |
| `from_cursor.md` | Cursor conversation signal, active file, and recently modified files | Sentinel |
| `from_claude.md` | Exported Claude Code session context | Developer via `/export` |

## Configuration

`sentinel init` creates `.sentinel.json`:

```json
{
  "threshold": 80,
  "pollIntervalMinutes": 5,
  "trackWeekly": true,
  "trackSession": true
}
```

| Key | Default | Meaning |
|---|---:|---|
| `threshold` | `80` | Usage percentage that triggers the export reminder |
| `pollIntervalMinutes` | `5` | Delay between foreground watch cycles |
| `trackWeekly` | `true` | Include weekly Claude usage in threshold checks |
| `trackSession` | `true` | Include current-session usage in threshold checks |

## Platform support

Sentinel looks for Cursor's local `state.vscdb` at the standard platform path:

| Platform | Path |
|---|---|
| macOS | `~/Library/Application Support/Cursor/User/globalStorage/state.vscdb` |
| Linux | `~/.config/Cursor/User/globalStorage/state.vscdb` |
| Windows | `%APPDATA%/Cursor/User/globalStorage/state.vscdb` |

If the database is missing or its internal schema has changed, Sentinel falls back to Git-based repository context.

## Current boundaries

- Claude Code session export is intentionally manual; Sentinel only generates the reminder and repository-side context.
- Cursor's SQLite schema and Claude Code's `/usage` output are not stable public APIs, so integrations can require maintenance when those products change.
- `sentinel watch` is a foreground process. Process-manager or OS service integration is not included yet.
- Generated context can contain source paths, diffs, and conversation excerpts. Review `.ai-context/` before sharing it.

## Development

```bash
npm install
npm test
node ./bin/sentinel.js --help
npm pack --dry-run
```

## License

[MIT](./LICENSE) © Aakash Suresh
