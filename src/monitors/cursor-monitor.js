import { existsSync, readFileSync } from 'fs';
import { getCursorDbPath } from '../utils/paths.js';

// Key patterns observed in Cursor's state.vscdb ItemTable (may vary by version)
const COMPOSER_KEYS = ['composer', 'aiconversation', 'aichat', 'chat'];
const ACTIVE_FILE_KEYS = ['activeeditor', 'activefile', 'lastactiveeditor', 'workbench.editor.active'];

export async function getCursorContext() {
  let dbPath;
  try {
    dbPath = getCursorDbPath();
  } catch (err) {
    return { composerChat: null, activeFile: null, error: err.message };
  }

  if (!existsSync(dbPath)) {
    return { composerChat: null, activeFile: null, error: `Cursor DB not found at ${dbPath}` };
  }

  let initSqlJs;
  try {
    // Dynamic import so a missing sql.js doesn't crash the process at startup
    initSqlJs = (await import('sql.js')).default;
  } catch {
    return {
      composerChat: null,
      activeFile: null,
      error: 'sql.js not installed. Run: npm install sql.js',
    };
  }

  let db;
  try {
    const SQL = await initSqlJs();
    const fileBuffer = readFileSync(dbPath);
    db = new SQL.Database(fileBuffer);

    const tableResult = db.exec("SELECT name FROM sqlite_master WHERE type='table'");
    const tables = tableResult[0]?.values.map((r) => r[0]) ?? [];

    let composerChat = null;
    let activeFile = null;

    if (tables.includes('ItemTable')) {
      const result = db.exec('SELECT key, value FROM ItemTable');
      const rows = result[0]?.values ?? [];

      for (const [key, value] of rows) {
        const lkey = (key ?? '').toLowerCase();

        if (composerChat === null && COMPOSER_KEYS.some((p) => lkey.includes(p))) {
          composerChat = parseComposerValue(value);
        }

        if (activeFile === null && ACTIVE_FILE_KEYS.some((p) => lkey.includes(p))) {
          activeFile = parseActiveFile(value);
        }

        if (composerChat !== null && activeFile !== null) break;
      }
    }

    return { composerChat, activeFile, error: null };
  } catch (err) {
    return { composerChat: null, activeFile: null, error: `DB read error: ${err.message}` };
  } finally {
    db?.close();
  }
}

function parseComposerValue(raw) {
  if (!raw) return null;
  let data;
  try {
    data = JSON.parse(raw);
  } catch {
    return typeof raw === 'string' ? raw.slice(0, 2000) : null;
  }

  if (typeof data === 'string') return data.slice(0, 2000);

  const messages = data?.messages ?? (Array.isArray(data) ? data : null);
  if (messages) {
    return messages
      .filter((m) => m?.text || m?.content)
      .map((m) => `[${m.role ?? 'message'}] ${(m.text ?? m.content ?? '').slice(0, 500)}`)
      .slice(-20)
      .join('\n');
  }

  return JSON.stringify(data).slice(0, 2000);
}

function parseActiveFile(raw) {
  if (!raw) return null;
  let data;
  try {
    data = JSON.parse(raw);
  } catch {
    return typeof raw === 'string' ? raw : null;
  }

  if (typeof data === 'string') return data;
  return data?.fsPath ?? data?.resource?.fsPath ?? data?.path ?? null;
}
