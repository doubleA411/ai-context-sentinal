import chalk from 'chalk';
import { loadConfig } from '../config.js';
import { getClaudeUsage } from '../monitors/claude-monitor.js';
import { exportContext } from '../exporters/context-exporter.js';
import { exportCursorContext } from '../exporters/cursor-exporter.js';
import { getClaudeExportInstruction } from '../exporters/claude-exporter.js';
import { notifyTerminal } from '../utils/notify.js';

export async function watchCommand() {
  const config = loadConfig();
  const intervalMs = config.pollIntervalMinutes * 60 * 1000;

  console.log(chalk.bold(`\nSentinel watching`));
  console.log(chalk.gray(`  Poll interval : ${config.pollIntervalMinutes} min`));
  console.log(chalk.gray(`  Threshold     : ${config.threshold}%`));
  console.log(chalk.gray(`  Press Ctrl+C to stop\n`));

  await runCycle(config);

  const timer = setInterval(async () => {
    try {
      await runCycle(config);
    } catch (err) {
      notifyTerminal(`Cycle error: ${err.message}`, 'error');
    }
  }, intervalMs);

  process.on('SIGINT', () => { clearInterval(timer); console.log(chalk.gray('\nSentinel stopped.')); process.exit(0); });
  process.on('SIGTERM', () => { clearInterval(timer); process.exit(0); });
}

async function runCycle(config) {
  const now = new Date().toLocaleTimeString();

  // Cursor: always export on every cycle (time-based, regardless of threshold)
  try {
    await exportCursorContext();
    console.log(chalk.gray(`[${now}] Cursor context updated`));
  } catch (err) {
    notifyTerminal(`[${now}] Cursor export failed: ${err.message}`, 'error');
  }

  // Claude: check usage, trigger full sync if threshold reached
  try {
    const { session, weekly } = await getClaudeUsage();
    const over =
      (config.trackSession && session >= config.threshold) ||
      (config.trackWeekly && weekly >= config.threshold);

    if (over) {
      const which = session >= config.threshold ? `session ${session}%` : `weekly ${weekly}%`;
      console.log(chalk.yellow(`[${now}] Usage at ${which} — threshold reached!`));
      exportContext();
      console.log(chalk.green(`[${now}] context.md exported`));
      console.log(chalk.bold.yellow(`\n  ACTION: Run \`${getClaudeExportInstruction()}\` in Claude Code now\n`));
    } else {
      console.log(chalk.gray(`[${now}] Claude — session ${session}% / weekly ${weekly}%`));
    }
  } catch (err) {
    notifyTerminal(`[${now}] Claude usage check failed: ${err.message}`, 'warn');
  }
}
