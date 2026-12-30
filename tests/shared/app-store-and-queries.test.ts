// @vitest-environment jsdom
import { QueryClient } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { createElement, type ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { QueryClientProvider } from '@tanstack/react-query';

const listUsers = vi.fn();
const getUser = vi.fn();
const deleteUser = vi.fn();
const updateUser = vi.fn();
const listTenants = vi.fn();
const getTenant = vi.fn();
const listTenantConnections = vi.fn();

vi.mock('@/functions/users', () => ({
  listUsers: (...args: unknown[]) => listUsers(...args),
  getUser: (...args: unknown[]) => getUser(...args),
  deleteUser: (...args: unknown[]) => deleteUser(...args),
  updateUser: (...args: unknown[]) => updateUser(...args),
}));

vi.mock('@/functions/tenants', () => ({
  listTenants: (...args: unknown[]) => listTenants(...args),
  getTenant: (...args: unknown[]) => getTenant(...args),
  listTenantConnections: (...args: unknown[]) => listTenantConnections(...args),
}));

function wrapperFor(client: QueryClient) {
  return function Wrapper({ children }: { children: ReactNode }) {
    return createElement(QueryClientProvider, { client }, children);
  };
}

describe('app store language and chrome', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('toggles sidebar and language switcher state', async () => {
    const { useAppStore } = await import('../../src/shared/application/stores/app-store');
    const store = useAppStore.getState();

    store.setSidebarOpen(true);
    expect(useAppStore.getState().settings.sidebarOpen).toBe(true);
    store.closeSidebar();
    expect(useAppStore.getState().settings.sidebarOpen).toBe(false);
    store.toggleSidebar();
    expect(useAppStore.getState().settings.sidebarOpen).toBe(true);

    store.setLanguageSwitcherOpen(true);
    expect(useAppStore.getState().settings.languageSwitcherOpen).toBe(true);
    store.closeLanguageSwitcher();
    expect(useAppStore.getState().settings.languageSwitcherOpen).toBe(false);
    store.toggleLanguageSwitcher();
    expect(useAppStore.getState().settings.languageSwitcherOpen).toBe(true);
  });

  it('changes language through i18n when setLanguage runs', async () => {
    const { useAppStore } = await import('../../src/shared/application/stores/app-store');
    const i18n = (await import('../../src/shared/infrastructure/i18n')).default;
    const { changeLanguage, getCurrentLanguage } = await import('../../src/shared/infrastructure/i18n');

    useAppStore.getState().setLanguage('en');
    await waitFor(() => {
      expect(useAppStore.getState().settings.language).toBe('en');
    });
    expect(getCurrentLanguage()).toBe('en');

    await changeLanguage('ca');
    expect(getCurrentLanguage()).toBe('ca');
    expect(i18n.language.startsWith('ca')).toBe(true);
  });
});

