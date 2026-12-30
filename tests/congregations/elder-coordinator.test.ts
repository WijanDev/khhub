import { createClient, type Client } from '@libsql/client';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vite-plus/test';
import type { EmailService } from '../../src/server/email/domain/types';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');

async function createMigratedClient(): Promise<Client> {
  const client = createClient({ url: ':memory:' });
  const files = readdirSync(join(repoRoot, 'migrations'))
    .filter((name) => name.endsWith('.sql'))
    .sort();
  for (const file of files) {
    await client.executeMultiple(readFileSync(join(repoRoot, 'migrations', file), 'utf8'));
  }
  return client;
}

async function insertUser(
  client: Client,
  input: { id: string; email: string; name: string; role: 'user' | 'admin' },
) {
  const now = Math.floor(Date.now() / 1000);
  await client.execute({
    sql: `INSERT INTO user (id, name, email, email_verified, role, banned, created_at, updated_at)
          VALUES (?, ?, ?, 1, ?, 0, ?, ?)`,
    args: [input.id, input.name, input.email, input.role, now, now],
  });
}

function createEmailSpy(): EmailService & { sendEmail: ReturnType<typeof vi.fn> } {
  return {
    sendEmail: vi.fn(async () => undefined),
  };
}

function tokenFromEmail(email: EmailService & { sendEmail: ReturnType<typeof vi.fn> }): string {
  const html = String(email.sendEmail.mock.calls.at(-1)?.[0]?.html ?? '');
  const match = html.match(/token=([^"&]+)/);
  if (!match?.[1]) {
    throw new Error('Invitation token missing from email');
  }
  return decodeURIComponent(match[1]);
}

const admin = { id: 'admin-1', role: 'admin', banned: false };

describe('elder coordinator rule', () => {
  const clients: Client[] = [];

  afterEach(() => {
    while (clients.length > 0) {
      clients.pop()?.close();
    }
  });

  async function seed() {
    const domain = await import('../../src/server/congregations/congregations');
    const client = await createMigratedClient();
    clients.push(client);
    await insertUser(client, {
      id: 'admin-1',
      email: 'admin@example.test',
      name: 'Global Admin',
      role: 'admin',
    });
    await insertUser(client, {
      id: 'coord-1',
      email: 'coord@example.test',
      name: 'Coordinator',
      role: 'user',
    });
    await insertUser(client, {
      id: 'elder-2',
      email: 'elder@example.test',
      name: 'Elder Two',
      role: 'user',
    });
    await insertUser(client, {
      id: 'pub-1',
      email: 'publisher@example.test',
      name: 'Publisher',
      role: 'user',
    });
    const created = await domain.createCongregation(client, admin, {
      name: 'North Hall',
      slug: 'north-hall',
    });
    for (const [id, userId] of [
      ['m1', 'coord-1'],
      ['m2', 'elder-2'],
      ['m3', 'pub-1'],
    ] as const) {
      await client.execute({
        sql: `INSERT INTO user_tenants (id, user_id, tenant_id, role) VALUES (?, ?, ?, ?)`,
        args: [id, userId, created.id, 'member'],
      });
    }
    return { client, created, domain };
  }

  it('rejects assigning or replacing the coordinator with a non-elder member', async () => {
    const { client, created, domain } = await seed();

    await expect(
      domain.assignCoordinator(client, admin, { tenantId: created.id, userId: 'pub-1' }),
    ).rejects.toThrow(/elder/i);

    await domain.markCongregationElder(client, admin, { tenantId: created.id, userId: 'coord-1' });
    await domain.assignCoordinator(client, admin, { tenantId: created.id, userId: 'coord-1' });

    await expect(
      domain.replaceCoordinator(client, admin, {
        tenantId: created.id,
        successorUserId: 'pub-1',
      }),
    ).rejects.toThrow(/elder/i);

    const coordinators = await client.execute({
      sql: `SELECT user_id FROM user_tenants WHERE tenant_id = ? AND role = 'coordinator'`,
      args: [created.id],
    });
    expect(coordinators.rows).toHaveLength(1);
    expect(coordinators.rows[0]?.user_id).toBe('coord-1');
  });

  it('lets the admin mark an elder and then assign or replace that elder as coordinator', async () => {
    const { client, created, domain } = await seed();
    await domain.markCongregationElder(client, admin, { tenantId: created.id, userId: 'coord-1' });
    await domain.markCongregationElder(client, admin, { tenantId: created.id, userId: 'elder-2' });

    const assigned = await domain.assignCoordinator(client, admin, {
      tenantId: created.id,
      userId: 'coord-1',
    });
    expect(assigned.role).toBe('coordinator');
    expect(assigned.isElder).toBe(true);

    const replaced = await domain.replaceCoordinator(client, admin, {
      tenantId: created.id,
      successorUserId: 'elder-2',
    });
    expect(replaced.userId).toBe('elder-2');
    expect(replaced.isElder).toBe(true);

    const members = await domain.listCongregationMembers(client, admin, { tenantId: created.id });
    expect(members.find((member) => member.userId === 'elder-2')?.isElder).toBe(true);
    expect(members.find((member) => member.userId === 'pub-1')?.isElder).toBe(false);
  });

  it('stores the elder mark when a coordinator invitation is accepted', async () => {
    const { createInvitation, acceptInvitation } = await import(
      '../../src/server/invitations/invitations'
    );
    const { createCongregation } = await import('../../src/server/congregations/congregations');
    const client = await createMigratedClient();
    clients.push(client);
    await insertUser(client, {
      id: 'admin-1',
      email: 'admin@example.test',
      name: 'Global Admin',
      role: 'admin',
    });
    const created = await createCongregation(client, admin, {
      name: 'Invite Hall',
      slug: 'invite-hall',
    });
    const email = createEmailSpy();
    await createInvitation(client, email, {
      actor: admin,
      email: 'invited-elder@example.test',
      tenantId: created.id,
      membershipRole: 'coordinator',
      webAppUrl: 'http://localhost:3000',
    });

    const accepted = await acceptInvitation(client, {
      token: tokenFromEmail(email),
      name: 'Invited Elder',
      password: 'invite-pass-1',
    });
    expect(accepted.membershipRole).toBe('coordinator');

    const membership = await client.execute({
      sql: `SELECT role, is_elder FROM user_tenants WHERE user_id = ?`,
      args: [accepted.userId],
    });
    expect(membership.rows[0]?.role).toBe('coordinator');
    expect(Number(membership.rows[0]?.is_elder)).toBe(1);
  });
});
