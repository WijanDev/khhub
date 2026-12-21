import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vitest';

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

  it('drops unused root hono and @khhub/api dependencies and keeps @khhub/shared', () => {
    const pkg = JSON.parse(readRepoFile('package.json')) as {
      dependencies?: Record<string, string>;
    };

    expect(pkg.dependencies?.hono).toBeUndefined();
    expect(pkg.dependencies?.['@khhub/api']).toBeUndefined();
    expect(pkg.dependencies?.['@khhub/shared']).toBeTruthy();
    expect(pkg.dependencies?.['@tanstack/react-start']).toBe('1.168.0');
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

describe('KH-028 unchanged Hono apps and workspaces', () => {
  it('keeps apps/web on the Hono client and Hono routes mounted without auth middleware', () => {
    const apiIndex = readRepoFile('apps/api/src/index.ts');
    const webClient = readRepoFile('apps/web/src/shared/infrastructure/lib/api-client.ts');
    const webHome = readRepoFile('apps/web/src/features/public/presentation/pages/home.tsx');

    expect(webClient).toMatch(/hc<ApiType>/);
    expect(webClient).toMatch(/storageApi/);
    expect(webHome).toMatch(/api\.hello\.\$get/);
    expect(apiIndex).toContain(".get('/hello'");
    expect(apiIndex).toContain(".route('/users', usersRoutes)");
    expect(apiIndex).toContain(".route('/tenants', tenantsRoutes)");
    expect(apiIndex).toContain(".route('/cache', cacheRoutes)");
    expect(apiIndex).toContain(".route('/auth', authRoutes)");
    expect(apiIndex).toContain(".route('/storage', storageRoutes)");
    expect(apiIndex).not.toContain('requireAuth');
    expect(readRepoFile('apps/api/package.json')).toMatch(/@hono\/zod-validator/);
    expect(readRepoFile('apps/web/package.json')).toMatch(/"hono"/);
    expect(readRepoFile('apps/api/package.json')).toMatch(/"hono"/);
  });

  it('leaves apps, packages, workspaces, and the Hono server in place', () => {
    const pkg = JSON.parse(readRepoFile('package.json')) as {
      workspaces?: string[];
      scripts?: Record<string, string>;
    };

    expect(pkg.workspaces).toEqual(['apps/*', 'packages/*']);
    expect(pkg.scripts?.dev).toBe('turbo run dev');
    expect(pkg.scripts?.['dev:start']).toBe('vite dev --port 3000');
    expect(existsSync(join(repoRoot, 'apps/web/package.json'))).toBe(true);
    expect(existsSync(join(repoRoot, 'apps/api/package.json'))).toBe(true);
    expect(existsSync(join(repoRoot, 'packages/shared/package.json'))).toBe(true);
    expect(existsSync(join(repoRoot, 'apps/api/src/index.ts'))).toBe(true);
    expect(readRepoFile('wrangler.jsonc')).toContain('apps/api/migrations');
  });
});
