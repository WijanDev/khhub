// @vitest-environment jsdom
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vite-plus/test';

const useSession = vi.fn(() => ({
  data: { user: { id: 'user-1', name: 'Ada', email: 'ada@example.test', role: 'user' } },
  isPending: false,
}));
const getCurrentTenantFn = vi.fn();
const getCongregationAccessFn = vi.fn();
const updateUser = vi.fn();
const changePassword = vi.fn();
const deleteUser = vi.fn();
const signOut = vi.fn();
const navigate = vi.fn();

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, values?: Record<string, unknown>) =>
      values?.name ? `${key}:${values.name}` : key,
    i18n: { language: 'es' },
  }),
}));

vi.mock('@/shared/infrastructure/i18n', () => ({
  getCurrentLanguage: () => 'es',
  languages: [
    { code: 'es', name: 'Español' },
    { code: 'en', name: 'English' },
    { code: 'ca', name: 'Català' },
  ],
  default: { language: 'es', changeLanguage: vi.fn() },
}));

vi.mock('@tanstack/react-router', async () => {
  const React = await import('react');
  return {
    Link: ({ to, children, ...props }: { to: string; children: React.ReactNode }) =>
      React.createElement('a', { href: to, ...props }, children),
    useNavigate: () => navigate,
  };
});

vi.mock('@/shared/infrastructure/lib/auth-client', () => ({
  useSession: () => useSession(),
  updateUser: (...args: unknown[]) => updateUser(...args),
  changePassword: (...args: unknown[]) => changePassword(...args),
  deleteUser: (...args: unknown[]) => deleteUser(...args),
  signOut: (...args: unknown[]) => signOut(...args),
  linkSocial: vi.fn(),
  listAccounts: vi.fn(async () => ({ data: [] })),
}));

vi.mock('@/functions/social-auth', () => ({
  getSocialAuthConfigFn: vi.fn(async () => ({ google: false })),
}));

vi.mock('@/functions/tenancy', () => ({
  getCurrentTenantFn: (...args: unknown[]) => getCurrentTenantFn(...args),
}));

vi.mock('@/functions/congregations', () => ({
  getCongregationAccessFn: (...args: unknown[]) => getCongregationAccessFn(...args),
}));

vi.mock('@/shared/application/stores/app-store', () => ({
  useAppStore: () => ({
    toggleLanguageSwitcher: vi.fn(),
    settings: { languageSwitcherOpen: false },
  }),
}));

describe('dashboard home screen', () => {
  beforeEach(() => {
    getCurrentTenantFn.mockReset();
    getCongregationAccessFn.mockReset();
    useSession.mockReturnValue({
      data: { user: { id: 'user-1', name: 'Ada', email: 'ada@example.test', role: 'user' } },
      isPending: false,
    });
    getCongregationAccessFn.mockResolvedValue({
      kind: 'active',
      isCoordinator: false,
      tenant: { id: 'north', name: 'North Hall' },
    });
    getCurrentTenantFn.mockResolvedValue({
      tenant: { id: 'north', name: 'North Hall', slug: 'north-hall', status: 'active' },
      membership: { role: 'member' },
    });
  });

  it('does not show placeholder stats, fake activity, or unused quick actions', async () => {
    const { DashboardPage } = await import('@/features/app/presentation/pages/dashboard');
    render(<DashboardPage />);

    await waitFor(() =>
      expect(screen.getByText('app.dashboard.currentCongregation:North Hall')).toBeDefined()
    );
    expect(screen.queryByText('2,543')).toBeNull();
    expect(screen.queryByText('48')).toBeNull();
    expect(screen.queryByText('12,847')).toBeNull();
    expect(screen.queryByText('18.2%')).toBeNull();
    expect(screen.queryByText('alice@example.com')).toBeNull();
    expect(screen.queryByText('app.dashboard.stats.totalUsers')).toBeNull();
    expect(screen.queryByText('app.dashboard.recentActivity.title')).toBeNull();
    expect(screen.queryByText('app.dashboard.quickActions.createTenant')).toBeNull();
    expect(screen.queryByText('app.dashboard.quickActions.viewAnalytics')).toBeNull();
  });

  it('keeps greeting, congregation, waiting card, and a settings link', async () => {
    getCongregationAccessFn.mockResolvedValue({
      kind: 'waiting',
      isCoordinator: false,
      tenant: { id: 'waiting', name: 'Waiting Hall' },
    });
    getCurrentTenantFn.mockResolvedValue({
      tenant: { id: 'waiting', name: 'Waiting Hall', slug: 'waiting-hall', status: 'inactive' },
      membership: { role: 'member' },
    });

    const { DashboardPage } = await import('@/features/app/presentation/pages/dashboard');
    render(<DashboardPage />);

    expect(screen.getByText('app.dashboard.welcome:Ada')).toBeDefined();
    await waitFor(() => expect(screen.getByText('app.congregation.waitingTitle')).toBeDefined());
    expect(screen.getByRole('link', { name: 'app.settings.title' }).getAttribute('href')).toBe(
      '/app/settings'
    );
  });

  it('hides invite for a publisher and shows congregation status', async () => {
    const { DashboardPage } = await import('@/features/app/presentation/pages/dashboard');
    render(<DashboardPage />);

    await waitFor(() =>
      expect(screen.getByRole('link', { name: 'app.congregation.open' }).getAttribute('href')).toBe(
        '/app/congregation'
      )
    );
    expect(screen.queryByRole('link', { name: 'app.dashboard.quickActions.inviteTeam' })).toBeNull();
  });

  it('shows invite for a coordinator', async () => {
    getCongregationAccessFn.mockResolvedValue({
      kind: 'active',
      isCoordinator: true,
      tenant: { id: 'north', name: 'North Hall' },
    });
    getCurrentTenantFn.mockResolvedValue({
      tenant: { id: 'north', name: 'North Hall', slug: 'north-hall', status: 'active' },
      membership: { role: 'coordinator' },
    });

    const { DashboardPage } = await import('@/features/app/presentation/pages/dashboard');
    render(<DashboardPage />);

    await waitFor(() =>
      expect(
        screen.getByRole('link', { name: 'app.dashboard.quickActions.inviteTeam' }).getAttribute('href')
      ).toBe('/app/invitations')
    );
  });

  it('shows admin destinations and invite for a global admin', async () => {
    useSession.mockReturnValue({
      data: { user: { id: 'admin-1', name: 'Admin', email: 'admin@example.test', role: 'admin' } },
      isPending: false,
    });
    getCongregationAccessFn.mockResolvedValue({
      kind: 'admin',
      isCoordinator: false,
      tenant: null,
    });
    getCurrentTenantFn.mockResolvedValue({ tenant: null, membership: null, isAdmin: true });

    const { DashboardPage } = await import('@/features/app/presentation/pages/dashboard');
    render(<DashboardPage />);

    await waitFor(() =>
      expect(screen.getByRole('link', { name: 'app.sidebar.tenants' }).getAttribute('href')).toBe(
        '/app/tenants'
      )
    );
    expect(screen.getByRole('link', { name: 'app.sidebar.users' }).getAttribute('href')).toBe(
      '/app/users'
    );
    expect(
      screen.getByRole('link', { name: 'app.dashboard.quickActions.inviteTeam' }).getAttribute('href')
    ).toBe('/app/invitations');
  });
});

