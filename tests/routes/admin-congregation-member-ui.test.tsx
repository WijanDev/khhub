// @vitest-environment jsdom
import { render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vite-plus/test';

const useSession = vi.fn(() => ({
  data: { user: { id: 'admin-member', name: 'Admin Member', role: 'admin' } },
  isPending: false,
}));
const getCurrentTenantFn = vi.fn();
const getCongregationAccessFn = vi.fn();

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, values?: Record<string, unknown>) =>
      values?.name ? `${key}:${values.name}` : key,
    i18n: { language: 'es' },
  }),
}));

vi.mock('@tanstack/react-router', async () => {
  const React = await import('react');
  return {
    Link: ({ to, children, ...props }: { to: string; children: React.ReactNode }) =>
      React.createElement('a', { href: to, ...props }, children),
  };
});

vi.mock('@/shared/infrastructure/lib/auth-client', () => ({
  useSession: () => useSession(),
}));

vi.mock('@/shared/application/stores/app-store', () => ({
  useAppStore: () => ({ closeSidebar: vi.fn() }),
}));

vi.mock('@/functions/tenancy', () => ({
  getCurrentTenantFn: (...args: unknown[]) => getCurrentTenantFn(...args),
}));

vi.mock('@/functions/congregations', () => ({
  getCongregationAccessFn: (...args: unknown[]) => getCongregationAccessFn(...args),
  activateCongregationFn: vi.fn(),
  listOwnCongregationMembersFn: vi.fn(async () => ({ members: [] })),
  replaceCoordinatorFn: vi.fn(),
  createCongregationFn: vi.fn(),
  updateCongregationFn: vi.fn(),
  archiveCongregationFn: vi.fn(),
  assignCoordinatorFn: vi.fn(),
  markCongregationElderFn: vi.fn(),
  listCongregationMembersFn: vi.fn(async () => ({
    members: [
      {
        userId: 'admin-member',
        name: 'Admin Member',
        email: 'admin-member@example.test',
        role: 'member',
        isElder: false,
      },
    ],
  })),
}));

vi.mock('@tanstack/react-query', () => ({
  useQueryClient: () => ({ invalidateQueries: vi.fn() }),
}));

vi.mock('@/shared/infrastructure/lib/queries/tenants', () => ({
  useTenantsSuspense: () => ({
    data: {
      tenants: [
        {
          id: 'north',
          name: 'North Hall',
          slug: 'north-hall',
          status: 'active',
          createdAt: '2026-12-30',
        },
      ],
    },
  }),
  tenantKeys: { list: () => ['tenants', 'list'] },
}));

