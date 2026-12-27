import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vite-plus/test';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');

function readRepoFile(relativePath: string): string {
  return readFileSync(join(repoRoot, relativePath), 'utf8');
}

function collectFiles(dir: string): string[] {
  if (!existsSync(dir)) {
    return [];
  }

  const files: string[] = [];
  for (const entry of readdirSync(dir)) {
    const fullPath = join(dir, entry);
    if (statSync(fullPath).isDirectory()) {
      files.push(...collectFiles(fullPath));
    } else {
      files.push(fullPath);
    }
  }
  return files;
}

describe('KH-028 public home hello server function', () => {
  afterEach(() => {
    vi.resetModules();
    vi.doUnmock('@/functions/hello');
    vi.restoreAllMocks();
  });

  it('returns a public { message: string } payload with no session', async () => {
    const { helloHandler, getHello } = await import('../../src/functions/hello');
    const helloSource = readRepoFile('src/functions/hello.ts');

    expect(helloHandler()).toEqual({ message: 'Hello from KH Hub!' });
    expect(typeof helloHandler().message).toBe('string');
    expect(getHello).toBeTypeOf('function');
    expect(helloSource).toMatch(/createServerFn\(\s*\{\s*method:\s*['"]GET['"]\s*\}/);
    expect(helloSource).not.toMatch(/adminMiddleware|requireAdminSession|getSession/);
    expect(existsSync(join(repoRoot, 'src/routes/hello.ts'))).toBe(false);
    expect(existsSync(join(repoRoot, 'src/routes/api/hello.ts'))).toBe(false);
    expect(existsSync(join(repoRoot, 'src/routes/health.ts'))).toBe(false);
    expect(existsSync(join(repoRoot, 'src/routes/api/health.ts'))).toBe(false);
  });

  it('loads the root home status through the Start hello function', async () => {
    vi.doMock('@/functions/hello', () => ({
      getHello: vi.fn(async () => ({ message: 'Hello from KH Hub!' })),
    }));

    const { homeLoader } = await import('@/features/public/presentation/pages/home');
    await expect(homeLoader()).resolves.toEqual({ message: 'Hello from KH Hub!' });

    const home = readRepoFile('src/features/public/presentation/pages/home.tsx');
    expect(home).toMatch(/from ['"]@\/functions\/hello['"]/);
    expect(home).toMatch(/getHello/);
    expect(home).not.toMatch(/api\.hello/);
    expect(home).not.toMatch(/api-client/);
    expect(home).not.toMatch(/localhost:8787/);
    expect(home).not.toMatch(/Hello from Hono API!/);
  });

  it('keeps the home failure fallback when the hello function throws', async () => {
    vi.doMock('@/functions/hello', () => ({
      getHello: vi.fn(async () => {
        throw new Error('hello unavailable');
      }),
    }));
    vi.spyOn(console, 'error').mockImplementation(() => undefined);

    const { homeLoader } = await import('@/features/public/presentation/pages/home');
    await expect(homeLoader()).resolves.toEqual({ message: 'Failed to connect to API.' });
  });
});

describe('KH-028 root Hono client removal', () => {
  it('keeps root users, tenants, and users-page purge on existing server functions', () => {
    const rootUsers = readRepoFile('src/shared/infrastructure/lib/queries/users.ts');
    const rootTenants = readRepoFile('src/shared/infrastructure/lib/queries/tenants.ts');
    const rootUsersPage = readRepoFile('src/features/users/presentation/pages/users.tsx');

    expect(rootUsers).toMatch(/from ['"]@\/functions\//);
    expect(rootUsers).not.toMatch(/usersApi|api-client/);
    expect(rootTenants).toMatch(/from ['"]@\/functions\//);
    expect(rootTenants).not.toMatch(/tenantsApi|api-client/);
    expect(rootUsersPage).toMatch(/purgeCache/);
    expect(rootUsersPage).toMatch(/from ['"]@\/functions\//);
    expect(rootUsersPage).not.toMatch(/api\.cache\.purge|api-client/);
  });

  it('deletes the root Hono client and keeps root src free of Hono client imports', () => {
    const srcFiles = collectFiles(join(repoRoot, 'src')).filter((file) =>
      /\.(ts|tsx|js|jsx)$/.test(file),
    );
    const source = srcFiles.map((file) => readFileSync(file, 'utf8')).join('\n');

    expect(existsSync(join(repoRoot, 'src/shared/infrastructure/lib/api-client.ts'))).toBe(false);
    expect(srcFiles.length).toBeGreaterThan(0);
    expect(source).not.toMatch(/from ['"]hono(?:\/[^'"]*)?['"]/);
    expect(source).not.toMatch(/from ['"]@khhub\/api['"]/);
    expect(source).not.toMatch(/hono\/client/);
    expect(source).not.toMatch(/storageApi/);
  });

  it('drops unused root hono, @khhub/api, and @khhub/shared dependencies', () => {
    const pkg = JSON.parse(readRepoFile('package.json')) as {
      dependencies?: Record<string, string>;
    };

    expect(pkg.dependencies?.hono).toBeUndefined();
    expect(pkg.dependencies?.['@khhub/api']).toBeUndefined();
    expect(pkg.dependencies?.['@khhub/shared']).toBeUndefined();
    expect(pkg.dependencies?.['@tanstack/react-start']).toBe('1.170.3');
  });

  it('keeps private users, tenants, and storage checks and adds no membership or storage UI', () => {
    const routeSource = collectFiles(join(repoRoot, 'src/routes'))
      .filter((file) => /\.(ts|tsx)$/.test(file))
      .map((file) => readFileSync(file, 'utf8'))
      .join('\n');
    const functionSource = collectFiles(join(repoRoot, 'src/functions'))
      .filter((file) => /\.(ts|tsx)$/.test(file))
      .map((file) => readFileSync(file, 'utf8'))
      .join('\n');

    expect(functionSource).toMatch(/adminMiddleware/);
    expect(functionSource).toMatch(/banned\s*===\s*true/);
    expect(readRepoFile('src/functions/admin.ts')).not.toMatch(/userTenants|tenant membership/i);
    expect(routeSource).not.toMatch(/userTenants|tenant membership/i);
    expect(existsSync(join(repoRoot, 'src/features/storage'))).toBe(false);
    expect(existsSync(join(repoRoot, 'src/routes/api/storage'))).toBe(true);
    const pageSource = collectFiles(join(repoRoot, 'src/features'))
      .filter((file) => /\.(ts|tsx)$/.test(file))
      .map((file) => readFileSync(file, 'utf8'))
      .join('\n');
    expect(pageSource).not.toMatch(/\/api\/storage/);
  });
});

describe('KH-028 Start boundary after the old tree is gone', () => {
  it('keeps the root Start data boundary and drops the old Hono apps', () => {
    expect(existsSync(join(repoRoot, 'apps'))).toBe(false);
    expect(existsSync(join(repoRoot, 'packages'))).toBe(false);
    expect(existsSync(join(repoRoot, 'src/routes/api/auth/$.ts'))).toBe(true);
    expect(existsSync(join(repoRoot, 'src/routes/api/storage'))).toBe(true);
    expect(readRepoFile('src/functions/hello.ts')).toMatch(/createServerFn/);
  });

  it('runs the unified Start app without workspaces or Turbo', () => {
    const pkg = JSON.parse(readRepoFile('package.json')) as {
      workspaces?: string[];
      scripts?: Record<string, string>;
    };

    expect(pkg.workspaces).toBeUndefined();
    expect(pkg.scripts?.dev).toBe('vp dev --port 3000');
    expect(pkg.scripts?.['dev:start']).toBe('vp dev --port 3000');
    expect(readRepoFile('wrangler.jsonc')).toContain('"migrations_dir": "migrations"');
  });
});
