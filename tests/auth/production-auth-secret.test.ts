import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it, vi } from 'vite-plus/test';
import type { Env } from '../../src/server/env';
import { getStartAuth } from '../../src/server/auth/better-auth';

vi.mock('../../src/server/email/service', () => ({
  createEmailServiceFromEnv: vi.fn(() => ({
    sendEmail: vi.fn(),
  })),
}));

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');
const STRONG_SECRET = 'kh-17-strong-secret-at-least-32-chars';
const PLACEHOLDER_SECRET = 'change-this-in-production-use-random-32-chars';
const BETTER_AUTH_DEFAULT_SECRET = 'better-auth-secret-12345678901234567890';

function readRepoFile(relativePath: string): string {
  return readFileSync(join(repoRoot, relativePath), 'utf8');
}

function stripJsonc(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
}

function createStartEnv(overrides: Partial<Env> = {}): Env {
  return {
    DB: {} as Env['DB'],
    ENVIRONMENT: 'development',
    EMAIL: { send: async () => ({ messageId: 'test-message' }) },
    AUTH_SECRET: STRONG_SECRET,
    WEB_APP_URL: 'http://localhost:3000',
    ...overrides,
  };
}

describe('KH-17 production AUTH_SECRET', () => {
  it('refuses a missing, empty, short, placeholder, or default AUTH_SECRET', () => {
    const requestUrl = 'http://localhost:3000/api/auth/get-session';

    expect(() => getStartAuth(createStartEnv({ AUTH_SECRET: undefined }), requestUrl)).toThrow(
      /AUTH_SECRET/,
    );
    expect(() => getStartAuth(createStartEnv({ AUTH_SECRET: '' }), requestUrl)).toThrow(/AUTH_SECRET/);
    expect(() => getStartAuth(createStartEnv({ AUTH_SECRET: 'too-short-secret' }), requestUrl)).toThrow(
      /AUTH_SECRET/,
    );
    expect(() =>
      getStartAuth(createStartEnv({ AUTH_SECRET: PLACEHOLDER_SECRET }), requestUrl),
    ).toThrow(/AUTH_SECRET/);
    expect(() =>
      getStartAuth(createStartEnv({ AUTH_SECRET: BETTER_AUTH_DEFAULT_SECRET }), requestUrl),
    ).toThrow(/AUTH_SECRET/);
  });

  it('refuses a weak AUTH_SECRET in production', () => {
    expect(() =>
      getStartAuth(
        createStartEnv({
          AUTH_SECRET: PLACEHOLDER_SECRET,
          ENVIRONMENT: 'production',
          WEB_APP_URL: 'https://khhub.app',
        }),
        'https://khhub.app/api/auth/get-session',
      ),
    ).toThrow(/AUTH_SECRET/);

    expect(() =>
      getStartAuth(
        createStartEnv({
          AUTH_SECRET: undefined,
          ENVIRONMENT: 'production',
          WEB_APP_URL: 'https://khhub.app',
        }),
        'https://khhub.app/api/auth/get-session',
      ),
    ).toThrow(/AUTH_SECRET/);
  });

  it('accepts a strong AUTH_SECRET of at least 32 characters', () => {
    const auth = getStartAuth(
      createStartEnv(),
      'http://localhost:3000/api/auth/sign-in/email',
    );
    expect(auth).toBeDefined();
  });

  it('keeps AUTH_SECRET as a Worker secret and out of Wrangler vars', () => {
    const wrangler = JSON.parse(stripJsonc(readRepoFile('wrangler.jsonc'))) as {
      vars?: Record<string, string>;
      secrets?: { required?: string[] };
    };

    expect(wrangler.vars?.AUTH_SECRET).toBeUndefined();
    expect(wrangler.vars?.WEB_APP_URL).toBe('http://localhost:3000');
    expect(wrangler.vars?.ENVIRONMENT).toBe('development');
    expect(wrangler.secrets?.required).toEqual(expect.arrayContaining(['AUTH_SECRET']));
    expect(readRepoFile('cloudflare.config.ts')).toMatch(/AUTH_SECRET:\s*bindings\.secret\(\)/);
    expect(readRepoFile('cloudflare.config.ts')).toMatch(
      /WEB_APP_URL:\s*bindings\.text\('http:\/\/localhost:3000'\)/,
    );
  });

  it('does not commit a usable AUTH_SECRET and gitignores local secret files', () => {
    const example = readRepoFile('.dev.vars.example');
    const gitignore = readRepoFile('.gitignore');

    expect(example).toMatch(/AUTH_SECRET=/);
    expect(example).not.toContain(PLACEHOLDER_SECRET);
    expect(example).toMatch(/openssl rand -base64 32|at least 32 characters/);
    expect(example).not.toMatch(/AUTH_SECRET=[^\s#]{32,}/);
    expect(gitignore).toMatch(/^\.dev\.vars$/m);
    expect(gitignore).toMatch(/^\.dev\.vars\.\*$/m);
    expect(existsSync(join(repoRoot, '.dev.vars.example'))).toBe(true);
  });
});

describe('KH-17 same-origin cookies and Start origin', () => {
  it('binds Better Auth to the Start origin and drops leftover split-origin hosts', () => {
    const authSource = readRepoFile('src/server/auth/better-auth.ts');
    const clientSource = readRepoFile('src/shared/infrastructure/lib/auth-client.ts');

    expect(authSource).toMatch(/trustedOrigins:\s*\[startOrigin\]/);
    expect(authSource).not.toMatch(/localhost:5173|localhost:5174|localhost:4173/);
    expect(authSource).not.toMatch(/khhub-web\.pages\.dev/);
    expect(authSource).not.toMatch(/API_TRUSTED_ORIGINS/);
    expect(clientSource).toMatch(/window\.location\.origin|localhost:3000/);
    expect(clientSource).toMatch(/basePath:\s*['"]\/api\/auth['"]/);
    expect(readRepoFile('wrangler.jsonc')).not.toMatch(/localhost:5173/);
  });

  it('sets first-party session cookie attributes and does not share cookies across sites', () => {
    const authSource = readRepoFile('src/server/auth/better-auth.ts');

    expect(authSource).toMatch(/sameSite:\s*['"]lax['"]/);
    expect(authSource).toMatch(/httpOnly:\s*true/);
    expect(authSource).toMatch(/useSecureCookies:\s*.*production/);
    expect(authSource).not.toMatch(/sameSite:\s*['"]none['"]/i);
    expect(authSource).not.toMatch(/crossSubDomainCookies/);
    expect(authSource).not.toMatch(/domain:\s*['"]/);
  });

  it('keeps connection-string encryption keyed from AUTH_SECRET', () => {
    const connectionSecret = readRepoFile('src/server/tenants/infrastructure/connection-secret.ts');
    expect(connectionSecret).toMatch(/AUTH_SECRET/);
    expect(connectionSecret).toMatch(/AES-GCM/);
    expect(readRepoFile('src/server/tenants/tenants-use-cases.ts')).toMatch(/env\.AUTH_SECRET/);
  });
});
