import assert from 'node:assert/strict';
import test from 'node:test';
import { parseClaudeUsage } from '../src/monitors/claude-monitor.js';

test('parseClaudeUsage extracts session and weekly percentages', () => {
  const output = `
    Current session
    █████████ 26% used
    Current week (all models)
    ███████████████████ 69% used
  `;

  assert.deepEqual(parseClaudeUsage(output), { session: 26, weekly: 69 });
});

test('parseClaudeUsage handles a missing usage bucket', () => {
  assert.deepEqual(
    parseClaudeUsage('Current session\n████ 14% used'),
    { session: 14, weekly: 0 },
  );
});

test('parseClaudeUsage rejects unrecognised output', () => {
  assert.throws(
    () => parseClaudeUsage('Claude Code is ready'),
    /Could not parse usage/,
  );
});
