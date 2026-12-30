import { createClient, type Client } from '@libsql/client';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vite-plus/test';
import type { EmailService } from '../../src/server/email/domain/types';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');

function readRepoFile(relativePath: string): string {
  return readFileSync(join(repoRoot, relativePath), 'utf8');
}

async function applyMigrations(client: Client): Promise<void> {
  const files = readdirSync(join(repoRoot, 'migrations'))
    .filter((name) => name.endsWith('.sql'))
    .sort();

  for (const file of files) {
    await client.executeMultiple(readRepoFile(join('migrations', file)));
  }
}

async function createMigratedClient(): Promise<Client> {
  const client = createClient({ url: ':memory:' });
  await applyMigrations(client);
  return client;
}

async function insertUser(
  client: Client,
  input: {
    id: string;
    email: string;
    name: string;
    role: 'user' | 'admin';
    banned?: boolean;
  },
): Promise<void> {
  const now = Math.floor(Date.now() / 1000);
  await client.execute({
    sql: `INSERT INTO user (id, name, email, email_verified, role, banned, created_at, updated_at)
          VALUES (?, ?, ?, 1, ?, ?, ?, ?)`,
    args: [input.id, input.name, input.email, input.role, input.banned ? 1 : 0, now, now],
  });
}

async function insertMembership(
  client: Client,
  input: { userId: string; tenantId: string; role: string; isElder?: boolean },
): Promise<void> {
  await client.execute({
    sql: `INSERT INTO user_tenants (id, user_id, tenant_id, role, is_elder) VALUES (?, ?, ?, ?, ?)`,
    args: [
      crypto.randomUUID(),
      input.userId,
      input.tenantId,
      input.role,
      input.isElder ? 1 : 0,
    ],
  });
}

async function tenantBySlug(client: Client, slug: string) {
  const result = await client.execute({
    sql: 'SELECT id, name, slug, status FROM tenants WHERE slug = ? LIMIT 1',
    args: [slug],
  });
  return result.rows[0];
}

async function membershipsForTenant(client: Client, tenantId: string) {
  const result = await client.execute({
    sql: 'SELECT user_id, role FROM user_tenants WHERE tenant_id = ?',
    args: [tenantId],
  });
  return result.rows;
}

function adminActor() {
  return { id: 'admin-1', role: 'admin', banned: false };
}

function createEmailSpy(): EmailService & { sendEmail: ReturnType<typeof vi.fn> } {
  return {
    sendEmail: vi.fn(async () => undefined),
  };
}

