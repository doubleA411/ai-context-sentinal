import { readFileSync, writeFileSync, existsSync } from 'fs';
import { join } from 'path';

export const CONFIG_DEFAULTS = {
  threshold: 80,
  pollIntervalMinutes: 5,
  trackWeekly: true,
  trackSession: true,
};

export function loadConfig(projectRoot = process.cwd()) {
  const configPath = join(projectRoot, '.sentinel.json');
  if (!existsSync(configPath)) return { ...CONFIG_DEFAULTS };
  try {
    return { ...CONFIG_DEFAULTS, ...JSON.parse(readFileSync(configPath, 'utf8')) };
  } catch {
    return { ...CONFIG_DEFAULTS };
  }
}

export function saveConfig(config, projectRoot = process.cwd()) {
  const configPath = join(projectRoot, '.sentinel.json');
  writeFileSync(configPath, JSON.stringify(config, null, 2) + '\n', 'utf8');
}
