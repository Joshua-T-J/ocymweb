import { existsSync } from 'node:fs';
import { join } from 'node:path';

/**
 * Loads `.env.local` from the project root when it exists, so local runs need no shell setup.
 * Variables already set in the environment (for example on Vercel) always win over the file.
 */
export function loadLocalEnv(root = join(import.meta.dirname, '..')): void {
  const file = join(root, '.env.local');
  if (existsSync(file)) {
    process.loadEnvFile(file);
  }
}