describe('global admin congregation module', () => {
  const clients: Client[] = [];

  afterEach(() => {
    while (clients.length > 0) {
      clients.pop()?.close();
    }
  });

  it('lets a global admin create a congregation that stays inactive', async () => {
    const { createCongregation } = await import('../../src/server/congregations/congregations');
    const client = await createMigratedClient();
    clients.push(client);
    await insertUser(client, {
      id: 'admin-1',
      email: 'admin@example.test',
      name: 'Global Admin',
      role: 'admin',
    });

    const created = await createCongregation(client, adminActor(), {
      name: 'North Congregation',
      slug: 'north-congregation',
    });

    expect(created.status).toBe('inactive');
    expect(created.name).toBe('North Congregation');
    const stored = await tenantBySlug(client, 'north-congregation');
    expect(stored?.status).toBe('inactive');
  });

  it('lets a global admin edit congregation data', async () => {
    const { createCongregation, updateCongregation } = await import(
      '../../src/server/congregations/congregations'
    );
    const client = await createMigratedClient();
    clients.push(client);
    await insertUser(client, {
      id: 'admin-1',
      email: 'admin@example.test',
      name: 'Global Admin',
      role: 'admin',
    });
    const created = await createCongregation(client, adminActor(), {
      name: 'North Congregation',
      slug: 'north-congregation',
    });

    const updated = await updateCongregation(client, adminActor(), {
      id: created.id,
      name: 'North Hall',
    });

    expect(updated.name).toBe('North Hall');
    expect(updated.slug).toBe('north-congregation');
  });

  it('archives a congregation without deleting it', async () => {
    const { archiveCongregation, createCongregation } = await import(
      '../../src/server/congregations/congregations'
    );
    const client = await createMigratedClient();
    clients.push(client);
    await insertUser(client, {
      id: 'admin-1',
      email: 'admin@example.test',
      name: 'Global Admin',
      role: 'admin',
    });
    const created = await createCongregation(client, adminActor(), {
      name: 'North Congregation',
      slug: 'north-congregation',
    });

    const archived = await archiveCongregation(client, adminActor(), { id: created.id });

    expect(archived.status).toBe('archived');
    const stored = await tenantBySlug(client, 'north-congregation');
    expect(stored?.id).toBe(created.id);
    expect(stored?.status).toBe('archived');
  });

  it('does not delete a congregation and does not set an archive duration before deletion', async () => {
    const source = readRepoFile('src/server/congregations/congregations.ts');
    const handler = readRepoFile('src/functions/tenants.server.ts');
    expect(source).not.toMatch(/DELETE FROM tenants/i);
    expect(handler).toMatch(/archived, not deleted/i);
    expect(source).not.toMatch(/archiveDuration|daysUntilDelete|deleteAfter/i);
  });

  it('rejects create, edit, archive, and account operations from a non-admin', async () => {
    const {
      archiveCongregation,
      createCongregation,
      updateCongregation,
    } = await import('../../src/server/congregations/congregations');
    const client = await createMigratedClient();
    clients.push(client);
    await insertUser(client, {
      id: 'admin-1',
      email: 'admin@example.test',
      name: 'Global Admin',
      role: 'admin',
    });
    await insertUser(client, {
      id: 'user-1',
      email: 'publisher@example.test',
      name: 'Publisher',
      role: 'user',
    });
    const created = await createCongregation(client, adminActor(), {
      name: 'North Congregation',
      slug: 'north-congregation',
    });
    const publisher = { id: 'user-1', role: 'user', banned: false };

    await expect(
      createCongregation(client, publisher, { name: 'Other Hall', slug: 'other-hall' }),
    ).rejects.toThrow(/Forbidden/);
    await expect(
      updateCongregation(client, publisher, { id: created.id, name: 'Hacked' }),
    ).rejects.toThrow(/Forbidden/);
    await expect(archiveCongregation(client, publisher, { id: created.id })).rejects.toThrow(
      /Forbidden/,
    );
  });

  it('keeps a congregation inactive until a coordinator is assigned and refuses activation without one', async () => {
    const { activateCongregation, createCongregation } = await import(
      '../../src/server/congregations/congregations'
    );
    const client = await createMigratedClient();
    clients.push(client);
    await insertUser(client, {
      id: 'admin-1',
      email: 'admin@example.test',
      name: 'Global Admin',
      role: 'admin',
    });
    const created = await createCongregation(client, adminActor(), {
      name: 'North Congregation',
      slug: 'north-congregation',
    });

    await expect(
      activateCongregation(client, adminActor(), { tenantId: created.id }),
    ).rejects.toThrow(/coordinator/i);
    const stored = await tenantBySlug(client, 'north-congregation');
    expect(stored?.status).toBe('inactive');
  });

  it('lets the assigned coordinator activate the congregation', async () => {
    const { activateCongregation, assignCoordinator, createCongregation } = await import(
      '../../src/server/congregations/congregations'
    );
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
    const created = await createCongregation(client, adminActor(), {
      name: 'North Congregation',
      slug: 'north-congregation',
    });
    await insertMembership(client, {
      userId: 'coord-1',
      tenantId: created.id,
      role: 'member',
      isElder: true,
    });
    await assignCoordinator(client, adminActor(), {
      tenantId: created.id,
      userId: 'coord-1',
    });

    const activated = await activateCongregation(
      client,
      { id: 'coord-1', role: 'user', banned: false },
      { tenantId: created.id },
    );

    expect(activated.status).toBe('active');
  });

  it('lets the admin activate an inactive congregation that already has a coordinator', async () => {
    const { activateCongregation, assignCoordinator, createCongregation } = await import(
      '../../src/server/congregations/congregations'
    );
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
    const created = await createCongregation(client, adminActor(), {
      name: 'North Congregation',
      slug: 'north-congregation',
    });
    await insertMembership(client, {
      userId: 'coord-1',
      tenantId: created.id,
      role: 'member',
      isElder: true,
    });
    await assignCoordinator(client, adminActor(), {
      tenantId: created.id,
      userId: 'coord-1',
    });

    const activated = await activateCongregation(client, adminActor(), { tenantId: created.id });
    expect(activated.status).toBe('active');
  });

  it('shows a publisher that registration is complete and the congregation is not yet active', async () => {
    const { createCongregation, getCongregationAccess } = await import(
      '../../src/server/congregations/congregations'
    );
    const client = await createMigratedClient();
    clients.push(client);
    await insertUser(client, {
      id: 'admin-1',
      email: 'admin@example.test',
      name: 'Global Admin',
      role: 'admin',
    });
    await insertUser(client, {
      id: 'pub-1',
      email: 'publisher@example.test',
      name: 'Publisher',
      role: 'user',
    });
    const created = await createCongregation(client, adminActor(), {
      name: 'North Congregation',
      slug: 'north-congregation',
    });
    await insertMembership(client, {
      userId: 'pub-1',
      tenantId: created.id,
      role: 'member',
    });

    const access = await getCongregationAccess(client, {
      id: 'pub-1',
      role: 'user',
      banned: false,
    });

    expect(access.kind).toBe('waiting');
    expect(access.registrationComplete).toBe(true);
    expect(access.congregationActive).toBe(false);
    expect(access.isCoordinator).toBe(false);
  });

  it('stores the tenant management role as coordinator and keeps the global admin as admin', async () => {
    const { assignCoordinator, createCongregation } = await import(
      '../../src/server/congregations/congregations'
    );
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
    const created = await createCongregation(client, adminActor(), {
      name: 'North Congregation',
      slug: 'north-congregation',
    });
    await insertMembership(client, {
      userId: 'coord-1',
      tenantId: created.id,
      role: 'member',
      isElder: true,
    });

    await assignCoordinator(client, adminActor(), {
      tenantId: created.id,
      userId: 'coord-1',
    });

    const memberships = await membershipsForTenant(client, created.id);
    expect(memberships).toHaveLength(1);
    expect(memberships[0]?.role).toBe('coordinator');
    const admin = await client.execute({
      sql: 'SELECT role FROM user WHERE id = ?',
      args: ['admin-1'],
    });
    expect(admin.rows[0]?.role).toBe('admin');
    expect(readRepoFile('src/shared/infrastructure/i18n/locales/es.json')).toMatch(
      /"coordinator": "coordinador"/,
    );
  });

  it('keeps exactly one coordinator and replaces the coordinator in the same operation', async () => {
    const { assignCoordinator, createCongregation, replaceCoordinator } = await import(
      '../../src/server/congregations/congregations'
    );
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
    const created = await createCongregation(client, adminActor(), {
      name: 'North Congregation',
      slug: 'north-congregation',
    });
    await insertMembership(client, {
      userId: 'coord-1',
      tenantId: created.id,
      role: 'member',
      isElder: true,
    });
    await insertMembership(client, {
      userId: 'elder-2',
      tenantId: created.id,
      role: 'member',
      isElder: true,
    });
    await assignCoordinator(client, adminActor(), {
      tenantId: created.id,
      userId: 'coord-1',
    });

    await expect(
      assignCoordinator(client, adminActor(), { tenantId: created.id, userId: 'elder-2' }),
    ).rejects.toThrow(/exactly one coordinator/i);

    await replaceCoordinator(client, adminActor(), {
      tenantId: created.id,
      successorUserId: 'elder-2',
    });

    const memberships = await membershipsForTenant(client, created.id);
    const coordinators = memberships.filter((row) => row.role === 'coordinator');
    expect(coordinators).toHaveLength(1);
    expect(coordinators[0]?.user_id).toBe('elder-2');
    expect(memberships.find((row) => row.user_id === 'coord-1')?.role).toBe('member');
  });

  it('rejects a coordinator change from an elder who is not the current coordinator or admin', async () => {
    const { assignCoordinator, createCongregation, replaceCoordinator } = await import(
      '../../src/server/congregations/congregations'
    );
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
    const created = await createCongregation(client, adminActor(), {
      name: 'North Congregation',
      slug: 'north-congregation',
    });
    await insertMembership(client, {
      userId: 'coord-1',
      tenantId: created.id,
      role: 'member',
      isElder: true,
    });
    await insertMembership(client, {
      userId: 'elder-2',
      tenantId: created.id,
      role: 'member',
      isElder: true,
    });
    await assignCoordinator(client, adminActor(), {
      tenantId: created.id,
      userId: 'coord-1',
    });

    await expect(
      replaceCoordinator(
        client,
        { id: 'elder-2', role: 'user', banned: false },
        { tenantId: created.id, successorUserId: 'elder-2' },
      ),
    ).rejects.toThrow(/Forbidden/);
  });

  it('lets the current coordinator assign another member as coordinator', async () => {
    const { assignCoordinator, createCongregation, replaceCoordinator } = await import(
      '../../src/server/congregations/congregations'
    );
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
    const created = await createCongregation(client, adminActor(), {
      name: 'North Congregation',
      slug: 'north-congregation',
    });
    await insertMembership(client, {
      userId: 'coord-1',
      tenantId: created.id,
      role: 'member',
      isElder: true,
    });
    await insertMembership(client, {
      userId: 'elder-2',
      tenantId: created.id,
      role: 'member',
      isElder: true,
    });
    await assignCoordinator(client, adminActor(), {
      tenantId: created.id,
      userId: 'coord-1',
    });

    await replaceCoordinator(
      client,
      { id: 'coord-1', role: 'user', banned: false },
      { tenantId: created.id, successorUserId: 'elder-2' },
    );

    const memberships = await membershipsForTenant(client, created.id);
    expect(memberships.filter((row) => row.role === 'coordinator')).toHaveLength(1);
    expect(memberships.find((row) => row.role === 'coordinator')?.user_id).toBe('elder-2');
  });

  it('keeps one congregation membership per person', async () => {
    const client = await createMigratedClient();
    clients.push(client);
    await insertUser(client, {
      id: 'pub-1',
      email: 'publisher@example.test',
      name: 'Publisher',
      role: 'user',
    });
    const tenants = await client.execute('SELECT id FROM tenants ORDER BY slug');
    await insertMembership(client, {
      userId: 'pub-1',
      tenantId: String(tenants.rows[0]?.id),
      role: 'member',
    });

    await expect(
      insertMembership(client, {
        userId: 'pub-1',
        tenantId: String(tenants.rows[1]?.id),
        role: 'member',
      }),
    ).rejects.toThrow();
  });

  it('lets the admin invite anyone through the existing invitation flow', async () => {
    const { createCongregation } = await import('../../src/server/congregations/congregations');
    const { acceptInvitation, createInvitation } = await import(
      '../../src/server/invitations/invitations'
    );
    const client = await createMigratedClient();
    clients.push(client);
    await insertUser(client, {
      id: 'admin-1',
      email: 'admin@example.test',
      name: 'Global Admin',
      role: 'admin',
    });
    const created = await createCongregation(client, adminActor(), {
      name: 'North Congregation',
      slug: 'north-congregation',
    });
    const email = createEmailSpy();

    await createInvitation(client, email, {
      actor: adminActor(),
      email: 'invitee@example.test',
      tenantId: created.id,
      membershipRole: 'member',
      webAppUrl: 'http://localhost:3000',
    });

    const html = String(email.sendEmail.mock.calls[0]?.[0]?.html ?? '');
    const token = html.match(/token=([A-Za-z0-9_-]+)/)?.[1];
    expect(token).toBeTruthy();

    const accepted = await acceptInvitation(client, {
      token: token!,
      name: 'Invitee Person',
      password: 'password1',
    });

    expect(accepted.tenantId).toBe(created.id);
    expect(accepted.membershipRole).toBe('member');
    const stored = await tenantBySlug(client, 'north-congregation');
    expect(stored?.status).toBe('inactive');
  });

  it('does not build publisher, profile, or responsibility modules', () => {
    expect(readRepoFile('docs/docs.md')).toMatch(/publishers, families, groups/);
    expect(readRepoFile('docs/docs.md')).toMatch(/not implemented/);
    expect(readRepoFile('src/server/db/schema.ts')).not.toMatch(/publishers|responsibilities/);
  });
});