describe('admin congregation member surfaces', () => {
  beforeEach(() => {
    getCurrentTenantFn.mockReset();
    getCongregationAccessFn.mockReset();
    useSession.mockReturnValue({
      data: { user: { id: 'admin-member', name: 'Admin Member', role: 'admin' } },
      isPending: false,
    });
  });

  it('shows the admin congregation on the dashboard and keeps admin destinations', async () => {
    getCongregationAccessFn.mockResolvedValue({
      kind: 'active',
      registrationComplete: true,
      congregationActive: true,
      isCoordinator: false,
      tenant: { id: 'north', name: 'North Hall', status: 'active' },
    });
    getCurrentTenantFn.mockResolvedValue({
      isAdmin: true,
      tenant: { id: 'north', name: 'North Hall', slug: 'north-hall', status: 'active' },
      membership: { tenantId: 'north', role: 'member', isElder: false },
    });

    const { DashboardPage } = await import('@/features/app/presentation/pages/dashboard');
    const { AppNavigation } = await import('@/features/app/presentation/ui/app-navigation');
    render(<DashboardPage />);
    render(<AppNavigation />);

    await waitFor(() =>
      expect(screen.getByText('app.dashboard.currentCongregation:North Hall')).toBeDefined()
    );
    expect(screen.getAllByText('app.sidebar.tenants').length).toBeGreaterThan(0);
    expect(screen.getAllByText('app.sidebar.users').length).toBeGreaterThan(0);
    await waitFor(() => expect(screen.getByText('app.sidebar.congregation')).toBeDefined());
  });

  it('does not show the waiting screen on the dashboard when the admin congregation is inactive', async () => {
    getCongregationAccessFn.mockResolvedValue({
      kind: 'active',
      registrationComplete: true,
      congregationActive: false,
      isCoordinator: false,
      tenant: { id: 'waiting', name: 'Waiting Hall', status: 'inactive' },
    });
    getCurrentTenantFn.mockResolvedValue({
      isAdmin: true,
      tenant: { id: 'waiting', name: 'Waiting Hall', slug: 'waiting-hall', status: 'inactive' },
      membership: { tenantId: 'waiting', role: 'member', isElder: false },
    });

    const { DashboardPage } = await import('@/features/app/presentation/pages/dashboard');
    render(<DashboardPage />);

    await waitFor(() =>
      expect(screen.getByText('app.dashboard.currentCongregation:Waiting Hall')).toBeDefined()
    );
    expect(screen.queryByText('app.congregation.waitingTitle')).toBeNull();
    expect(screen.queryByText('app.congregation.notYetActive')).toBeNull();
  });

  it('opens congregation access as a member instead of the global-admin-only copy', async () => {
    getCongregationAccessFn.mockResolvedValue({
      kind: 'active',
      registrationComplete: true,
      congregationActive: true,
      isCoordinator: false,
      tenant: { id: 'north', name: 'North Hall', status: 'active' },
    });

    const { CongregationAccessPage } =
      await import('@/features/congregations/presentation/pages/congregation-access');
    render(<CongregationAccessPage />);

    expect(await screen.findByText('North Hall')).toBeDefined();
    expect(screen.queryByText('app.congregation.adminDescription')).toBeNull();
    expect(screen.getByText('app.congregation.activeDescription')).toBeDefined();
  });

  it('hides congregation status for an admin with no membership and recovers from a tenant lookup error', async () => {
    getCurrentTenantFn.mockRejectedValueOnce(new Error('tenant lookup failed'));
    const { AppNavigation } = await import('@/features/app/presentation/ui/app-navigation');
    const failed = render(<AppNavigation />);
    expect(screen.getByText('app.sidebar.tenants')).toBeDefined();
    expect(screen.queryByText('app.sidebar.congregation')).toBeNull();
    failed.unmount();

    getCurrentTenantFn.mockResolvedValue({
      isAdmin: true,
      tenant: null,
      membership: null,
    });
    render(<AppNavigation />);
    expect(screen.getByText('app.sidebar.users')).toBeDefined();
    expect(screen.queryByText('app.sidebar.congregation')).toBeNull();
  });

  it('clears dashboard congregation state when there is no session or the lookups fail', async () => {
    useSession.mockReturnValue({ data: null, isPending: false });
    const { DashboardPage } = await import('@/features/app/presentation/pages/dashboard');
    const signedOut = render(<DashboardPage />);
    expect(screen.queryByText(/app.dashboard.currentCongregation/)).toBeNull();
    signedOut.unmount();

    useSession.mockReturnValue({
      data: { user: { id: 'admin-member', name: 'Admin Member', role: 'admin' } },
      isPending: false,
    });
    getCongregationAccessFn.mockRejectedValue(new Error('access failed'));
    getCurrentTenantFn.mockRejectedValue(new Error('tenant failed'));
    render(<DashboardPage />);
    expect(screen.getByText('app.dashboard.title')).toBeDefined();
    expect(screen.queryByText('app.congregation.waitingTitle')).toBeNull();
  });

  it('does not show waiting copy on the congregation page for an inactive admin membership', async () => {
    getCongregationAccessFn.mockResolvedValue({
      kind: 'active',
      registrationComplete: true,
      congregationActive: false,
      isCoordinator: true,
      tenant: { id: 'waiting', name: 'Waiting Hall', status: 'inactive' },
    });

    const { CongregationAccessPage } =
      await import('@/features/congregations/presentation/pages/congregation-access');
    render(<CongregationAccessPage />);

    expect(await screen.findByText('Waiting Hall')).toBeDefined();
    expect(screen.queryByText('app.congregation.waitingTitle')).toBeNull();
    expect(screen.queryByText('app.congregation.registrationComplete')).toBeNull();
    expect(screen.getByRole('button', { name: 'app.congregation.activate' })).toBeDefined();
  });

  it('does not offer the admin a control to mark themselves as elder', async () => {
    const { TenantsListPage } = await import('@/features/tenants/presentation/pages/tenants');
    render(<TenantsListPage />);

    expect(await screen.findByText(/Admin Member/)).toBeDefined();
    expect(screen.queryByRole('button', { name: 'app.tenants.markElder' })).toBeNull();
  });
});
