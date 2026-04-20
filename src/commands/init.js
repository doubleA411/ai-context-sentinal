import { mkdirSync, existsSync, readFileSync, writeFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import chalk from 'chalk';
import { saveConfig, CONFIG_DEFAULTS } from '../config.js';
import { getAiContextDir } from '../utils/paths.js';
import { injectCursorSnapshot } from '../exporters/cursor-exporter.js';

const TEMPLATES_DIR = join(dirname(fileURLToPath(import.meta.url)), '../../templates');
const MARKER = '<!-- ai-context-sentinel -->';

export function initCommand() {
  const cwd = process.cwd();
  console.log(chalk.bold('\nInitializing ai-context-sentinel...\n'));

  // 1. Create .ai-context/
  mkdirSync(getAiContextDir(cwd), { recursive: true });
  console.log(chalk.green('  ✔ Created  ') + '.ai-context/');

  // 2. Write .sentinel.json (skip if exists)
  const configPath = join(cwd, '.sentinel.json');
  if (!existsSync(configPath)) {
    saveConfig(CONFIG_DEFAULTS, cwd);
    console.log(chalk.green('  ✔ Created  ') + '.sentinel.json');
  } else {
    console.log(chalk.gray('  – Exists   ') + '.sentinel.json (unchanged)');
  }

  // 3. Add .ai-context/ to .gitignore
  const gitignorePath = join(cwd, '.gitignore');
  const entry = '.ai-context/';
  if (existsSync(gitignorePath)) {
    const content = readFileSync(gitignorePath, 'utf8');
    if (!content.includes(entry)) {
      writeFileSync(gitignorePath, content.trimEnd() + '\n' + entry + '\n', 'utf8');
      console.log(chalk.green('  ✔ Updated  ') + '.gitignore');
    } else {
      console.log(chalk.gray('  – Exists   ') + '.gitignore (already has .ai-context/)');
    }
  } else {
    writeFileSync(gitignorePath, entry + '\n', 'utf8');
    console.log(chalk.green('  ✔ Created  ') + '.gitignore');
  }

  // 4. Inject sync protocol into CLAUDE.md
  injectRules(cwd, 'CLAUDE.md', join(TEMPLATES_DIR, 'claude-rules.md'));

  // 5. Inject sync protocol into .cursorrules
  injectRules(cwd, '.cursorrules', join(TEMPLATES_DIR, 'cursor-rules.md'));

  // 5b. Add initial empty snapshot block so Cursor indexes the section from day one
  injectCursorSnapshot(cwd);
  console.log(chalk.green('  ✔ Updated  ') + '.cursorrules (context snapshot placeholder)');

  // 6. Add Stop hook to .claude/settings.json
  injectStopHook(cwd);

  const exportPath = join(getAiContextDir(cwd), 'from_claude.md');
  console.log(chalk.bold('\nDone! Next steps:'));
  console.log(`  1. Run ${chalk.cyan('sentinel watch')} in a spare terminal`);
  console.log(`  2. In Claude Code, run ${chalk.cyan('/export ' + exportPath)} when prompted`);
  console.log(`  3. Switch tools freely — sentinel keeps context in sync\n`);
}

function injectRules(cwd, filename, templatePath) {
  const targetPath = join(cwd, filename);
  const template = existsSync(templatePath)
    ? readFileSync(templatePath, 'utf8').trim()
    : getFallback(filename);

  const block = `\n${MARKER}\n${template}\n${MARKER}\n`;

  if (existsSync(targetPath)) {
    const existing = readFileSync(targetPath, 'utf8');
    if (existing.includes(MARKER)) {
      // Replace existing block (keeps it up to date when template changes)
      const replaced = existing.replace(new RegExp(`${MARKER}[\\s\\S]*?${MARKER}`, 'g'), block.trim());
      if (replaced === existing) {
        console.log(chalk.gray('  – Exists   ') + `${filename} (sync protocol up to date)`);
      } else {
        writeFileSync(targetPath, replaced, 'utf8');
        console.log(chalk.green('  ✔ Updated  ') + filename);
      }
      return;
    }
    writeFileSync(targetPath, existing.trimEnd() + block, 'utf8');
    console.log(chalk.green('  ✔ Updated  ') + filename);
  } else {
    writeFileSync(targetPath, block.trimStart(), 'utf8');
    console.log(chalk.green('  ✔ Created  ') + filename);
  }
}

const STOP_HOOK_COMMAND = 'sentinel sync > /dev/null 2>&1 || true';
const STOP_HOOK_MARKER = 'ai-context-sentinel';

function injectStopHook(cwd) {
  const claudeDir = join(cwd, '.claude');
  const settingsPath = join(claudeDir, 'settings.json');

  mkdirSync(claudeDir, { recursive: true });

  let settings = {};
  if (existsSync(settingsPath)) {
    try { settings = JSON.parse(readFileSync(settingsPath, 'utf8')); } catch { settings = {}; }
  }

  // Check if our hook is already present
  const existing = settings?.hooks?.Stop ?? [];
  const alreadyPresent = existing.some((entry) =>
    entry.hooks?.some((h) => h.command?.includes(STOP_HOOK_MARKER))
  );

  if (alreadyPresent) {
    console.log(chalk.gray('  – Exists   ') + '.claude/settings.json (Stop hook already present)');
    return;
  }

  settings.hooks = settings.hooks ?? {};
  settings.hooks.Stop = [
    ...(settings.hooks.Stop ?? []),
    {
      hooks: [
        {
          type: 'command',
          command: STOP_HOOK_COMMAND,
          timeout: 30,
        },
      ],
    },
  ];

  writeFileSync(settingsPath, JSON.stringify(settings, null, 2) + '\n', 'utf8');
  const action = existsSync(settingsPath) ? 'Updated' : 'Created';
  console.log(chalk.green(`  ✔ ${action.padEnd(8)} `) + '.claude/settings.json (Stop hook → sentinel sync)');
}

function getFallback(filename) {
  if (filename === 'CLAUDE.md') {
    return '## SYNC PROTOCOL (ai-context-sentinel)\nOn startup, read `.ai-context/from_cursor.md` for latest IDE changes.\nWhen `/usage` exceeds your threshold, run `/export .ai-context/from_claude.md` to prepare for handoff.\nThe master index is at `.ai-context/context.md`.';
  }
  return '## SYNC PROTOCOL (ai-context-sentinel)\nAlways check `.ai-context/from_claude.md` before addressing terminal errors.\nThe master index is at `.ai-context/context.md`.';
}