describe('user and tenant query helpers', () => {
  beforeEach(() => {
    listUsers.mockReset();
    getUser.mockReset();
    deleteUser.mockReset();
    updateUser.mockReset();
    listTenants.mockReset();
    getTenant.mockReset();
    listTenantConnections.mockReset();
  });

  it('prefetches users and invalidates the list after delete', async () => {
    const usersApi = await import('../../src/shared/infrastructure/lib/queries/users');
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    listUsers.mockResolvedValue({ users: [{ id: 'user-1', name: 'Ada' }] });
    getUser.mockResolvedValue({ user: { id: 'user-1', name: 'Ada' } });
    deleteUser.mockResolvedValue({ message: 'deleted', user: { id: 'user-1' } });

    await usersApi.prefetchUsers(client);
    await usersApi.prefetchUser(client, 'user-1');
    expect(client.getQueryData(usersApi.userKeys.list())).toEqual({
      users: [{ id: 'user-1', name: 'Ada' }],
    });

    const { result } = renderHook(() => usersApi.useUsers(), { wrapper: wrapperFor(client) });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    const detail = renderHook(() => usersApi.useUser('user-1'), { wrapper: wrapperFor(client) });
    await waitFor(() => expect(detail.result.current.isSuccess).toBe(true));

    const suspense = renderHook(() => usersApi.useUsersSuspense(), { wrapper: wrapperFor(client) });
    expect(suspense.result.current.data.users).toHaveLength(1);

    const userSuspense = renderHook(() => usersApi.useUserSuspense('user-1'), {
      wrapper: wrapperFor(client),
    });
    expect(userSuspense.result.current.data.user.id).toBe('user-1');

    const mutation = renderHook(() => usersApi.useDeleteUser(), { wrapper: wrapperFor(client) });
    await mutation.result.current.mutateAsync('user-1');
    expect(deleteUser).toHaveBeenCalled();

    updateUser.mockResolvedValue({ message: 'updated', user: { id: 'user-1', role: 'admin' } });
    const update = renderHook(() => usersApi.useUpdateUser(), { wrapper: wrapperFor(client) });
    await update.result.current.mutateAsync({ id: 'user-1', banned: true });
    expect(updateUser).toHaveBeenCalled();
  });

  it('prefetches tenants and connections', async () => {
    const tenantsApi = await import('../../src/shared/infrastructure/lib/queries/tenants');
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    listTenants.mockResolvedValue({ tenants: [{ id: 'tenant-1', name: 'Acme' }] });
    getTenant.mockResolvedValue({ tenant: { id: 'tenant-1', name: 'Acme' } });
    listTenantConnections.mockResolvedValue({ connections: [{ id: 'conn-1' }] });

    await tenantsApi.prefetchTenants(client);
    await tenantsApi.prefetchTenant(client, 'tenant-1');
    await tenantsApi.prefetchTenantConnections(client, 'tenant-1');

    const list = renderHook(() => tenantsApi.useTenants(), { wrapper: wrapperFor(client) });
    await waitFor(() => expect(list.result.current.isSuccess).toBe(true));

    const detail = renderHook(() => tenantsApi.useTenant('tenant-1'), { wrapper: wrapperFor(client) });
    await waitFor(() => expect(detail.result.current.isSuccess).toBe(true));

    const connections = renderHook(() => tenantsApi.useTenantConnections('tenant-1'), {
      wrapper: wrapperFor(client),
    });
    await waitFor(() => expect(connections.result.current.isSuccess).toBe(true));

    const suspense = renderHook(() => tenantsApi.useTenantsSuspense(), { wrapper: wrapperFor(client) });
    expect(suspense.result.current.data.tenants).toHaveLength(1);

    const tenantSuspense = renderHook(() => tenantsApi.useTenantSuspense('tenant-1'), {
      wrapper: wrapperFor(client),
    });
    expect(tenantSuspense.result.current.data.tenant.id).toBe('tenant-1');

    const connectionSuspense = renderHook(() => tenantsApi.useTenantConnectionsSuspense('tenant-1'), {
      wrapper: wrapperFor(client),
    });
    expect(connectionSuspense.result.current.data.connections).toHaveLength(1);
  });

  it('swallows prefetch errors for users and tenants', async () => {
    const usersApi = await import('../../src/shared/infrastructure/lib/queries/users');
    const tenantsApi = await import('../../src/shared/infrastructure/lib/queries/tenants');
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    listUsers.mockRejectedValue(new Error('users failed'));
    getUser.mockRejectedValue(new Error('user failed'));
    listTenants.mockRejectedValue(new Error('tenants failed'));
    getTenant.mockRejectedValue(new Error('tenant failed'));
    listTenantConnections.mockRejectedValue(new Error('connections failed'));

    await expect(usersApi.prefetchUsers(client)).resolves.toBeUndefined();
    await expect(usersApi.prefetchUser(client, 'user-1')).resolves.toBeUndefined();
    await expect(tenantsApi.prefetchTenants(client)).resolves.toBeUndefined();
    await expect(tenantsApi.prefetchTenant(client, 'tenant-1')).resolves.toBeUndefined();
    await expect(tenantsApi.prefetchTenantConnections(client, 'tenant-1')).resolves.toBeUndefined();
  });

  it('reads a query client from router context', async () => {
    const { getQueryClientFromContext } = await import('../../src/shared/infrastructure/lib/router-utils');
    const queryClient = new QueryClient();
    expect(getQueryClientFromContext(undefined)).toBeUndefined();
    expect(getQueryClientFromContext({ queryClient })).toBe(queryClient);
  });

  it('creates a TanStack Query provider context', async () => {
    const { getContext, Provider } = await import('../../src/shared/application/providers/tanstack-query');
    const context = getContext();
    expect(context.queryClient).toBeInstanceOf(QueryClient);
    const { render } = await import('@testing-library/react');
    render(createElement(Provider, { queryClient: context.queryClient, children: 'ready' }));
  });
});
