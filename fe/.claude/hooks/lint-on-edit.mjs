#!/usr/bin/env node
/**
 * PostToolUse hook: lint-on-edit
 *
 * Triggered after Edit / Write / MultiEdit. Runs `eslint --fix` on the modified
 * file within the matching pnpm workspace (webAdmin or appUser). On failure,
 * exits with code 2 so Claude receives the lint output as an error and retries.
 *
 * Expects to run with cwd at the fe/ monorepo root (the directory that holds
 * `pnpm-workspace.yaml`). Claude Code launches hooks from the project root,
 * which is the nearest ancestor with a `CLAUDE.md` — here, `fe/`.
 *
 * Input (stdin, JSON): Claude Code hook payload
 *   { session_id, tool_name, tool_input: { file_path, ... }, tool_response }
 *
 * Behaviour:
 *   - Only lint-able extensions: .ts .tsx .js .jsx .mjs .cjs
 *   - Skips vendored/generated dirs (node_modules, dist, build, .next, .expo, coverage)
 *   - Files under webAdmin/ -> `pnpm -F webAdmin exec eslint --fix <file>`
 *   - Files under appUser/  -> `pnpm -F appUser  exec eslint --fix <file>`
 *   - Files outside those two workspaces are ignored (no error)
 *
 * Why PostToolUse (not Pre)?
 *   ESLint needs the file on disk. PostToolUse runs after the edit is written,
 *   so `--fix` can modify the file in place and Claude reads the fixed version
 *   on its next tool call.
 */
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';

const LINT_EXT = new Set(['.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs']);
const SKIP_SEGMENTS = /[\\/](node_modules|dist|build|\.next|\.expo|coverage|\.turbo)[\\/]/;

/** Read and parse stdin JSON payload. Returns null if unreadable. */
const readPayload = () => {
  try {
    const raw = readFileSync(0, 'utf8');
    if (!raw.trim()) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

/**
 * Determine workspace from file path. Works whether Claude was launched from
 * fe/, fe/webAdmin/, or a parent directory. Returns null if not matched.
 */
const resolveWorkspace = (filePath) => {
  const normalized = filePath.replace(/\\/g, '/');
  const rel = path.relative(process.cwd(), filePath).replace(/\\/g, '/');

  // Prefer cwd-relative match (works when cwd = fe/ — the common case)
  if (rel.startsWith('webAdmin/') || rel === 'webAdmin') return 'webAdmin';
  if (rel.startsWith('appUser/') || rel === 'appUser') return 'appUser';

  // Fallback: absolute-path match (works when cwd = fe/webAdmin/, parent dir, etc.)
  if (/(^|\/)webAdmin\//.test(normalized)) return 'webAdmin';
  if (/(^|\/)appUser\//.test(normalized)) return 'appUser';

  return null;
}

const main = () => {
  const payload = readPayload();
  if (!payload) process.exit(0);

  const filePath = payload?.tool_input?.file_path;
  if (!filePath || typeof filePath !== 'string') process.exit(0);

  const ext = path.extname(filePath).toLowerCase();
  if (!LINT_EXT.has(ext)) process.exit(0);

  if (SKIP_SEGMENTS.test(filePath)) process.exit(0);

  const workspace = resolveWorkspace(filePath);
  if (!workspace) process.exit(0);

  const result = spawnSync(
    'pnpm',
    ['-F', workspace, 'exec', 'eslint', '--fix', filePath],
    {
      stdio: ['ignore', 'pipe', 'pipe'],
      shell: true,
      cwd: process.cwd(),
    }
  );

  if (result.status === 0) {
    // Success. Silent on stdout so the tool-use UI stays clean.
    process.exit(0);
  }

  const stdout = result.stdout?.toString() ?? '';
  const stderr = result.stderr?.toString() ?? '';
  const rel = path.relative(process.cwd(), filePath);

  process.stderr.write(
    `[lint-on-edit] ESLint failed for ${rel}\n` +
      `workspace: ${workspace}\n\n` +
      `${stdout}${stderr}\n` +
      `\n→ Fix the violations above. Do NOT add eslint-disable comments ` +
      `unless the user has explicitly authorized it.\n`
  );
  process.exit(2);
}

main();
