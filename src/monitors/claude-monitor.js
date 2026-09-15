import pty from 'node-pty';

// Strip ANSI escape codes from TUI output before regex parsing
const ANSI_RE = /\x1B\[[0-9;?]*[A-Za-z]|\x1B[()][0-9A-Za-z]|\x1B[=>]|\r/g;

// Matches the `claude /usage` TUI output after ANSI stripping:
//   Current session
//   █████████████                                      26% used
//   Current week (all models)
//   ██████████████████████████████████▌                69% used
const SESSION_REGEX = /current session[\s\S]*?(\d+)%\s*used/i;
const WEEKLY_REGEX = /current week[\s\S]*?(\d+)%\s*used/i;

const CAPTURE_MS = 5000;

export function getClaudeUsage() {
  return new Promise((resolve, reject) => {
    let output = '';

    const term = pty.spawn('claude', ['/usage'], {
      name: 'xterm-256color',
      cols: 120,
      rows: 30,
      // No cwd/env override — inherit from parent so Claude Code finds its credentials
    });

    term.onData((data) => {
      output += data;
    });

    term.onExit(({ exitCode }) => {
      clearTimeout(timer);
      if (output) {
        try { resolve(parseClaudeUsage(output)); } catch (err) { reject(err); }
      } else {
        reject(new Error(`claude /usage exited (${exitCode}) with no output`));
      }
    });

    // Kill after CAPTURE_MS — the TUI is interactive and won't exit on its own
    const timer = setTimeout(() => {
      try { term.kill(); } catch { /* already dead */ }
    }, CAPTURE_MS);

    term.on('error', (err) => {
      clearTimeout(timer);
      reject(new Error(`PTY error: ${err.message}`));
    });
  });
}

export function parseClaudeUsage(raw) {
  const text = raw.replace(ANSI_RE, '');

  const sessionMatch = text.match(SESSION_REGEX);
  const weeklyMatch = text.match(WEEKLY_REGEX);

  if (!sessionMatch && !weeklyMatch) {
    throw new Error(`Could not parse usage from output:\n${text.slice(0, 500)}`);
  }

  return {
    session: sessionMatch ? parseInt(sessionMatch[1], 10) : 0,
    weekly: weeklyMatch ? parseInt(weeklyMatch[1], 10) : 0,
  };
}
