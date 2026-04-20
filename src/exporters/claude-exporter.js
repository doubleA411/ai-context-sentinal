// Claude Code's /export slash command must be run inside an active Claude session.
// This module provides helpers around the exported file — reading it and telling
// the user how to generate it.

import { existsSync, statSync } from 'fs';
import { join } from 'path';
import { getAiContextDir } from '../utils/paths.js';

export function getClaudeExportPath(projectRoot = process.cwd()) {
  return join(getAiContextDir(projectRoot), 'from_claude.md');
}

export function claudeExportStatus(projectRoot = process.cwd()) {
  const path = getClaudeExportPath(projectRoot);
  if (!existsSync(path)) return { exists: false, lastModified: null, path };
  const stat = statSync(path);
  return { exists: true, lastModified: stat.mtime, path };
}

export function getClaudeExportInstruction(projectRoot = process.cwd()) {
  const path = getClaudeExportPath(projectRoot);
  return `/export ${path}`;
}
