import fs from 'node:fs';
import path from 'node:path';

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
