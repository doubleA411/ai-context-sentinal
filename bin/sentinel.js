#!/usr/bin/env node
import { program } from 'commander';
import { initCommand } from '../src/commands/init.js';
import { watchCommand } from '../src/commands/watch.js';
import { syncCommand } from '../src/commands/sync.js';
import { statusCommand } from '../src/commands/status.js';

program
  .name('sentinel')
  .description('AI context sync between Cursor IDE and Claude Code CLI')
  .version('0.1.0');

program
  .command('init')
  .description('Initialize sentinel in the current project')
  .action(initCommand);

program
  .command('watch')
  .description('Start the background usage monitor')
  .action(async () => { await watchCommand(); });

program
  .command('sync')
  .description('Manually trigger a full context sync')
  .option('--cursor-only', 'Only sync Cursor context')
  .option('--claude-only', 'Only sync Claude context')
  .action(async (options) => { await syncCommand(options); });

program
  .command('status')
  .description('Show Claude usage and last sync timestamps')
  .action(async () => { await statusCommand(); });

program.parse();