describe('settings account actions', () => {
  beforeEach(() => {
    updateUser.mockReset();
    changePassword.mockReset();
    deleteUser.mockReset();
    signOut.mockReset();
    navigate.mockReset();
    useSession.mockReturnValue({
      data: { user: { id: 'user-1', name: 'Ada', email: 'ada@example.test', role: 'user' } },
      isPending: false,
    });
    updateUser.mockResolvedValue({ data: { status: true }, error: null });
    changePassword.mockResolvedValue({ data: { status: true }, error: null });
    deleteUser.mockResolvedValue({ data: { success: true }, error: null });
    signOut.mockResolvedValue(undefined);
    navigate.mockResolvedValue(undefined);
  });

  it('saves the profile name through Better Auth', async () => {
    const user = userEvent.setup();
    const { SettingsPage } = await import('@/features/settings/presentation/pages/settings');
    render(<SettingsPage />);

    const name = screen.getByLabelText('app.settings.profile.name');
    await user.clear(name);
    await user.type(name, 'Ada Lovelace');
    await user.click(screen.getByRole('button', { name: 'app.settings.profile.save' }));

    await waitFor(() => expect(updateUser).toHaveBeenCalledWith({ name: 'Ada Lovelace' }));
  });

  it('changes the password with current password, new password, and confirmation', async () => {
    const user = userEvent.setup();
    const { SettingsPage } = await import('@/features/settings/presentation/pages/settings');
    render(<SettingsPage />);

    await user.type(screen.getByLabelText('app.settings.security.currentPassword'), 'old-password');
    await user.type(screen.getByLabelText('app.settings.security.newPassword'), 'new-password');
    await user.type(screen.getByLabelText('app.settings.security.confirmPassword'), 'new-password');
    await user.click(screen.getByRole('button', { name: 'app.settings.security.update' }));

    await waitFor(() =>
      expect(changePassword).toHaveBeenCalledWith({
        currentPassword: 'old-password',
        newPassword: 'new-password',
        revokeOtherSessions: true,
      })
    );
  });

  it('does not change the password when confirmation does not match', async () => {
    const user = userEvent.setup();
    const { SettingsPage } = await import('@/features/settings/presentation/pages/settings');
    render(<SettingsPage />);

    await user.type(screen.getByLabelText('app.settings.security.currentPassword'), 'old-password');
    await user.type(screen.getByLabelText('app.settings.security.newPassword'), 'new-password');
    await user.type(screen.getByLabelText('app.settings.security.confirmPassword'), 'other-password');
    await user.click(screen.getByRole('button', { name: 'app.settings.security.update' }));

    expect(changePassword).not.toHaveBeenCalled();
  });

  it('requires confirmation before deleting the signed-in account and then ends the session', async () => {
    const user = userEvent.setup();
    const { SettingsPage } = await import('@/features/settings/presentation/pages/settings');
    render(<SettingsPage />);

    await user.click(screen.getByRole('button', { name: 'app.settings.danger.deleteAccount' }));
    expect(deleteUser).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: 'app.settings.danger.confirmDelete' }));
    await waitFor(() => expect(deleteUser).toHaveBeenCalled());
    await waitFor(() => expect(navigate).toHaveBeenCalledWith({ to: '/auth/signin' }));
  });

  it('translates the language label', async () => {
    const { SettingsPage } = await import('@/features/settings/presentation/pages/settings');
    render(<SettingsPage />);

    expect(screen.getByText('app.settings.profile.language')).toBeDefined();
    expect(screen.queryByText('Language')).toBeNull();
  });

  it('rejects a profile name that is too short', async () => {
    const user = userEvent.setup();
    const { SettingsPage } = await import('@/features/settings/presentation/pages/settings');
    render(<SettingsPage />);

    const name = screen.getByLabelText('app.settings.profile.name');
    await user.clear(name);
    await user.type(name, 'A');
    await user.click(screen.getByRole('button', { name: 'app.settings.profile.save' }));

    expect(updateUser).not.toHaveBeenCalled();
    expect(screen.getByText('validation.name.minLength')).toBeDefined();
  });

  it('shows the Better Auth error when saving the profile fails', async () => {
    updateUser.mockResolvedValue({ data: null, error: { message: 'Name is taken' } });
    const user = userEvent.setup();
    const { SettingsPage } = await import('@/features/settings/presentation/pages/settings');
    render(<SettingsPage />);

    await user.click(screen.getByRole('button', { name: 'app.settings.profile.save' }));

    await waitFor(() => expect(screen.getByText('Name is taken')).toBeDefined());
  });

  it('shows a fallback error when saving the profile throws', async () => {
    updateUser.mockRejectedValue(new Error('network'));
    const user = userEvent.setup();
    const { SettingsPage } = await import('@/features/settings/presentation/pages/settings');
    render(<SettingsPage />);

    await user.click(screen.getByRole('button', { name: 'app.settings.profile.save' }));

    await waitFor(() => expect(screen.getByText('app.settings.profile.saveError')).toBeDefined());
  });

  it('shows the Better Auth error when changing the password fails', async () => {
    changePassword.mockResolvedValue({ data: null, error: { message: 'Current password is wrong' } });
    const user = userEvent.setup();
    const { SettingsPage } = await import('@/features/settings/presentation/pages/settings');
    render(<SettingsPage />);

    await user.type(screen.getByLabelText('app.settings.security.currentPassword'), 'old-password');
    await user.type(screen.getByLabelText('app.settings.security.newPassword'), 'new-password');
    await user.type(screen.getByLabelText('app.settings.security.confirmPassword'), 'new-password');
    await user.click(screen.getByRole('button', { name: 'app.settings.security.update' }));

    await waitFor(() => expect(screen.getByText('Current password is wrong')).toBeDefined());
  });

  it('shows a fallback error when changing the password throws', async () => {
    changePassword.mockRejectedValue(new Error('network'));
    const user = userEvent.setup();
    const { SettingsPage } = await import('@/features/settings/presentation/pages/settings');
    render(<SettingsPage />);

    await user.type(screen.getByLabelText('app.settings.security.currentPassword'), 'old-password');
    await user.type(screen.getByLabelText('app.settings.security.newPassword'), 'new-password');
    await user.type(screen.getByLabelText('app.settings.security.confirmPassword'), 'new-password');
    await user.click(screen.getByRole('button', { name: 'app.settings.security.update' }));

    await waitFor(() => expect(screen.getByText('app.settings.security.updateError')).toBeDefined());
  });

  it('shows the Better Auth error when self-delete is blocked', async () => {
    deleteUser.mockResolvedValue({
      data: null,
      error: { message: 'The last global admin cannot delete their account' },
    });
    const user = userEvent.setup();
    const { SettingsPage } = await import('@/features/settings/presentation/pages/settings');
    render(<SettingsPage />);

    await user.click(screen.getByRole('button', { name: 'app.settings.danger.deleteAccount' }));
    await user.click(screen.getByRole('button', { name: 'app.settings.danger.confirmDelete' }));

    await waitFor(() =>
      expect(screen.getByText('The last global admin cannot delete their account')).toBeDefined()
    );
    expect(navigate).not.toHaveBeenCalled();
  });

  it('shows a fallback error when self-delete throws', async () => {
    deleteUser.mockRejectedValue(new Error('network'));
    const user = userEvent.setup();
    const { SettingsPage } = await import('@/features/settings/presentation/pages/settings');
    render(<SettingsPage />);

    await user.click(screen.getByRole('button', { name: 'app.settings.danger.deleteAccount' }));
    await user.click(screen.getByRole('button', { name: 'app.settings.danger.confirmDelete' }));

    await waitFor(() => expect(screen.getByText('app.settings.danger.deleteError')).toBeDefined());
    expect(navigate).not.toHaveBeenCalled();
  });
});
