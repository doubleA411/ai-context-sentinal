import chalk from 'chalk';
import { existsSync, readFileSync } from 'fs';
import { join } from 'path';
import { loadConfig } from '../config.js';
import { getClaudeUsage } from '../monitors/claude-monitor.js';
import { claudeExportStatus, getClaudeExportInstruction } from '../exporters/claude-exporter.js';
import { getAiContextDir } from '../utils/paths.js';

export async function statusCommand() {
  const config = loadConfig();

  console.log(chalk.bold('\nSentinel Status\n'));

  console.log(chalk.underline('Config'));
  console.log(`  Threshold     : ${config.threshold}%`);
  console.log(`  Poll interval : ${config.pollIntervalMinutes} min`);
  console.log(`  Track session : ${config.trackSession}`);
  console.log(`  Track weekly  : ${config.trackWeekly}`);

  console.log(chalk.underline('\nClaude Usage'));
  try {
    const { session, weekly } = await getClaudeUsage();
    console.log(`  Session : ${renderBar(session, config.threshold)} ${session}%`);
    console.log(`  Weekly  : ${renderBar(weekly, config.threshold)} ${weekly}%`);
  } catch (err) {
    console.log(chalk.red(`  Error: ${err.message}`));
  }

  console.log(chalk.underline('\nContext Files'));
  const aiContextDir = getAiContextDir();
  for (const file of ['context.md', 'from_cursor.md', 'from_claude.md']) {
    const filePath = join(aiContextDir, file);
    if (existsSync(filePath)) {
      const first = readFileSync(filePath, 'utf8').split('\n')[0];
      const ts = first.match(/— (.+)$/)?.[1] ?? 'present';
      console.log(`  ${file.padEnd(18)} ${chalk.green('✔')} ${chalk.gray(ts)}`);
    } else {
      console.log(`  ${file.padEnd(18)} ${chalk.gray('not yet created')}`);
    }
  }

  const { exists, path } = claudeExportStatus();
  if (!exists) {
    console.log(chalk.yellow(`\n  Run \`${getClaudeExportInstruction()}\` in Claude Code to capture your session.\n`));
  } else {
    console.log('');
  }
}

function renderBar(pct, threshold) {
  const filled = Math.round(pct / 5);
  const bar = '█'.repeat(filled) + '░'.repeat(20 - filled);
  const color = pct >= threshold ? chalk.red : pct >= threshold * 0.8 ? chalk.yellow : chalk.green;
  return color(`[${bar}]`);
}
