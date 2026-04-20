import { execSync } from 'child_process';
import { readdirSync, statSync } from 'fs';
import { join, relative } from 'path';

const EXCLUDE_DIRS = new Set([
  'node_modules', '.git', '.ai-context', 'dist', 'build',
  '.next', '__pycache__', '.venv', 'venv', 'coverage', '.turbo',
]);

function exec(cmd, cwd = process.cwd()) {
  try {
    return execSync(cmd, { encoding: 'utf8', cwd, stdio: ['pipe', 'pipe', 'pipe'] }).trim();
  } catch {
    return '';
  }
}

export function getGitStatus(cwd = process.cwd()) {
  return exec('git status --short', cwd);
}

export function getGitDiffStat(cwd = process.cwd()) {
  return exec('git diff --stat HEAD', cwd);
}

export function getRecentlyModifiedFiles(n = 5, cwd = process.cwd()) {
  const result = exec(`git diff --name-only HEAD~${n}..HEAD`, cwd);
  return result || exec('git diff --name-only HEAD', cwd);
}

export function getFileTree(cwd = process.cwd()) {
  const files = [];
  function walk(dir) {
    let entries;
    try { entries = readdirSync(dir); } catch { return; }
    for (const entry of entries) {
      if (EXCLUDE_DIRS.has(entry) || entry.startsWith('.')) continue;
      const fullPath = join(dir, entry);
      try {
        if (statSync(fullPath).isDirectory()) {
          walk(fullPath);
        } else {
          files.push('./' + relative(cwd, fullPath));
        }
      } catch { /* skip unreadable entries */ }
    }
  }
  walk(cwd);
  return files.join('\n');
}
