import chalk from 'chalk';
import { exportContext } from '../exporters/context-exporter.js';
import { exportCursorContext, injectCursorSnapshot } from '../exporters/cursor-exporter.js';
import { getClaudeExportInstruction } from '../exporters/claude-exporter.js';
import { notifyTerminal } from '../utils/notify.js';

export async function syncCommand(options = {}) {
  const syncCursor = !options.claudeOnly;
  const syncContext = !options.cursorOnly;

  console.log(chalk.bold('\nRunning sync...\n'));

  if (syncCursor) {
    try {
      const path = await exportCursorContext();
      console.log(chalk.green('  ✔ Exported') + ' from_cursor.md → ' + chalk.gray(path));
    } catch (err) {
      notifyTerminal(`Cursor export failed: ${err.message}`, 'error');
    }
  }

  if (syncContext) {
    try {
      const path = exportContext();
      console.log(chalk.green('  ✔ Exported') + ' context.md     → ' + chalk.gray(path));
    } catch (err) {
      notifyTerminal(`Context export failed: ${err.message}`, 'error');
    }
  }

  // Inject live snapshot into .cursorrules so Cursor's indexer picks it up
  try {
    injectCursorSnapshot();
    console.log(chalk.green('  ✔ Updated ') + '.cursorrules (context snapshot)');
  } catch (err) {
    notifyTerminal(`Snapshot inject failed: ${err.message}`, 'warn');
  }

  console.log(chalk.bold.yellow(`\n  To capture Claude session: \`${getClaudeExportInstruction()}\`\n`));
}
