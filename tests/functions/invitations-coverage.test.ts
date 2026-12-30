import { beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import type { Env } from '../../src/server/env';

vi.mock('cloudflare:workers', () => ({
  env: {
    ENVIRONMENT: 'development',
    WEB_APP_URL: 'http://localhost:3000',
    AUTH_SECRET: 'start-worker-secret-at-least-32-chars',
    EMAIL: { send: async () => ({ messageId: 'test-message' }) },
    DB: {},
    CACHE: {},
    STORAGE: {},
  },
}));

vi.mock('@tanstack/react-start/server', () => ({
  getRequest: () => new Request('http://localhost:3000/_serverFn/invitations'),
  getRequestHeaders: () => ({}),
}));

const getSession = vi.fn();
vi.mock('../../src/server/auth/better-auth', () => ({
  getStartAuth: vi.fn(() => ({
    api: { getSession },
  })),
}));

const createInvitation = vi.fn();
const getInvitationContext = vi.fn();
const previewInvitation = vi.fn();
const acceptInvitation = vi.fn();
const createD1InvitationClient = vi.fn(() => ({ execute: vi.fn() }));
const createEmailServiceFromEnv = vi.fn(() => ({ sendEmail: vi.fn() }));

vi.mock('../../src/server/invitations/invitations', () => ({
  createInvitation: (...args: unknown[]) => createInvitation(...args),
  getInvitationContext: (...args: unknown[]) => getInvitationContext(...args),
  previewInvitation: (...args: unknown[]) => previewInvitation(...args),
  acceptInvitation: (...args: unknown[]) => acceptInvitation(...args),
}));

vi.mock('../../src/server/invitations/sql', async () => {
  const actual = await vi.importActual<typeof import('../../src/server/invitations/sql')>(
    '../../src/server/invitations/sql',
  );
  return {
    ...actual,
    createD1InvitationClient: (...args: unknown[]) => createD1InvitationClient(...args),
  };
});

vi.mock('../../src/server/email/service', () => ({
  createEmailServiceFromEnv: (...args: unknown[]) => createEmailServiceFromEnv(...args),
}));

function createStartEnv(): Env {
  return {
    DB: {} as Env['DB'],
    CACHE: {} as Env['CACHE'],
    STORAGE: {} as Env['STORAGE'],
    ENVIRONMENT: 'development',
    EMAIL: { send: async () => ({ messageId: 'test-message' }) },
    AUTH_SECRET: 'start-worker-secret-at-least-32-chars',
    WEB_APP_URL: 'http://localhost:3000',
  };
}

describe('invitation server coverage', () => {
  beforeEach(() => {
    getSession.mockReset();
    createInvitation.mockReset();
    getInvitationContext.mockReset();
    previewInvitation.mockReset();
    acceptInvitation.mockReset();
    createD1InvitationClient.mockClear();
    createEmailServiceFromEnv.mockClear();
  });

  it('runs invitation handlers and the D1 invitation client', async () => {
    const {
      createInvitationHandler,
      getInvitationContextHandler,
      previewInvitationHandler,
      acceptInvitationHandler,
    } = await import('../../src/functions/invitations.server');
    const actor = { id: 'admin-1', role: 'admin', banned: false };
    createInvitation.mockResolvedValue({ id: 'inv-1', status: 'pending' });
    getInvitationContext.mockResolvedValue({ canInvite: true, tenants: [] });
    previewInvitation.mockResolvedValue({ email: 'new@example.test' });
    acceptInvitation.mockResolvedValue({ userId: 'user-1' });

    await expect(
      createInvitationHandler(createStartEnv(), actor, {
        email: 'new@example.test',
        tenantId: 'acme',
        membershipRole: 'member',
      }),
    ).resolves.toEqual({ invitation: { id: 'inv-1', status: 'pending' } });
    await createInvitationHandler(
      { ...createStartEnv(), WEB_APP_URL: '' },
      actor,
      { email: 'fallback@example.test', tenantId: 'acme' },
    );
    expect(createInvitation).toHaveBeenLastCalledWith(
      expect.anything(),
      expect.anything(),
      expect.objectContaining({ webAppUrl: 'http://localhost:3000' }),
    );
    await expect(getInvitationContextHandler(createStartEnv(), actor)).resolves.toEqual({
      canInvite: true,
      tenants: [],
    });
    await expect(
      previewInvitationHandler(createStartEnv(), { token: 'invite-token' }),
    ).resolves.toEqual({ invitation: { email: 'new@example.test' } });
    await expect(
      acceptInvitationHandler(createStartEnv(), {
        token: 'invite-token',
        name: 'Ada Lovelace',
        password: 'password1',
      }),
    ).resolves.toEqual({ accepted: { userId: 'user-1' } });

    const { createD1InvitationClient: createRealClient } = await vi.importActual<
      typeof import('../../src/server/invitations/sql')
    >('../../src/server/invitations/sql');
    const prepared = {
      bind: vi.fn(function bind(this: unknown) {
        return this;
      }),
      all: vi.fn(async () => ({ results: [{ id: 'acme' }] })),
    };
    const db = {
      prepare: vi.fn(() => prepared),
    };
    const client = createRealClient(db as never);
    await expect(client.execute('SELECT 1')).resolves.toEqual({ rows: [{ id: 'acme' }] });
    await expect(
      client.execute({ sql: 'SELECT id FROM tenants WHERE id = ?', args: ['acme'] }),
    ).resolves.toEqual({ rows: [{ id: 'acme' }] });
    await expect(client.execute({ sql: 'SELECT 1' })).resolves.toEqual({ rows: [{ id: 'acme' }] });
    prepared.all.mockResolvedValueOnce({ results: undefined });
    await expect(client.execute('SELECT 1')).resolves.toEqual({ rows: [] });
  });

  it('runs invitation middleware and invitation schema defaults', async () => {
    getSession.mockResolvedValue({
      user: { id: 'admin-1', role: 'admin', banned: false },
    });
    const { invitationMiddleware } = await import('../../src/functions/middleware');
    const next = vi.fn(async (input: unknown) => input);
    await expect(
      invitationMiddleware.options.server({
        next,
        context: {},
      } as never),
    ).resolves.toEqual({
      context: { actor: { id: 'admin-1', role: 'admin', banned: false } },
    });

    const schema = await import('../../src/server/db/schema');
    const { getTableConfig } = await import('drizzle-orm/sqlite-core');
    expect(schema.invitations).toBeDefined();
    expect(schema.invitationsRelations).toBeDefined();
    expect(schema.userTenants).toBeDefined();
    const invitationTable = getTableConfig(schema.invitations);
    expect(invitationTable.foreignKeys).toHaveLength(2);
    for (const foreignKey of invitationTable.foreignKeys) {
      expect(foreignKey.reference().foreignColumns.length).toBeGreaterThan(0);
    }
    const membershipTable = getTableConfig(schema.userTenants);
    expect(membershipTable.indexes.map((index) => index.config.name)).toContain(
      'idx_user_tenants_one_congregation',
    );
    for (const foreignKey of membershipTable.foreignKeys) {
      expect(foreignKey.reference().foreignColumns.length).toBeGreaterThan(0);
    }
    const idColumn = schema.invitations.id as { defaultFn?: () => string };
    if (typeof idColumn.defaultFn === 'function') {
      expect(idColumn.defaultFn()).toMatch(
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
      );
    }
  });

  it('exposes invitation server functions', async () => {
    const invitations = await import('../../src/functions/invitations');
    expect(invitations.createInvitationFn).toBeDefined();
    expect(invitations.getInvitationContextFn).toBeDefined();
    expect(invitations.previewInvitationFn).toBeDefined();
    expect(invitations.acceptInvitationFn).toBeDefined();
  });
});
