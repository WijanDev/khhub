// @vitest-environment jsdom
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vite-plus/test';

const createCongregationFn = vi.fn();
const updateCongregationFn = vi.fn();
const archiveCongregationFn = vi.fn();
const activateCongregationFn = vi.fn();
const assignCoordinatorFn = vi.fn();
const replaceCoordinatorFn = vi.fn();
const listCongregationMembersFn = vi.fn();
const markCongregationElderFn = vi.fn();
const getCongregationAccessFn = vi.fn();
const invalidateQueries = vi.fn();

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
    i18n: { language: 'es' },
  }),
  initReactI18next: { type: '3rdParty', init: vi.fn() },
}));

vi.mock('@tanstack/react-router', async () => {
  const React = await import('react');
  return {
    Link: ({ to, children, ...props }: { to: string; children: React.ReactNode }) =>
      React.createElement('a', { href: to, ...props }, children),
  };
});

vi.mock('@tanstack/react-query', () => ({
  useQueryClient: () => ({ invalidateQueries }),
}));

vi.mock('@/shared/infrastructure/lib/auth-client', () => ({
  useSession: () => ({ data: { user: { id: 'admin-1', role: 'admin' } }, isPending: false }),
}));

vi.mock('@/shared/infrastructure/lib/queries/tenants', () => ({
  useTenantsSuspense: () => ({
    data: {
      tenants: [
        {
          id: 't1',
          name: 'North Congregation',
          slug: 'north-congregation',
          status: 'inactive',
          createdAt: '2026-12-30',
        },
      ],
    },
  }),
  tenantKeys: { list: () => ['tenants', 'list'] },
}));

vi.mock('@/functions/congregations', () => ({
  createCongregationFn: (...args: unknown[]) => createCongregationFn(...args),
  updateCongregationFn: (...args: unknown[]) => updateCongregationFn(...args),
  archiveCongregationFn: (...args: unknown[]) => archiveCongregationFn(...args),
  activateCongregationFn: (...args: unknown[]) => activateCongregationFn(...args),
  assignCoordinatorFn: (...args: unknown[]) => assignCoordinatorFn(...args),
  replaceCoordinatorFn: (...args: unknown[]) => replaceCoordinatorFn(...args),
  listCongregationMembersFn: (...args: unknown[]) => listCongregationMembersFn(...args),
  listOwnCongregationMembersFn: (...args: unknown[]) => listCongregationMembersFn(...args),
  markCongregationElderFn: (...args: unknown[]) => markCongregationElderFn(...args),
  getCongregationAccessFn: (...args: unknown[]) => getCongregationAccessFn(...args),
}));

const waitingAccess = {
  kind: 'waiting',
  registrationComplete: true,
  congregationActive: false,
  isCoordinator: true,
  tenant: { id: 't1', name: 'North Congregation', status: 'inactive' },
};

