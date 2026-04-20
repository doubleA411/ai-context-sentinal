# ai-context-sentinel

Seamless context handoffs between **Cursor IDE** and **Claude Code CLI**. Keeps a `.ai-context/` directory in sync so neither tool ever loses context when you switch.

## Install

```bash
npm install -g ai-context-sentinel
```

**Requirements:** Node.js ≥ 18, Git, Claude Code CLI

## Quick Start

```bash
# In your project root:
sentinel init    # one-time setup
sentinel watch   # start background monitor (keep running in a spare terminal)
```

When Claude Code usage hits your threshold, sentinel tells you to run:
```
/export .ai-context/from_claude.md
```

When you switch to Cursor, it reads `.ai-context/from_claude.md` automatically (injected into `.cursorrules` by `sentinel init`).

## Commands

| Command | Description |
|---|---|
| `sentinel init` | Set up `.ai-context/`, `.sentinel.json`, inject rules into `CLAUDE.md` and `.cursorrules` |
| `sentinel watch` | Background monitor — checks Claude usage every N minutes, always updates Cursor context |
| `sentinel sync` | Manual one-shot sync of all context files |
| `sentinel sync --cursor-only` | Only update `from_cursor.md` |
| `sentinel sync --claude-only` | Only update `context.md` (Claude export still manual) |
| `sentinel status` | Show Claude usage levels and last sync timestamps |

## Context Files

All files live in `.ai-context/` (gitignored by default):

| File | Contents | Updated by |
|---|---|---|
| `context.md` | Master index: active task, git diff, file map, last errors | Sentinel (auto on threshold) |
| `from_cursor.md` | Recently modified files, Cursor Composer chat, active file | Sentinel (every poll cycle) |
| `from_claude.md` | Claude session export | You, via `/export .ai-context/from_claude.md` in Claude Code |

## Configuration

`sentinel init` creates `.sentinel.json` in your project root:

```json
{
  "threshold": 80,
  "pollIntervalMinutes": 5,
  "trackWeekly": true,
  "trackSession": true
}
```

| Key | Default | Description |
|---|---|---|
| `threshold` | `80` | Usage % that triggers a context export |
| `pollIntervalMinutes` | `5` | How often sentinel polls Claude usage |
| `trackWeekly` | `true` | Trigger on weekly usage crossing threshold |
| `trackSession` | `true` | Trigger on session usage crossing threshold |

## How It Works

```
sentinel watch (running in background)
       │
       ├── Every 5 min: reads Cursor SQLite DB → updates from_cursor.md
       │
       └── Every 5 min: runs `claude /usage`
                │
                └── Session OR weekly ≥ threshold?
                        ├── Yes → exports context.md, prompts you to run /export
                        └── No  → logs current %
```

## Cursor SQLite Integration

Sentinel attempts to read Cursor's internal SQLite database (`state.vscdb`) for Composer chat history and active file. This works on macOS, Linux, and Windows. If the DB schema differs from what sentinel expects, it falls back gracefully to git-based file tracking.

## Platform Support

| Platform | Cursor DB Path |
|---|---|
| macOS | `~/Library/Application Support/Cursor/User/globalStorage/state.vscdb` |
| Linux | `~/.config/Cursor/User/globalStorage/state.vscdb` |
| Windows | `%APPDATA%/Cursor/User/globalStorage/state.vscdb` |

## License

MIT
