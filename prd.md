# AI-Context Sentinel: Implementation Plan

## 1. Overview
The **AI-Context Sentinel** is a synchronization layer designed to facilitate seamless handoffs between **Cursor (IDE)** and **Claude Code (CLI)**. It solves the problem of "Context Confusion" and "Subscription Burnout" by maintaining a project-level context directory that automatically updates based on usage limits.

## 2. Folder Architecture
All context files live in the project root within a hidden directory.

| File | Purpose | Source |
| :--- | :--- | :--- |
| `.ai-context/context.md` | **The Master Index.** A summary of project status, git diffs, and file maps. | Sentinel Script |
| `.ai-context/from_cursor.md` | Latest UI/Logic changes and Composer discussions. | Cursor SQLite DB |
| `.ai-context/from_claude.md` | Latest Terminal outputs, test results, and CLI reasoning. | Claude CLI Export |

## 3. The Sentinel Script (`limit-guard.js`)
This Node.js script acts as the background worker.

### Core Logic
1. **Zero-Config Discovery**: Accesses `~/Library/Application Support/Cursor/User/globalStorage/state.vscdb` to find the latest session.
2. **Limit Monitoring**: 
    - Executes `claude /usage` to parse the "Current session" percentage.
    - Pings Cursor's internal usage API or monitors local SQLite for activity.
3. **Threshold Action**: When either tool hits **80% usage**, the script triggers an automatic export to the `.ai-context/` folder.
4. **Indexing**: Generates a `context.md` that lists recently modified files using `git status`.

## 4. Operational Prompts (System Rules)
To ensure the AI agents use these files, add the following to your config files:

### In `.cursorrules`
> **SYNC PROTOCOL:** Always check `.ai-context/from_claude.md` before addressing terminal errors or test failures. Treat this file as the source of truth for background processes.

### In `CLAUDE.md`
> **SYNC PROTOCOL:** On startup, read `.ai-context/from_cursor.md` to synchronize with the latest IDE code changes. If your `/usage` exceeds 80%, execute `!node limit-guard.js sync` to prepare for handoff.

## 5. Implementation Workflow
1. **Start Session:** Run `node limit-guard.js watch` in a spare terminal.
2. **Work in Cursor:** When 80% usage is reached, `from_cursor.md` is updated automatically.
3. **Handoff:** Switch to Claude. Claude reads the Master Index and the Cursor context, then continues the task.
4. **Return:** Claude exports its state when its session limit is reached; Cursor picks up the changes via the `@from_claude.md` reference.
