import { createClient, type Client } from '@libsql/client';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import type { Env } from '../../src/server/env';
import { createD1FromLibsql } from '../auth/d1-from-libsql';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');

const workerEnv = vi.hoisted(() => ({
  ENVIRONMENT: 'development',
  WEB_APP_URL: 'http://localhost:3000',
  AUTH_SECRET: 'start-worker-secret-at-least-32-chars',
  EMAIL: { send: async () => ({ messageId: 'test-message' }) },
  DB: {} as Env['DB'],
  CACHE: {} as Env['CACHE'],
  STORAGE: {} as Env['STORAGE'],
}));

vi.mock('cloudflare:workers', () => ({
  env: workerEnv,
}));

vi.mock('@tanstack/react-start/server', () => ({
  getRequest: () => new Request('http://localhost:3000/_serverFn/publishers'),
  getRequestHeaders: () => ({}),
}));

const getSession = vi.fn();
vi.mock('../../src/server/auth/better-auth', () => ({
  getStartAuth: vi.fn(() => ({
    api: { getSession },
  })),
}));

function createStartEnv(): Env {
  return {
    DB: workerEnv.DB,
    CACHE: workerEnv.CACHE,
    STORAGE: workerEnv.STORAGE,
    ENVIRONMENT: 'development',
    EMAIL: workerEnv.EMAIL,
    AUTH_SECRET: workerEnv.AUTH_SECRET,
    WEB_APP_URL: workerEnv.WEB_APP_URL,
  };
}

async function applyMigrations(client: Client): Promise<void> {
  const files = readdirSync(join(repoRoot, 'migrations'))
    .filter((name) => name.endsWith('.sql'))
    .sort();
  for (const file of files) {
    await client.executeMultiple(readFileSync(join(repoRoot, 'migrations', file), 'utf8'));
  }
}

async function tenantId(client: Client, slug: string): Promise<string> {
  const rows = await client.execute({
    sql: 'SELECT id FROM tenants WHERE slug = ?',
    args: [slug],
  });
  const id = rows.rows[0]?.id;
  if (!id) {
    throw new Error(`Seed tenant ${slug} is required`);
  }
  return String(id);
}

async function seedCoordinator(client: Client, acme: string): Promise<void> {
  const now = Math.floor(Date.now() / 1000);
  await client.execute({
    sql: `INSERT INTO user (id, name, email, email_verified, role, banned, created_at, updated_at)
          VALUES (?, ?, ?, 1, ?, 0, ?, ?)`,
    args: ['coord-acme', 'Acme Coordinator', 'coord.acme@example.test', 'user', now, now],
  });
  await client.execute({
    sql: `INSERT INTO user (id, name, email, email_verified, role, banned, created_at, updated_at)
          VALUES (?, ?, ?, 1, ?, 0, ?, ?)`,
    args: ['member-acme', 'Acme Publisher', 'member.acme@example.test', 'user', now, now],
  });
  await client.execute({
    sql: `INSERT INTO user_tenants (id, user_id, tenant_id, role, is_elder) VALUES (?, ?, ?, ?, ?)`,
    args: [crypto.randomUUID(), 'coord-acme', acme, 'coordinator', 1],
  });
  await client.execute({
    sql: `INSERT INTO user_tenants (id, user_id, tenant_id, role, is_elder) VALUES (?, ?, ?, ?, ?)`,
    args: [crypto.randomUUID(), 'member-acme', acme, 'member', 0],
  });
}

