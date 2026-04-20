import { writeFileSync, readFileSync, existsSync, mkdirSync } from 'fs';
import { join } from 'path';
import { getRecentlyModifiedFiles, getGitStatus } from '../utils/git.js';
import { getAiContextDir } from '../utils/paths.js';
import { getCursorContext } from '../monitors/cursor-monitor.js';

const SNAPSHOT_OPEN = '<!-- sentinel-snapshot -->';
const SNAPSHOT_CLOSE = '<!-- /sentinel-snapshot -->';

export async function exportCursorContext(projectRoot = process.cwd()) {
  const aiContextDir = getAiContextDir(projectRoot);
  mkdirSync(aiContextDir, { recursive: true });

  const timestamp = new Date().toISOString();
  const recentFiles = getRecentlyModifiedFiles(5, projectRoot);
  const { composerChat, activeFile, error: dbError } = await getCursorContext();

  const sections = [
    `# From Cursor — ${timestamp}`,
    '',
    '## Recently Modified Files',
    '```',
    recentFiles || '_No recent file changes_',
    '```',
    '',
  ];

  if (activeFile) {
    sections.push('## Active File', activeFile, '');
  }

  if (composerChat) {
    sections.push('## Cursor Composer Chat (last session)', '```', composerChat, '```', '');
  } else {
    const note = dbError
      ? `_Composer chat unavailable: ${dbError}_`
      : '_Composer chat not found in Cursor DB. This may vary by Cursor version._';
    sections.push('## Cursor Composer Chat', note, '');
  }

  writeFileSync(join(aiContextDir, 'from_cursor.md'), sections.join('\n'), 'utf8');
  return join(aiContextDir, 'from_cursor.md');
}

export function injectCursorSnapshot(projectRoot = process.cwd()) {
  const cursorrules = join(projectRoot, '.cursorrules');
  if (!existsSync(cursorrules)) return;

  const timestamp = new Date().toISOString();
  const activeTask = extractActiveTaskFromExport(getAiContextDir(projectRoot));
  const gitStatus = getGitStatus(projectRoot);

  const snapshotLines = [
    SNAPSHOT_OPEN,
    `## Current Project State (auto-updated by sentinel — ${timestamp})`,
    '',
    `**Active Task:** ${activeTask || '_No Claude session captured yet. Run `/export .ai-context/from_claude.md` in Claude Code._'}`,
    '',
    '**Recent File Changes:**',
    '```',
    gitStatus || '_No changes_',
    '```',
    SNAPSHOT_CLOSE,
  ];
  const snapshot = snapshotLines.join('\n');

  const existing = readFileSync(cursorrules, 'utf8');
  let updated;
  if (existing.includes(SNAPSHOT_OPEN)) {
    updated = existing.replace(
      new RegExp(`${escRe(SNAPSHOT_OPEN)}[\\s\\S]*?${escRe(SNAPSHOT_CLOSE)}`),
      snapshot
    );
  } else {
    updated = existing.trimEnd() + '\n\n' + snapshot + '\n';
  }

  writeFileSync(cursorrules, updated, 'utf8');
}

function escRe(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function extractActiveTaskFromExport(aiContextDir) {
  const exportPath = join(aiContextDir, 'from_claude.md');
  if (!existsSync(exportPath)) return null;
  try {
    const content = readFileSync(exportPath, 'utf8');
    // Claude Code /export uses ❯ for Human turns (terminal prompt character)
    const match =
      content.match(/^❯\s+(.+?)(?=\n[⏺❯]|\n\n|$)/ms) ||
      content.match(/\*\*Human\*\*[:\s]+(.+?)(?=\n\*\*|$)/s) ||
      content.match(/^Human[:\s]+(.+?)(?=\nAssistant|$)/ms);
    return match ? match[1].trim().replace(/\s+/g, ' ').slice(0, 300) : null;
  } catch {
    return null;
  }
}
