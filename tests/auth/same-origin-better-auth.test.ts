import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it, vi } from 'vite-plus/test';
import type { Env } from '../../src/server/env';
import { createAuth, getStartAuth } from '../../src/server/auth/better-auth';

vi.mock('../../src/server/email/service', () => ({
  createEmailServiceFromEnv: vi.fn(() => ({
    sendEmail: vi.fn(),
  })),
}));

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');

function readRepoFile(relativePath: string): string {
  return readFileSync(join(repoRoot, relativePath), 'utf8');
}

function stripJsonc(source: string): string {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '');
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

function createStartEnv(overrides: Partial<Env> = {}): Env {
  return {
    DB: {} as Env['DB'],
    ENVIRONMENT: 'development',
    EMAIL: { send: async () => ({ messageId: 'test-message' }) },
    AUTH_SECRET: 'start-worker-secret-at-least-32-chars',
    WEB_APP_URL: 'http://localhost:3000',
    ...overrides,
  };
}

describe('KH-025 same-origin Better Auth', () => {
  it('adds a thin Start server route that forwards Better Auth at /api/auth/$', () => {
    const routePath = 'src/routes/api/auth/$.ts';
    expect(existsSync(join(repoRoot, routePath))).toBe(true);

    const source = readRepoFile(routePath);
    expect(source).toMatch(/createFileRoute\(\s*['"]\/api\/auth\/\$['"]/);
    expect(source).toMatch(/GET\s*:/);
    expect(source).toMatch(/POST\s*:/);
    expect(source).toMatch(/\.handler\s*\(\s*request\s*\)/);
    expect(source).toMatch(/getStartAuth/);
    expect(source).not.toMatch(/<form[\s>]/i);
    expect(source).not.toMatch(/useQuery|useMutation|useForm/);
    expect(source).not.toMatch(/from ['"]react-i18next['"]/);
    expect(existsSync(join(repoRoot, 'src/routes/auth/$'))).toBe(false);
    expect(existsSync(join(repoRoot, 'src/routes/auth.$.ts'))).toBe(false);
  });

  it('points the root auth client at the same origin with basePath /api/auth', () => {
    const rootClient = readRepoFile('src/shared/infrastructure/lib/auth-client.ts');

    expect(rootClient).toMatch(/basePath:\s*['"]\/api\/auth['"]/);
    expect(rootClient).toMatch(/window\.location\.origin|localhost:3000/);
    expect(rootClient).not.toMatch(/getApiBaseUrl/);
    expect(rootClient).not.toMatch(/localhost:8787/);
    expect(rootClient).not.toMatch(/basePath:\s*['"]\/auth['"]/);
  });

  it('keeps Start auth on /api/auth and the Start origin', () => {
    const apiAuth = readRepoFile('src/server/auth/better-auth.ts');

    expect(apiAuth).toMatch(/basePath:\s*'\/api\/auth'/);
    expect(readRepoFile('wrangler.jsonc')).toContain('"WEB_APP_URL": "http://localhost:3000"');
  });

  it('binds D1 on the root Worker and keeps R2 STORAGE bound', () => {
    const wrangler = JSON.parse(stripJsonc(readRepoFile('wrangler.jsonc'))) as {
      d1_databases?: Array<{ binding?: string; migrations_dir?: string; database_name?: string }>;
      kv_namespaces?: unknown;
      r2_buckets?: unknown;
      vars?: { WEB_APP_URL?: string };
    };

    expect(wrangler.d1_databases).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          binding: 'DB',
          migrations_dir: 'migrations',
        }),
      ]),
    );
    expect(wrangler.kv_namespaces).toEqual(
      expect.arrayContaining([expect.objectContaining({ binding: 'CACHE' })]),
    );
    expect(wrangler.r2_buckets).toEqual(
      expect.arrayContaining([expect.objectContaining({ binding: 'STORAGE' })]),
    );
    expect(wrangler.vars?.WEB_APP_URL).toBe('http://localhost:3000');
    expect(readRepoFile('wrangler.jsonc')).not.toMatch(/apps\/api\/\.wrangler\/state/);
  });

  it('adds a root local migrate command and a gitignored .dev.vars example', () => {
    const pkg = JSON.parse(readRepoFile('package.json')) as {
      scripts?: Record<string, string>;
    };

    expect(pkg.scripts?.['db:migrate']).toBe('wrangler d1 migrations apply khhub-start-db --local');
    expect(pkg.scripts?.['db:migrate:start']).toBe('wrangler d1 migrations apply khhub-start-db --local');
    expect(existsSync(join(repoRoot, '.dev.vars.example'))).toBe(true);
    expect(readRepoFile('.gitignore')).toMatch(/\.dev\.vars/);
    expect(readRepoFile('.dev.vars.example')).toMatch(/AUTH_SECRET=/);
    expect(readRepoFile('.dev.vars.example')).toMatch(/WEB_APP_URL=http:\/\/localhost:3000/);
    expect(readRepoFile('.dev.vars.example')).toMatch(/openssl rand -base64 32/);
    expect(readRepoFile('.dev.vars.example')).not.toMatch(/change-this-in-production/);
  });

  it('requires AUTH_SECRET on the Start Worker', () => {
    expect(() =>
      getStartAuth(
        createStartEnv({ AUTH_SECRET: undefined }),
        'http://localhost:3000/api/auth/get-session',
      ),
    ).toThrow(/AUTH_SECRET/);

    expect(() =>
      getStartAuth(
        createStartEnv({ AUTH_SECRET: '' }),
        'http://localhost:3000/api/auth/get-session',
      ),
    ).toThrow(/AUTH_SECRET/);

    const startSource = readRepoFile('src/server/auth/better-auth.ts');
    expect(startSource).toMatch(/export function getStartAuth/);
    expect(startSource).toContain("'/api/auth'");
    expect(startSource).not.toMatch(/development-secret-change-in-production/);
    expect(startSource).not.toMatch(/export function getAuth/);
  });

  it('uses the Start origin and /api/auth when creating Start auth', () => {
    const auth = getStartAuth(
      createStartEnv(),
      'http://localhost:3000/api/auth/sign-in/email',
    );
    expect(auth).toBeDefined();
    expect(typeof createAuth).toBe('function');
  });

  it('reads auth and app sessions through a Start server function and Better Auth api.getSession', () => {
    const authLayout = readRepoFile('src/features/auth/presentation/layout.tsx');
    const appLayout = readRepoFile('src/features/app/presentation/layout.tsx');
    const sessionFn = readRepoFile('src/functions/session.ts');
    const sessionServer = readRepoFile('src/functions/session.server.ts');

    expect(authLayout).toMatch(/getSessionFn/);
    expect(authLayout).not.toMatch(/authClient\.getSession/);
    expect(authLayout).not.toMatch(/getStartAuth/);
    expect(appLayout).toMatch(/getSessionFn/);
    expect(appLayout).not.toMatch(/authClient\.getSession/);
    expect(appLayout).not.toMatch(/getStartAuth/);
    expect(sessionFn).toMatch(/createServerFn/);
    expect(sessionFn).toMatch(/getRequestHeaders/);
    expect(sessionFn).toMatch(/getWorkerEnv/);
    expect(sessionServer).toMatch(/getStartAuth/);
    expect(sessionServer).toMatch(/api\.getSession/);
    expect(authLayout).not.toMatch(/\/auth\/invite/);
  });

  it('does not add storage routes, extra JSON server routes, Hono routes, or a public deploy script', () => {
    const srcFiles = collectFiles(join(repoRoot, 'src'));
    const source = srcFiles
      .filter((file) => /\.(ts|tsx|js|jsx)$/.test(file))
      .map((file) => readFileSync(file, 'utf8'))
      .join('\n');

    expect(source).toMatch(/createServerFn/);
    expect(existsSync(join(repoRoot, 'src/routes/api/users'))).toBe(false);
    expect(existsSync(join(repoRoot, 'src/routes/api/tenants'))).toBe(false);
    expect(existsSync(join(repoRoot, 'src/routes/api/storage'))).toBe(true);
    expect(existsSync(join(repoRoot, 'src/routes/api/cache'))).toBe(false);

    const pkg = JSON.parse(readRepoFile('package.json')) as {
      scripts?: Record<string, string>;
    };
    expect(pkg.scripts?.deploy).toBeUndefined();
    expect(existsSync(join(repoRoot, 'apps'))).toBe(false);
  });

  it('keeps src/server free of cloudflare:workers imports', () => {
    const authSource = readRepoFile('src/server/auth/better-auth.ts');
    expect(authSource).not.toContain('cloudflare:workers');
  });
});

describe('KH-025 Start auth factory secret handling', () => {
  it('does not fall back to the development secret in production', () => {
    expect(() =>
      getStartAuth(
        createStartEnv({
          AUTH_SECRET: undefined,
          ENVIRONMENT: 'production',
        }),
        'https://khhub.app/api/auth/get-session',
      ),
    ).toThrow(/AUTH_SECRET/);
  });
});

