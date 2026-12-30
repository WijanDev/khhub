import { beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import type { Env } from '../../src/server/env';

vi.mock('cloudflare:workers', () => ({
  env: {
    ENVIRONMENT: 'development',
  },
}));

const createCongregation = vi.fn();
const updateCongregation = vi.fn();
const archiveCongregation = vi.fn();
const activateCongregation = vi.fn();
const assignCoordinator = vi.fn();
const replaceCoordinator = vi.fn();
const markCongregationElder = vi.fn();
const getCongregationAccess = vi.fn();
const listCongregationMembers = vi.fn();
const listAdminCongregations = vi.fn();
const createD1CongregationClient = vi.fn(() => ({ execute: vi.fn() }));
const cacheDelete = vi.fn(async () => undefined);

vi.mock('../../src/server/congregations/congregations', () => ({
  createCongregation: (...args: unknown[]) => createCongregation(...args),
  updateCongregation: (...args: unknown[]) => updateCongregation(...args),
  archiveCongregation: (...args: unknown[]) => archiveCongregation(...args),
  activateCongregation: (...args: unknown[]) => activateCongregation(...args),
  assignCoordinator: (...args: unknown[]) => assignCoordinator(...args),
  replaceCoordinator: (...args: unknown[]) => replaceCoordinator(...args),
  markCongregationElder: (...args: unknown[]) => markCongregationElder(...args),
  getCongregationAccess: (...args: unknown[]) => getCongregationAccess(...args),
  listCongregationMembers: (...args: unknown[]) => listCongregationMembers(...args),
  listAdminCongregations: (...args: unknown[]) => listAdminCongregations(...args),
}));

vi.mock('../../src/server/congregations/sql', async () => {
  const actual = await vi.importActual<typeof import('../../src/server/congregations/sql')>(
    '../../src/server/congregations/sql',
  );
  return {
    ...actual,
    createD1CongregationClient: (...args: unknown[]) => createD1CongregationClient(...args),
  };
});

vi.mock('../../src/server/cache/infrastructure/kv-cache', async () => {
  const actual = await vi.importActual<typeof import('../../src/server/cache/infrastructure/kv-cache')>(
    '../../src/server/cache/infrastructure/kv-cache',
  );
  return {
    ...actual,
    createCacheManager: () => ({ delete: cacheDelete }),
  };
});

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

const admin = { id: 'admin-1', role: 'admin', banned: false };
const congregation = {
  id: 't1',
  name: 'North Congregation',
  slug: 'north-congregation',
  status: 'inactive',
};

describe('congregation server coverage', () => {
  beforeEach(() => {
    createCongregation.mockReset();
    updateCongregation.mockReset();
    archiveCongregation.mockReset();
    activateCongregation.mockReset();
    assignCoordinator.mockReset();
    replaceCoordinator.mockReset();
    markCongregationElder.mockReset();
    getCongregationAccess.mockReset();
    listCongregationMembers.mockReset();
    listAdminCongregations.mockReset();
    createD1CongregationClient.mockClear();
    cacheDelete.mockClear();
  });

  it('runs congregation handlers and invalidates tenant cache', async () => {
    const handlers = await import('../../src/functions/congregations.server');
    listAdminCongregations.mockResolvedValue([congregation]);
    createCongregation.mockResolvedValue(congregation);
    updateCongregation.mockResolvedValue({ ...congregation, name: 'North Hall' });
    archiveCongregation.mockResolvedValue({ ...congregation, status: 'archived' });
    activateCongregation.mockResolvedValue({ ...congregation, status: 'active' });
    assignCoordinator.mockResolvedValue({ userId: 'u1', role: 'coordinator' });
    replaceCoordinator.mockResolvedValue({ userId: 'u2', role: 'coordinator' });
    markCongregationElder.mockResolvedValue({ userId: 'u1', isElder: true });
    getCongregationAccess.mockResolvedValue({ kind: 'waiting' });
    listCongregationMembers.mockResolvedValue([]);

    await expect(handlers.listCongregationsHandler(createStartEnv(), admin)).resolves.toEqual({
      congregations: [congregation],
    });
    await handlers.createCongregationHandler(createStartEnv(), admin, {
      name: 'North Congregation',
      slug: 'north-congregation',
    });
    await handlers.updateCongregationHandler(createStartEnv(), admin, {
      id: 't1',
      name: 'North Hall',
    });
    await handlers.archiveCongregationHandler(createStartEnv(), admin, { id: 't1' });
    await handlers.activateCongregationHandler(createStartEnv(), admin, { tenantId: 't1' });
    await handlers.markCongregationElderHandler(createStartEnv(), admin, {
      tenantId: 't1',
      userId: 'u1',
    });
    await handlers.assignCoordinatorHandler(createStartEnv(), admin, {
      tenantId: 't1',
      userId: 'u1',
    });
    await handlers.replaceCoordinatorHandler(createStartEnv(), admin, {
      tenantId: 't1',
      successorUserId: 'u2',
    });
    await expect(handlers.getCongregationAccessHandler(createStartEnv(), admin)).resolves.toEqual({
      kind: 'waiting',
    });
    await expect(
      handlers.listCongregationMembersHandler(createStartEnv(), admin, { tenantId: 't1' }),
    ).resolves.toEqual({ members: [] });
    expect(cacheDelete).toHaveBeenCalled();
  });

  it('runs the D1 congregation client', async () => {
    const { createD1CongregationClient: createRealClient } = await vi.importActual<
      typeof import('../../src/server/congregations/sql')
    >('../../src/server/congregations/sql');
    const prepared = {
      bind: vi.fn(function bind(this: unknown) {
        return this;
      }),
      all: vi.fn(async () => ({ results: [{ id: 't1' }] })),
    };
    const db = { prepare: vi.fn(() => prepared) };
    const client = createRealClient(db as never);
    await expect(client.execute('SELECT 1')).resolves.toEqual({ rows: [{ id: 't1' }] });
    await expect(
      client.execute({ sql: 'SELECT id FROM tenants WHERE id = ?', args: ['t1'] }),
    ).resolves.toEqual({ rows: [{ id: 't1' }] });
    prepared.all.mockResolvedValueOnce({ results: undefined });
    await expect(client.execute('SELECT 1')).resolves.toEqual({ rows: [] });
  });
});
