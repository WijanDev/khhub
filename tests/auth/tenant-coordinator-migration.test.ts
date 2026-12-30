import { createClient, type Client } from '@libsql/client';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vite-plus/test';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');

function readRepoFile(relativePath: string): string {
  return readFileSync(join(repoRoot, relativePath), 'utf8');
}

async function applyMigrations(client: Client, options?: { after?: string; until?: string }): Promise<void> {
  const files = readdirSync(join(repoRoot, 'migrations'))
    .filter((name) => name.endsWith('.sql'))
    .sort();

  for (const file of files) {
    if (options?.after && file <= options.after) {
      continue;
    }
    if (options?.until && file > options.until) {
      break;
    }
    await client.executeMultiple(readRepoFile(join('migrations', file)));
  }
}

describe('tenant coordinator membership migration', () => {
  let client: Client | undefined;

  afterEach(() => {
    client?.close();
    client = undefined;
  });

  it('stores the tenant management role as coordinator', async () => {
    client = createClient({ url: ':memory:' });
    await applyMigrations(client, { until: '0004_account_id_token.sql' });

    const now = Math.floor(Date.now() / 1000);
    await client.execute({
      sql: `INSERT INTO user (id, name, email, email_verified, role, banned, created_at, updated_at)
            VALUES (?, ?, ?, 1, 'user', 0, ?, ?)`,
      args: ['user-coord', 'Coordinator', 'coord@example.test', now, now],
    });
    await client.execute({
      sql: `INSERT INTO user_tenants (id, user_id, tenant_id, role) VALUES (?, ?, ?, ?)`,
      args: ['ut-coord', 'user-coord', 'tenant-001', 'admin'],
    });

    await applyMigrations(client, { after: '0004_account_id_token.sql' });

    const renamed = await client.execute({
      sql: `SELECT role FROM user_tenants WHERE id = ?`,
      args: ['ut-coord'],
    });
    expect(renamed.rows).toEqual([{ role: 'coordinator' }]);

    await expect(
      client.execute({
        sql: `INSERT INTO user_tenants (id, user_id, tenant_id, role) VALUES (?, ?, ?, ?)`,
        args: ['ut-admin', 'user-coord', 'tenant-002', 'admin'],
      }),
    ).rejects.toThrow();

    await expect(
      client.execute({
        sql: `INSERT INTO user_tenants (id, user_id, tenant_id, role) VALUES (?, ?, ?, ?)`,
        args: ['ut-es', 'user-coord', 'tenant-002', 'coordinador'],
      }),
    ).rejects.toThrow();

    await client.execute({
      sql: `INSERT INTO user (id, name, email, email_verified, role, banned, created_at, updated_at)
            VALUES (?, ?, ?, 1, 'user', 0, ?, ?)`,
      args: ['user-coord-2', 'Second Coordinator', 'coord-2@example.test', now, now],
    });
    await expect(
      client.execute({
        sql: `INSERT INTO user_tenants (id, user_id, tenant_id, role) VALUES (?, ?, ?, ?)`,
        args: ['ut-ok', 'user-coord-2', 'tenant-002', 'coordinator'],
      }),
    ).resolves.toBeDefined();
  });

  it('renames a leftover Spanish stored identifier to coordinator', async () => {
    client = createClient({ url: ':memory:' });
    await applyMigrations(client, { until: '0004_account_id_token.sql' });

    await client.executeMultiple(`
      PRAGMA defer_foreign_keys = on;
      CREATE TABLE user_tenants_new (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL REFERENCES user(id) ON DELETE CASCADE,
        tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
        role TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('owner', 'coordinador', 'member', 'viewer')),
        created_at TEXT DEFAULT (datetime('now')),
        updated_at TEXT DEFAULT (datetime('now'))
      );
      INSERT INTO user_tenants_new (id, user_id, tenant_id, role, created_at, updated_at)
      SELECT id, user_id, tenant_id, role, created_at, updated_at FROM user_tenants;
      DROP TABLE user_tenants;
      ALTER TABLE user_tenants_new RENAME TO user_tenants;
      CREATE INDEX idx_user_tenants_user ON user_tenants(user_id);
      CREATE INDEX idx_user_tenants_tenant ON user_tenants(tenant_id);
    `);

    const now = Math.floor(Date.now() / 1000);
    await client.execute({
      sql: `INSERT INTO user (id, name, email, email_verified, role, banned, created_at, updated_at)
            VALUES (?, ?, ?, 1, 'user', 0, ?, ?)`,
      args: ['user-legacy', 'Legacy', 'legacy@example.test', now, now],
    });
    await client.execute({
      sql: `INSERT INTO user_tenants (id, user_id, tenant_id, role) VALUES (?, ?, ?, ?)`,
      args: ['ut-legacy', 'user-legacy', 'tenant-001', 'coordinador'],
    });

    await client.executeMultiple(readRepoFile('migrations/0006_tenant_coordinator.sql'));

    const renamed = await client.execute({
      sql: `SELECT role FROM user_tenants WHERE id = ?`,
      args: ['ut-legacy'],
    });
    expect(renamed.rows).toEqual([{ role: 'coordinator' }]);

    await expect(
      client.execute({
        sql: `INSERT INTO user_tenants (id, user_id, tenant_id, role) VALUES (?, ?, ?, ?)`,
        args: ['ut-es', 'user-legacy', 'tenant-002', 'coordinador'],
      }),
    ).rejects.toThrow();
  });

  it('keeps the global user role check on user and admin', async () => {
    client = createClient({ url: ':memory:' });
    await applyMigrations(client);

    const schema = readRepoFile('migrations/0003_auth_timestamps.sql');
    expect(schema).toMatch(/CHECK \(role IN \('user', 'admin'\)\)/);
    expect(readRepoFile('src/server/db/schema.ts')).toMatch(
      /role: text\('role', \{ enum: \['user', 'admin'\] \}\)/,
    );
    expect(readRepoFile('src/server/db/schema.ts')).toMatch(
      /enum: \['owner', 'coordinator', 'member', 'viewer'\]/,
    );
  });
});
