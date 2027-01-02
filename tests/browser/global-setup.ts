import { createClient } from '@libsql/client';
import { spawn, spawnSync, type ChildProcess } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { copyFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  bootstrapFirstAdmin,
  findLocalStartD1Path,
  parseDevVars,
  readBootstrapAdminInput,
} from '../../src/server/auth/admin-bootstrap';
import { fillMissingBrowserSecrets } from './local-secrets';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');
const localApp = 'http://localhost:3000';

async function isLocalAppReady(): Promise<boolean> {
  try {
    const response = await fetch(localApp, { redirect: 'manual' });
    return response.status > 0;
  } catch {
    return false;
  }
}

async function waitForLocalApp(timeoutMs: number): Promise<void> {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    if (await isLocalAppReady()) {
      return;
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error(`Local Start app did not become ready at ${localApp}`);
}

function ensureLocalSecrets(): void {
  const secretsPath = join(repoRoot, '.dev.vars');
  if (!existsSync(secretsPath)) {
    copyFileSync(join(repoRoot, '.dev.vars.example'), secretsPath);
  }

  const contents = readFileSync(secretsPath, 'utf8');
  const next = fillMissingBrowserSecrets(contents, {
    authSecret: randomBytes(32).toString('base64'),
    email: 'browser-admin@khhub.test',
    password: randomBytes(18).toString('base64url'),
  });
  if (next !== contents) {
    writeFileSync(secretsPath, next);
  }
}

async function ensureBrowserAdmin(): Promise<void> {
  const client = createClient({ url: `file:${findLocalStartD1Path(repoRoot)}` });
  try {
    const existingAdmin = await client.execute("SELECT id FROM user WHERE role = 'admin' LIMIT 1");
    if (existingAdmin.rows.length > 0) {
      return;
    }
    const input = readBootstrapAdminInput(
      parseDevVars(readFileSync(join(repoRoot, '.dev.vars'), 'utf8')),
    );
    await bootstrapFirstAdmin(client, input);
  } finally {
    client.close();
  }
}

export default async function setup(): Promise<() => Promise<void>> {
  if (await isLocalAppReady()) {
    return async () => undefined;
  }

  ensureLocalSecrets();

  const migrate = spawnSync('npm', ['run', 'db:migrate'], {
    cwd: repoRoot,
    stdio: 'inherit',
    env: process.env,
  });
  if (migrate.status !== 0) {
    throw new Error('Local D1 migrate failed before Vitest browser tests');
  }

  await ensureBrowserAdmin();

  const child: ChildProcess = spawn('npm', ['run', 'dev'], {
    cwd: repoRoot,
    stdio: 'pipe',
    env: {
      ...process.env,
      KH_HUB_DISABLE_REMOTE_BINDINGS: '1',
    },
    detached: true,
  });

  const stop = async () => {
    if (!child.pid) {
      return;
    }
    try {
      process.kill(-child.pid, 'SIGTERM');
    } catch {
      child.kill('SIGTERM');
    }
  };

  try {
    await waitForLocalApp(60_000);
  } catch (error) {
    await stop();
    throw error;
  }

  return stop;
}
