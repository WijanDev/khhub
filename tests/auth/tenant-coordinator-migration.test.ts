import { createClient, type Client } from '@libsql/client';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vite-plus/test';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');

function readRepoFile(relativePath: string): string {
  return readFileSync(join(repoRoot, relativePath), 'utf8');
}

async function applyMigrations(client: Client, until?: string): Promise<void> {
  const files = readdirSync(join(repoRoot, 'migrations'))
    .filter((name) => name.endsWith('.sql'))
    .sort();

  for (const file of files) {
    if (until && file > until) {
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

  it('renames stored tenant admin memberships to coordinador', async () => {
    client = createClient({ url: ':memory:' });
    await applyMigrations(client, '0004_account_id_token.sql');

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

    await client.executeMultiple(readRepoFile('migrations/0005_tenant_coordinador.sql'));

    const renamed = await client.execute({
      sql: `SELECT role FROM user_tenants WHERE id = ?`,
      args: ['ut-coord'],
    });
    expect(renamed.rows).toEqual([{ role: 'coordinador' }]);

    await expect(
      client.execute({
        sql: `INSERT INTO user_tenants (id, user_id, tenant_id, role) VALUES (?, ?, ?, ?)`,
        args: ['ut-admin', 'user-coord', 'tenant-002', 'admin'],
      })
    ).rejects.toThrow();

    await expect(
      client.execute({
        sql: `INSERT INTO user_tenants (id, user_id, tenant_id, role) VALUES (?, ?, ?, ?)`,
        args: ['ut-ok', 'user-coord', 'tenant-002', 'coordinador'],
      })
    ).resolves.toBeDefined();
  });

  it('keeps the global user role check on user and admin', async () => {
    client = createClient({ url: ':memory:' });
    await applyMigrations(client);

    const schema = readRepoFile('migrations/0003_auth_timestamps.sql');
    expect(schema).toMatch(/CHECK \(role IN \('user', 'admin'\)\)/);
    expect(readRepoFile('src/server/db/schema.ts')).toMatch(
      /role: text\('role', \{ enum: \['user', 'admin'\] \}\)/
    );
    expect(readRepoFile('src/server/db/schema.ts')).toMatch(
      /enum: \['owner', 'coordinador', 'member', 'viewer'\]/
    );
  });
});
