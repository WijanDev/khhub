import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it, vi } from 'vite-plus/test';
import { CacheManager } from '../../src/server/cache/infrastructure/kv-cache';
import { GetTenantByIdUseCase } from '../../src/server/tenants/application/use-cases/get-tenant-by-id.use-case';
import { GetTenantConnectionsUseCase } from '../../src/server/tenants/application/use-cases/get-tenant-connections.use-case';
import { DrizzleTenantRepository } from '../../src/server/tenants/infrastructure/persistence/tenant.repository';
import { TenantDbManager } from '../../src/server/tenants/infrastructure/persistence/tenant-repo';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');
const TEST_SECRET = 'kh-16-test-secret-at-least-32-chars';
const PLAINTEXT = 'postgres://secret-user:secret-pass@localhost/db';

function readRepoFile(relativePath: string): string {
  return readFileSync(join(repoRoot, relativePath), 'utf8');
}

function stripJsonc(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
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

function createMemoryKv(): KVNamespace {
  const store = new Map<string, string>();
  return {
    get: vi.fn(async (key: string, type?: string) => {
      const value = store.get(key);
      if (value === undefined) {
        return null;
      }
      return type === 'json' ? JSON.parse(value) : value;
    }),
    put: vi.fn(async (key: string, value: string) => {
      store.set(key, value);
    }),
    delete: vi.fn(async (key: string) => {
      store.delete(key);
    }),
    list: vi.fn(async () => ({ keys: [...store.keys()].map((name) => ({ name })), list_complete: true })),
    dump: () => [...store.values()].join('\n'),
  } as unknown as KVNamespace & { dump: () => string };
}

describe('KH-16 connection string encryption', () => {
  it('round-trips a connection string and leaves seed plaintext readable', async () => {
    const { decryptConnectionString, encryptConnectionString, isEncryptedConnectionString } =
      await import('../../src/server/tenants/infrastructure/connection-secret');

    const encrypted = await encryptConnectionString(PLAINTEXT, TEST_SECRET);
    expect(encrypted).not.toContain(PLAINTEXT);
    expect(encrypted).not.toContain('secret-pass');
    expect(isEncryptedConnectionString(encrypted)).toBe(true);
    await expect(decryptConnectionString(encrypted, TEST_SECRET)).resolves.toBe(PLAINTEXT);
    await expect(decryptConnectionString(PLAINTEXT, TEST_SECRET)).resolves.toBe(PLAINTEXT);
  });

  it('refuses to encrypt or decrypt without AUTH_SECRET', async () => {
    const { decryptConnectionString, encryptConnectionString } = await import(
      '../../src/server/tenants/infrastructure/connection-secret'
    );

    await expect(encryptConnectionString(PLAINTEXT, undefined)).rejects.toThrow(/AUTH_SECRET/);
    await expect(encryptConnectionString(PLAINTEXT, '')).rejects.toThrow(/AUTH_SECRET/);
    const encrypted = await encryptConnectionString(PLAINTEXT, TEST_SECRET);
    await expect(decryptConnectionString(encrypted, undefined)).rejects.toThrow(/AUTH_SECRET/);
  });

  it('stores ciphertext in D1 and returns plaintext only to the server repository', async () => {
    const stored: { connectionString?: string } = {};
    const db = {
      query: {
        tenantConnections: {
          findMany: vi.fn(async () => [
            {
              id: 'conn-1',
              tenantId: 'tenant-1',
              name: 'Primary',
              dbType: 'postgresql',
              connectionString: stored.connectionString,
              isPrimary: true,
              status: 'active',
              createdAt: '2026-01-01',
              updatedAt: '2026-01-01',
            },
          ]),
        },
        tenants: {
          findFirst: vi.fn(async () => ({
            id: 'tenant-1',
            connections: [
              {
                id: 'conn-1',
                connectionString: stored.connectionString,
              },
            ],
          })),
        },
      },
      insert: vi.fn(() => ({
        values: vi.fn((row: { connectionString: string }) => {
          stored.connectionString = row.connectionString;
          return {
            returning: vi.fn(async () => [
              {
                id: 'conn-1',
                tenantId: 'tenant-1',
                name: 'Primary',
                dbType: 'postgresql',
                connectionString: row.connectionString,
                isPrimary: true,
              },
            ]),
          };
        }),
      })),
      update: vi.fn(() => ({
        set: vi.fn((row: { connectionString?: string }) => {
          if (row.connectionString) {
            stored.connectionString = row.connectionString;
          }
          return {
            where: vi.fn(() => ({
              returning: vi.fn(async () => [
                {
                  id: 'conn-1',
                  connectionString: stored.connectionString,
                },
              ]),
            })),
          };
        }),
      })),
    };

    const repo = new DrizzleTenantRepository(db as never, TEST_SECRET);
    const created = await repo.createConnection({
      tenantId: 'tenant-1',
      name: 'Primary',
      dbType: 'postgresql',
      connectionString: PLAINTEXT,
      isPrimary: true,
    });

    expect(stored.connectionString).toBeDefined();
    expect(stored.connectionString).not.toBe(PLAINTEXT);
    expect(stored.connectionString).not.toContain('secret-pass');
    expect(created.connectionString).toBe(PLAINTEXT);

    const listed = await repo.findConnections('tenant-1');
    expect(listed[0]?.connectionString).toBe(PLAINTEXT);

    const tenant = await repo.findById('tenant-1');
    expect(
      (tenant as { connections?: Array<{ connectionString?: string }> } | undefined)?.connections?.[0]
        ?.connectionString,
    ).toBe(PLAINTEXT);

    await repo.updateConnection('conn-1', { connectionString: 'postgres://rotated:secret@localhost/db' });
    expect(stored.connectionString).not.toContain('rotated');
    expect(stored.connectionString).not.toContain(PLAINTEXT);
  });

  it('decrypts encrypted tenant database manager rows and still reads seed plaintext', async () => {
    const { encryptConnectionString } = await import(
      '../../src/server/tenants/infrastructure/connection-secret'
    );
    const encrypted = await encryptConnectionString(PLAINTEXT, TEST_SECRET);
    const prepare = vi.fn(() => ({
      bind: vi.fn(() => ({
        all: vi.fn(async () => ({
          results: [
            {
              id: 'conn-1',
              tenant_id: 'tenant-1',
              name: 'main',
              db_type: 'postgresql',
              connection_string: encrypted,
              is_primary: 1,
              status: 'active',
              created_at: '2026-01-01',
              updated_at: '2026-01-01',
            },
            {
              id: 'conn-2',
              tenant_id: 'tenant-1',
              name: 'seed',
              db_type: 'postgresql',
              connection_string: 'postgresql://user:pass@localhost:5432/acme_db',
              is_primary: 0,
              status: 'active',
              created_at: '2026-01-01',
              updated_at: '2026-01-01',
            },
          ],
        })),
      })),
    }));

    const manager = new TenantDbManager({ prepare } as unknown as D1Database, TEST_SECRET);
    const connections = await manager.getConnections('tenant-1');
    expect(connections[0]?.connectionString).toBe(PLAINTEXT);
    expect(connections[1]?.connectionString).toBe('postgresql://user:pass@localhost:5432/acme_db');
  });
});

describe('KH-16 KV cache omits connection strings', () => {
  it('does not write connection strings into tenant or connection cache entries', async () => {
    const kv = createMemoryKv() as KVNamespace & { dump: () => string };
    const cache = new CacheManager(kv);
    const connection = {
      id: 'conn-1',
      tenantId: 'tenant-1',
      name: 'Primary',
      dbType: 'postgresql',
      connectionString: PLAINTEXT,
      isPrimary: true,
      status: 'active',
      createdAt: '2026-01-01',
      updatedAt: '2026-01-01',
    };
    const repo = {
      findConnections: vi.fn(async () => [connection]),
      findById: vi.fn(async () => ({
        id: 'tenant-1',
        name: 'Acme',
        connections: [connection],
      })),
    };

    const connections = await new GetTenantConnectionsUseCase(repo as never, cache).execute('tenant-1');
    const tenant = await new GetTenantByIdUseCase(repo as never, cache).execute('tenant-1');

    expect(connections[0]).not.toHaveProperty('connectionString');
    expect(
      (tenant as { connections?: Array<Record<string, unknown>> } | undefined)?.connections?.[0],
    ).not.toHaveProperty('connectionString');
    expect(kv.dump()).not.toContain(PLAINTEXT);
    expect(kv.dump()).not.toContain('secret-pass');
    expect(kv.dump()).not.toContain('connectionString');
  });
});

describe('KH-16 secrets and R2 stay off git and the client', () => {
  it('keeps AUTH_SECRET out of Wrangler vars and declares it as a Worker secret', () => {
    const wrangler = JSON.parse(stripJsonc(readRepoFile('wrangler.jsonc'))) as {
      vars?: Record<string, string>;
      secrets?: { required?: string[] };
      r2_buckets?: Array<{ binding?: string }>;
    };
    const cloudflareConfig = readRepoFile('cloudflare.config.ts');

    expect(wrangler.vars?.AUTH_SECRET).toBeUndefined();
    expect(JSON.stringify(wrangler.vars ?? {})).not.toMatch(/postgres:\/\/|mysql:\/\/|AUTH_SECRET/);
    expect(wrangler.secrets?.required).toEqual(expect.arrayContaining(['AUTH_SECRET']));
    expect(cloudflareConfig).toMatch(/AUTH_SECRET:\s*bindings\.secret\(\)/);
    expect(cloudflareConfig).not.toMatch(/AUTH_SECRET:\s*bindings\.text/);
    expect(readRepoFile('wrangler.jsonc')).not.toMatch(/R2_ACCESS|AWS_SECRET|SECRET_ACCESS_KEY/);
    expect(wrangler.r2_buckets).toEqual(
      expect.arrayContaining([expect.objectContaining({ binding: 'STORAGE' })]),
    );
  });

  it('gitignores local secret files and keeps the example committed', () => {
    const gitignore = readRepoFile('.gitignore');
    expect(gitignore).toMatch(/^\.dev\.vars$/m);
    expect(gitignore).toMatch(/^\.dev\.vars\.\*$/m);
    expect(gitignore).toMatch(/^!\.dev\.vars\.example$/m);
    expect(existsSync(join(repoRoot, '.dev.vars.example'))).toBe(true);
    expect(readRepoFile('.dev.vars.example')).toMatch(/AUTH_SECRET=/);
  });

  it('keeps R2 access on the server STORAGE binding', () => {
    const clientFiles = [
      ...collectFiles(join(repoRoot, 'src/features')),
      ...collectFiles(join(repoRoot, 'src/shared')),
      ...collectFiles(join(repoRoot, 'src/routes')),
    ].filter((file) => /\.(ts|tsx)$/.test(file));

    for (const file of clientFiles) {
      const source = readFileSync(file, 'utf8');
      if (file.includes(`${join('src', 'routes', 'api')}`)) {
        continue;
      }
      expect(source, file).not.toMatch(/env\.STORAGE|R2Bucket|khhub-start-storage/);
    }

    expect(readRepoFile('src/server/storage/infrastructure/r2-storage.ts')).toMatch(/R2Bucket/);
    expect(readRepoFile('src/server/storage/application/use-cases/upload-tenant-file.use-case.ts')).toMatch(
      /env\.STORAGE/,
    );
    expect(readRepoFile('src/functions/storage.server.ts')).not.toMatch(/R2_ACCESS_KEY|SECRET_ACCESS_KEY/);
  });
});
