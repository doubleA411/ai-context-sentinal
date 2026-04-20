import { writeFileSync, readFileSync, mkdirSync, existsSync } from 'fs';
import { join } from 'path';
import { getGitStatus, getGitDiffStat, getFileTree } from '../utils/git.js';
import { getAiContextDir } from '../utils/paths.js';

export function exportContext(projectRoot = process.cwd()) {
  const aiContextDir = getAiContextDir(projectRoot);
  mkdirSync(aiContextDir, { recursive: true });

  const timestamp = new Date().toISOString();

  const sections = [
    `# Context — ${timestamp}`,
    '',
    '## Active Task',
    extractActiveTask(aiContextDir) || '_No task captured yet. Run `/export .ai-context/from_claude.md` in Claude Code._',
    '',
    '## Recent File Changes',
    '```',
    getGitStatus(projectRoot) || '_No changes_',
    '```',
    '',
    '## Diff Summary',
    '```',
    getGitDiffStat(projectRoot) || '_No diff_',
    '```',
    '',
    '## Project File Map',
    '```',
    getFileTree(projectRoot) || '_Empty project_',
    '```',
    '',
    '## Last Known Errors / Terminal Output',
    extractLastErrors(aiContextDir) || '_No terminal output captured yet._',
  ];

  writeFileSync(join(aiContextDir, 'context.md'), sections.join('\n'), 'utf8');
  return join(aiContextDir, 'context.md');
}

function extractActiveTask(aiContextDir) {
  const exportPath = join(aiContextDir, 'from_claude.md');
  if (!existsSync(exportPath)) return null;
  try {
    const content = readFileSync(exportPath, 'utf8');
    // Claude Code /export format uses "**Human**" or "Human:" markers
    const match =
      content.match(/^❯\s+(.+?)(?=\n[⏺❯]|\n\n|$)/ms) ||
      content.match(/\*\*Human\*\*[:\s]+(.+?)(?=\n\*\*|$)/s) ||
      content.match(/^Human[:\s]+(.+?)(?=\nAssistant|$)/ms);
    return match ? match[1].trim().replace(/\s+/g, ' ').slice(0, 500) : null;
  } catch {
    return null;
  }
}

function extractLastErrors(aiContextDir) {
  const exportPath = join(aiContextDir, 'from_claude.md');
  if (!existsSync(exportPath)) return null;
  try {
    const lines = readFileSync(exportPath, 'utf8').split('\n');
    return lines.slice(-50).join('\n');
  } catch {
    return null;
  }
}
