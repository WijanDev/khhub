import { createClient } from '@libsql/client';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  bootstrapFirstAdmin,
  findLocalStartD1Path,
  parseDevVars,
  readBootstrapAdminInput,
} from '../src/server/auth/admin-bootstrap.ts';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..');

function loadLocalEnv(): Record<string, string | undefined> {
  const values: Record<string, string | undefined> = { ...process.env };
  const devVarsPath = join(repoRoot, '.dev.vars');
  if (!existsSync(devVarsPath)) {
    return values;
  }

  const fromFile = parseDevVars(readFileSync(devVarsPath, 'utf8'));
  for (const [key, value] of Object.entries(fromFile)) {
    if (values[key] === undefined || values[key] === '') {
      values[key] = value;
    }
  }
  return values;
}

async function main(): Promise<void> {
  const input = readBootstrapAdminInput(loadLocalEnv());
  const dbPath = findLocalStartD1Path(repoRoot);
  const client = createClient({ url: `file:${dbPath}` });

  try {
    const result = await bootstrapFirstAdmin(client, input);
    const action = result.created ? 'Created' : 'Promoted';
    console.log(`${action} local admin ${result.email}. Sign in at /auth/signin.`);
  } finally {
    client.close();
  }
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : 'Admin bootstrap failed';
  console.error(message);
  process.exitCode = 1;
});
