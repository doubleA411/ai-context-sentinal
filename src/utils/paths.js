import { join } from 'path';
import { homedir } from 'os';
import { platform, env } from 'process';

export function getCursorDbPath() {
  const home = homedir();
  if (platform === 'darwin') {
    return join(home, 'Library', 'Application Support', 'Cursor', 'User', 'globalStorage', 'state.vscdb');
  }
  if (platform === 'linux') {
    return join(home, '.config', 'Cursor', 'User', 'globalStorage', 'state.vscdb');
  }
  if (platform === 'win32') {
    const appData = env.APPDATA || join(home, 'AppData', 'Roaming');
    return join(appData, 'Cursor', 'User', 'globalStorage', 'state.vscdb');
  }
  throw new Error(`Unsupported platform: ${platform}`);
}

export function getAiContextDir(projectRoot = process.cwd()) {
  return join(projectRoot, '.ai-context');
}
