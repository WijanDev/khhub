import { spawn, spawnSync, type ChildProcess } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { copyFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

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

function readAuthSecret(contents: string): string | undefined {
  const match = contents.match(/^AUTH_SECRET=(.*)$/m);
  return match?.[1]?.trim();
}

function isWeakAuthSecret(secret: string | undefined): boolean {
  return !secret || secret.length < 32 || /change-this-in-production/i.test(secret);
}

function ensureLocalSecrets(): void {
  const secretsPath = join(repoRoot, '.dev.vars');
  if (!existsSync(secretsPath)) {
    copyFileSync(join(repoRoot, '.dev.vars.example'), secretsPath);
  }

  const contents = readFileSync(secretsPath, 'utf8');
  if (!isWeakAuthSecret(readAuthSecret(contents))) {
    return;
  }

  const generated = randomBytes(32).toString('base64');
  const next = /^AUTH_SECRET=/m.test(contents)
    ? contents.replace(/^AUTH_SECRET=.*$/m, `AUTH_SECRET=${generated}`)
    : `${contents.trimEnd()}\nAUTH_SECRET=${generated}\n`;
  writeFileSync(secretsPath, next);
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
