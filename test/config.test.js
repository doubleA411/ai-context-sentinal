import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { CONFIG_DEFAULTS, loadConfig, saveConfig } from '../src/config.js';

test('loadConfig returns defaults when no configuration exists', () => {
  const projectRoot = mkdtempSync(join(tmpdir(), 'sentinel-config-'));

  try {
    assert.deepEqual(loadConfig(projectRoot), CONFIG_DEFAULTS);
  } finally {
    rmSync(projectRoot, { recursive: true, force: true });
  }
});

test('loadConfig merges saved values with defaults', () => {
  const projectRoot = mkdtempSync(join(tmpdir(), 'sentinel-config-'));

  try {
    saveConfig({ threshold: 65 }, projectRoot);
    assert.deepEqual(loadConfig(projectRoot), {
      ...CONFIG_DEFAULTS,
      threshold: 65,
    });
  } finally {
    rmSync(projectRoot, { recursive: true, force: true });
  }
});
