import chalk from 'chalk';
import { execSync } from 'child_process';
import { platform } from 'process';

export function notifyTerminal(message, level = 'info') {
  const icon = level === 'error' ? chalk.red('✖') : level === 'warn' ? chalk.yellow('⚠') : chalk.cyan('ℹ');
  console.log(`${icon} ${message}`);
}

export function notifyOS(title, message) {
  try {
    if (platform === 'darwin') {
      const escaped = message.replace(/'/g, "\\'");
      execSync(`osascript -e 'display notification "${escaped}" with title "${title}"'`, { stdio: 'ignore' });
    } else if (platform === 'linux') {
      execSync(`notify-send "${title}" "${message}"`, { stdio: 'ignore' });
    }
    // Windows toast is complex — fall through silently
  } catch {
    // OS notification is best-effort
  }
}