describe('publishers server coverage', () => {
  const clients: Client[] = [];

  beforeEach(() => {
    getSession.mockReset();
  });

  afterEach(() => {
    while (clients.length > 0) {
      clients.pop()?.close();
    }
  });

  it('runs publisher handlers, the D1 client, and the Start server functions', async () => {
    const client = createClient({ url: ':memory:' });
    clients.push(client);
    await applyMigrations(client);
    const acme = await tenantId(client, 'acme');
    await seedCoordinator(client, acme);
    workerEnv.DB = createD1FromLibsql(client);

    const handlers = await import('../../src/functions/publishers.server');
    const actor = { id: 'coord-acme', role: 'user', banned: false };
    const env = createStartEnv();

    const created = (await handlers.createPublisherHandler(env, actor, {
      tenantId: acme,
      displayName: 'Fake Coverage Publisher',
      email: 'fake.coverage@example.test',
    })) as { publisher: { id: string } };
    expect(created.publisher.id).toBeTruthy();

    const listed = (await handlers.listPublishersHandler(env, actor, { tenantId: acme })) as {
      publishers: Array<{ displayName: string }>;
    };
    expect(listed.publishers.map((row) => row.displayName)).toContain('Fake Coverage Publisher');

    const updated = (await handlers.updatePublisherHandler(env, actor, {
      tenantId: acme,
      id: created.publisher.id,
      notes: 'Coverage notes',
    })) as { publisher: { notes: string | null } };
    expect(updated.publisher.notes).toBe('Coverage notes');

    const logins = (await handlers.listPublisherLoginsHandler(env, actor, { tenantId: acme })) as {
      logins: Array<{ userId: string }>;
    };
    expect(logins.logins.map((login) => login.userId)).toContain('member-acme');

    const linked = (await handlers.linkPublisherLoginHandler(env, actor, {
      tenantId: acme,
      publisherId: created.publisher.id,
      userId: 'member-acme',
    })) as { publisher: { linkedUserId: string | null } };
    expect(linked.publisher.linkedUserId).toBe('member-acme');

    const unlinked = (await handlers.unlinkPublisherLoginHandler(env, actor, {
      tenantId: acme,
      publisherId: created.publisher.id,
    })) as { publisher: { linkedUserId: string | null } };
    expect(unlinked.publisher.linkedUserId).toBeNull();

    const inactivated = (await handlers.markPublisherInactiveHandler(env, actor, {
      tenantId: acme,
      id: created.publisher.id,
    })) as { publisher: { status: string } };
    expect(inactivated.publisher.status).toBe('inactive');

    const { createD1PublisherClient } = await import('../../src/server/publishers/sql');
    const prepared = {
      bind: vi.fn(function bind(this: unknown) {
        return this;
      }),
      all: vi.fn(async () => ({ results: [{ id: 'acme' }] })),
    };
    const db = {
      prepare: vi.fn(() => prepared),
      batch: vi.fn(async () => []),
    };
    const sql = createD1PublisherClient(db as never);
    await expect(sql.execute('SELECT 1')).resolves.toEqual({ rows: [{ id: 'acme' }] });
    await expect(
      sql.execute({ sql: 'SELECT id FROM tenants WHERE id = ?', args: ['acme'] }),
    ).resolves.toEqual({ rows: [{ id: 'acme' }] });
    await expect(sql.execute({ sql: 'SELECT 1' })).resolves.toEqual({ rows: [{ id: 'acme' }] });
    prepared.all.mockResolvedValueOnce({ results: undefined });
    await expect(sql.execute('SELECT 1')).resolves.toEqual({ rows: [] });
    prepared.all.mockResolvedValueOnce({ results: undefined });
    await expect(sql.execute({ sql: 'SELECT 1' })).resolves.toEqual({ rows: [] });
    await sql.batch?.([
      'SELECT 1',
      { sql: 'SELECT id FROM tenants WHERE id = ?', args: ['acme'] },
      { sql: 'SELECT 1' },
    ]);
    expect(db.batch).toHaveBeenCalled();

    const fns = await import('../../src/functions/publishers');
    expect(fns.listPublishersFn).toBeDefined();
    expect(fns.createPublisherFn).toBeDefined();
    expect(fns.updatePublisherFn).toBeDefined();
    expect(fns.markPublisherInactiveFn).toBeDefined();
    expect(fns.linkPublisherLoginFn).toBeDefined();
    expect(fns.unlinkPublisherLoginFn).toBeDefined();
    expect(fns.listPublisherLoginsFn).toBeDefined();
  });

  it('runs publisher middleware, auth success, and publishers schema defaults', async () => {
    getSession.mockResolvedValue({
      user: { id: 'coord-acme', role: 'user', banned: false },
    });
    const { requirePublisherActor } = await import('../../src/functions/publishers-auth');
    await expect(
      requirePublisherActor(createStartEnv(), new Request('http://localhost:3000/_serverFn/publishers')),
    ).resolves.toEqual({ id: 'coord-acme', role: 'user', banned: false });

    getSession.mockResolvedValue({
      user: { id: 'coord-acme', banned: false },
    });
    await expect(
      requirePublisherActor(createStartEnv(), new Request('http://localhost:3000/_serverFn/publishers')),
    ).resolves.toEqual({ id: 'coord-acme', role: null, banned: false });

    getSession.mockResolvedValue({
      user: { id: 'coord-acme', role: 'user', banned: false },
    });
    const { publisherMiddleware } = await import('../../src/functions/middleware');
    const next = vi.fn(async (input: unknown) => input);
    await expect(
      publisherMiddleware.options.server({
        next,
        context: {},
      } as never),
    ).resolves.toEqual({
      context: { actor: { id: 'coord-acme', role: 'user', banned: false } },
    });

    const schema = await import('../../src/server/db/schema');
    const { getTableConfig } = await import('drizzle-orm/sqlite-core');
    expect(schema.publishers).toBeDefined();
    expect(schema.publishersRelations).toBeDefined();
    const publisherTable = getTableConfig(schema.publishers);
    expect(publisherTable.foreignKeys).toHaveLength(2);
    for (const foreignKey of publisherTable.foreignKeys) {
      expect(foreignKey.reference().foreignColumns.length).toBeGreaterThan(0);
    }
    expect(publisherTable.indexes.map((index) => index.config.name)).toContain(
      'idx_publishers_linked_user',
    );
    const idColumn = schema.publishers.id as { defaultFn?: () => string };
    if (typeof idColumn.defaultFn === 'function') {
      expect(idColumn.defaultFn()).toMatch(
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
      );
    }
  });
});