describe('congregation admin UI coverage', () => {
  beforeEach(() => {
    createCongregationFn.mockReset().mockResolvedValue({});
    updateCongregationFn.mockReset().mockResolvedValue({});
    archiveCongregationFn.mockReset().mockResolvedValue({});
    activateCongregationFn.mockReset().mockResolvedValue({});
    assignCoordinatorFn.mockReset().mockResolvedValue({});
    replaceCoordinatorFn.mockReset().mockResolvedValue({});
    markCongregationElderFn.mockReset().mockResolvedValue({});
    invalidateQueries.mockReset().mockResolvedValue(undefined);
    listCongregationMembersFn.mockReset().mockResolvedValue({
      members: [
        { userId: 'u1', name: 'Elder One', email: 'one@example.test', role: 'member', isElder: true },
        { userId: 'u2', name: 'Elder Two', email: 'two@example.test', role: 'member', isElder: true },
      ],
    });
    getCongregationAccessFn.mockReset().mockResolvedValue({
      kind: 'none',
      registrationComplete: false,
      congregationActive: false,
      isCoordinator: false,
      tenant: null,
    });
    vi.spyOn(window, 'confirm').mockReturnValue(true);
  });

  it('creates, edits, archives, assigns, and activates a congregation', async () => {
    const user = userEvent.setup();
    const { TenantsListPage } = await import('@/features/tenants/presentation/pages/tenants');
    render(<TenantsListPage />);

    await user.type(screen.getByLabelText('app.tenants.name'), 'South Hall');
    await user.type(screen.getByLabelText('app.tenants.slug'), 'south-hall');
    await user.click(screen.getByRole('button', { name: 'app.tenants.create' }));
    await waitFor(() => expect(createCongregationFn).toHaveBeenCalled());

    await user.click(screen.getByRole('button', { name: 'app.tenants.edit' }));
    const editInput = screen.getByDisplayValue('North Congregation');
    await user.clear(editInput);
    await user.type(editInput, 'North Hall');
    await user.click(screen.getByRole('button', { name: 'common.save' }));
    await waitFor(() => expect(updateCongregationFn).toHaveBeenCalled());

    await waitFor(() => expect(listCongregationMembersFn).toHaveBeenCalled());
    await user.click(screen.getByRole('button', { name: 'app.tenants.assignCoordinator' }));
    await waitFor(() => expect(assignCoordinatorFn).toHaveBeenCalled());

    listCongregationMembersFn.mockResolvedValue({
      members: [
        { userId: 'u1', name: 'Elder One', email: 'one@example.test', role: 'coordinator', isElder: true },
        { userId: 'u2', name: 'Elder Two', email: 'two@example.test', role: 'member', isElder: true },
      ],
    });
    await user.click(screen.getByRole('button', { name: 'app.tenants.archive' }));
    await waitFor(() => expect(archiveCongregationFn).toHaveBeenCalled());
  });

  it('replaces the coordinator, activates when needed, and shows save errors', async () => {
    const user = userEvent.setup();
    listCongregationMembersFn.mockResolvedValue({
      members: [
        { userId: 'u1', name: 'Elder One', email: 'one@example.test', role: 'coordinator', isElder: true },
        { userId: 'u2', name: 'Elder Two', email: 'two@example.test', role: 'member', isElder: true },
      ],
    });
    const { TenantsListPage } = await import('@/features/tenants/presentation/pages/tenants');
    const first = render(<TenantsListPage />);
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'app.tenants.replaceCoordinator' })).toBeDefined(),
    );
    await user.click(screen.getByRole('button', { name: 'app.tenants.replaceCoordinator' }));
    await waitFor(() => expect(replaceCoordinatorFn).toHaveBeenCalled());
    await user.click(screen.getByRole('button', { name: 'app.tenants.activateIfNeeded' }));
    await waitFor(() => expect(activateCongregationFn).toHaveBeenCalled());
    first.unmount();

    createCongregationFn.mockRejectedValueOnce(new Error('create failed'));
    render(<TenantsListPage />);
    await user.type(screen.getByLabelText('app.tenants.name'), 'South Hall');
    await user.type(screen.getByLabelText('app.tenants.slug'), 'south-hall');
    await user.click(screen.getByRole('button', { name: 'app.tenants.create' }));
    expect(await screen.findByText('create failed')).toBeDefined();
  });

  it('covers waiting, coordinator activation, and load failure states', async () => {
    const user = userEvent.setup();
    const { CongregationAccessPage } = await import(
      '@/features/congregations/presentation/pages/congregation-access'
    );

    getCongregationAccessFn.mockRejectedValue(new Error('load failed'));
    const failed = render(<CongregationAccessPage />);
    expect(await screen.findByText('load failed')).toBeDefined();
    failed.unmount();

    getCongregationAccessFn.mockResolvedValue(waitingAccess);
    activateCongregationFn.mockImplementation(async () => {
      getCongregationAccessFn.mockResolvedValue({
        kind: 'active',
        registrationComplete: true,
        congregationActive: true,
        isCoordinator: true,
        tenant: { id: 't1', name: 'North Congregation', status: 'active' },
      });
      return {};
    });
    render(<CongregationAccessPage />);
    await user.click(await screen.findByRole('button', { name: 'app.congregation.activate' }));
    await waitFor(() => expect(activateCongregationFn).toHaveBeenCalled());
    expect(await screen.findByText('app.congregation.activeDescription')).toBeDefined();
  });

  it('covers remaining congregation access kinds and activation errors', async () => {
    const user = userEvent.setup();
    const { CongregationAccessPage } = await import(
      '@/features/congregations/presentation/pages/congregation-access'
    );

    getCongregationAccessFn.mockResolvedValue({
      kind: 'none',
      registrationComplete: false,
      congregationActive: false,
      isCoordinator: false,
      tenant: null,
    });
    const none = render(<CongregationAccessPage />);
    expect(await screen.findByText('app.congregation.noneDescription')).toBeDefined();
    none.unmount();

    getCongregationAccessFn.mockResolvedValue({
      kind: 'admin',
      registrationComplete: true,
      congregationActive: true,
      isCoordinator: false,
      tenant: null,
    });
    const admin = render(<CongregationAccessPage />);
    expect(await screen.findByText('app.congregation.adminDescription')).toBeDefined();
    admin.unmount();

    getCongregationAccessFn.mockResolvedValue({
      kind: 'archived',
      registrationComplete: true,
      congregationActive: false,
      isCoordinator: false,
      tenant: { id: 't1', name: 'North Congregation', status: 'archived' },
    });
    const archived = render(<CongregationAccessPage />);
    expect(await screen.findByText('app.congregation.archivedDescription')).toBeDefined();
    archived.unmount();

    getCongregationAccessFn.mockResolvedValue(waitingAccess);
    activateCongregationFn.mockRejectedValue(new Error('activate failed'));
    render(<CongregationAccessPage />);
    await user.click(await screen.findByRole('button', { name: 'app.congregation.activate' }));
    expect(await screen.findByText('activate failed')).toBeDefined();
  });

  it('lets the current coordinator replace the coordinator from the congregation page', async () => {
    const user = userEvent.setup();
    const { CongregationAccessPage } = await import(
      '@/features/congregations/presentation/pages/congregation-access'
    );
    getCongregationAccessFn.mockResolvedValue({
      kind: 'active',
      registrationComplete: true,
      congregationActive: true,
      isCoordinator: true,
      tenant: { id: 't1', name: 'North Congregation', status: 'active' },
    });
    listCongregationMembersFn.mockResolvedValue({
      members: [
        { userId: 'u1', name: 'Elder One', email: 'one@example.test', role: 'coordinator', isElder: true },
        { userId: 'u2', name: 'Elder Two', email: 'two@example.test', role: 'member', isElder: true },
      ],
    });
    render(<CongregationAccessPage />);
    await user.click(await screen.findByRole('button', { name: 'app.congregation.replaceCoordinator' }));
    await waitFor(() => expect(replaceCoordinatorFn).toHaveBeenCalled());
  });

  it('lets the admin mark a member as elder before assigning the coordinator', async () => {
    const user = userEvent.setup();
    listCongregationMembersFn.mockResolvedValue({
      members: [
        { userId: 'u1', name: 'Publisher One', email: 'one@example.test', role: 'member', isElder: false },
      ],
    });
    const { TenantsListPage } = await import('@/features/tenants/presentation/pages/tenants');
    render(<TenantsListPage />);
    await user.click(await screen.findByRole('button', { name: 'app.tenants.markElder' }));
    await waitFor(() =>
      expect(markCongregationElderFn).toHaveBeenCalledWith({
        data: { tenantId: 't1', userId: 'u1' },
      }),
    );
    expect(screen.queryByRole('button', { name: 'app.tenants.assignCoordinator' })).toBeNull();
  });
});
