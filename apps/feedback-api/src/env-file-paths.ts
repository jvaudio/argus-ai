import fs from 'node:fs';
import path from 'node:path';

/**
 * Resolve likely `.env` locations for local monorepo development.
 *
 * npm workspaces commonly sets `process.cwd()` to the repo root, while Nest may
 * also be launched from an app directory. We therefore probe multiple paths.
 */
export function resolveEnvFilePaths(): string[] {
  const cwd = process.cwd();

  const candidates = [
    path.join(cwd, '.env'),
    path.join(cwd, '..', '.env'),
    path.join(cwd, '..', '..', '.env'),
    path.join(cwd, 'apps', 'feedback-api', '.env'),
    path.join(cwd, 'apps', 'feedback-mcp', '.env'),
  ];

  const unique = Array.from(new Set(candidates));
  return unique.filter((filePath) => fs.existsSync(filePath));
}
