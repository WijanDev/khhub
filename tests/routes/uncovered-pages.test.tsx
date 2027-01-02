// @vitest-environment jsdom
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vite-plus/test';

const navigate = vi.fn();
const signInEmail = vi.fn();
const signUpEmail = vi.fn();
const signOut = vi.fn();
const verifyEmail = vi.fn();
const resetPassword = vi.fn();
const requestPasswordReset = vi.fn();
const sendVerificationEmail = vi.fn();
const useSession = vi.fn(() => ({ data: null, isPending: false }));
const useUsersSuspense = vi.fn(() => ({ data: { users: [] as Array<Record<string, unknown>> } }));
const useTenantsSuspense = vi.fn(() => ({ data: { tenants: [] as Array<Record<string, unknown>> } }));
const mutateAsync = vi.fn();
const purgeCache = vi.fn();
const verifySearch = { token: '', redirectTo: '/auth/signin' };
const resetSearch = { token: '' };

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, values?: Record<string, unknown>) =>
      values?.name ? `${key}:${values.name}` : key,
    i18n: { language: 'es' },
  }),
  initReactI18next: { type: '3rdParty', init: vi.fn() },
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
    Link: ({
      to,
      children,
      ...props
    }: {
      to: string;
      children: React.ReactNode;
    }) => React.createElement('a', { href: to, ...props }, children),
    Outlet: () => React.createElement('div', { 'data-testid': 'outlet' }, 'Outlet'),
    useLocation: () => ({ pathname: '/app/dashboard' }),
    useNavigate: () => navigate,
    getRouteApi: (path: string) => ({
      useSearch: () => (path.includes('reset-password') ? resetSearch : verifySearch),
    }),
    createFileRoute: () => (config: unknown) => config,
    redirect: vi.fn(),
    HeadContent: () => null,
    Scripts: () => null,
  };
});

vi.mock('@/shared/infrastructure/lib/auth-client', () => ({
  useSession: () => useSession(),
  authClient: { getSession: vi.fn() },
  signIn: {
    email: (...args: unknown[]) => signInEmail(...args),
    social: vi.fn(),
  },
  linkSocial: vi.fn(),
  listAccounts: vi.fn(async () => ({ data: [] })),
  signUp: { email: (...args: unknown[]) => signUpEmail(...args) },
  signOut: (...args: unknown[]) => signOut(...args),
  verifyEmail: (...args: unknown[]) => verifyEmail(...args),
  resetPassword: (...args: unknown[]) => resetPassword(...args),
  requestPasswordReset: (...args: unknown[]) => requestPasswordReset(...args),
  sendVerificationEmail: (...args: unknown[]) => sendVerificationEmail(...args),
  updateUser: vi.fn(),
  changePassword: vi.fn(),
  deleteUser: vi.fn(),
}));

vi.mock('@/shared/infrastructure/lib/queries/users', () => ({
  useUsersSuspense: () => useUsersSuspense(),
  userKeys: { list: () => ['users'] },
  useDeleteUser: () => ({ mutateAsync }),
  useUpdateUser: () => ({ mutateAsync }),
  prefetchUsers: vi.fn(),
}));

vi.mock('@/shared/infrastructure/lib/queries/tenants', () => ({
  useTenantsSuspense: () => useTenantsSuspense(),
  tenantKeys: { list: () => ['tenants'] },
}));

vi.mock('@tanstack/react-query', () => ({
  useQueryClient: () => ({ invalidateQueries: vi.fn() }),
}));

vi.mock('@/functions/social-auth', () => ({
  getSocialAuthConfigFn: vi.fn(async () => ({ google: false })),
}));

vi.mock('@/functions/session', () => ({
  getSessionFn: vi.fn(async () => null),
}));

vi.mock('@/functions/cache', () => ({
  purgeCache: (...args: unknown[]) => purgeCache(...args),
}));

vi.mock('@/functions/tenancy', () => ({
  getCurrentTenantFn: vi.fn(async () => ({ tenant: null, membership: null, isAdmin: false })),
}));

vi.mock('@/functions/congregations', () => ({
  createCongregationFn: vi.fn(),
  updateCongregationFn: vi.fn(),
  archiveCongregationFn: vi.fn(),
  activateCongregationFn: vi.fn(),
  assignCoordinatorFn: vi.fn(),
  replaceCoordinatorFn: vi.fn(),
  markCongregationElderFn: vi.fn(),
  listCongregationMembersFn: vi.fn(async () => ({ members: [] })),
  listOwnCongregationMembersFn: vi.fn(async () => ({ members: [] })),
  getCongregationAccessFn: vi.fn(async () => ({ kind: 'none' })),
}));

describe('uncovered auth and app pages', () => {
  beforeEach(() => {
    navigate.mockReset();
    signInEmail.mockReset();
    signUpEmail.mockReset();
    signOut.mockReset();
    verifyEmail.mockReset();
    resetPassword.mockReset();
    requestPasswordReset.mockReset();
    sendVerificationEmail.mockReset();
    mutateAsync.mockReset();
    purgeCache.mockReset();
    useSession.mockReturnValue({ data: null, isPending: false });
    useUsersSuspense.mockReturnValue({ data: { users: [] } });
    useTenantsSuspense.mockReturnValue({ data: { tenants: [] } });
    verifySearch.token = '';
    verifySearch.redirectTo = '/auth/signin';
    resetSearch.token = '';
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    vi.spyOn(window, 'alert').mockImplementation(() => undefined);
  });

  it('covers sign-in success, invalid credentials, and unverified email', async () => {
    const user = userEvent.setup();
    const { SignInPage } = await import('@/features/auth/presentation/pages/signin');
    const view = render(<SignInPage />);

    await user.type(screen.getByLabelText('auth.signIn.email'), 'ada@example.com');
    await user.type(screen.getByLabelText('auth.signIn.password'), 'password1');
    signInEmail.mockResolvedValueOnce({ error: { message: 'invalid' } });
    await user.click(screen.getByRole('button', { name: 'auth.signIn.submit' }));
    expect(await screen.findByText('auth.errors.invalidCredentials')).toBeDefined();

    signInEmail.mockResolvedValueOnce({ error: { message: 'Email not verified' } });
    await user.click(screen.getByRole('button', { name: 'auth.signIn.submit' }));
    expect(await screen.findByText('auth.signUp.success.title')).toBeDefined();

    view.unmount();
    render(<SignInPage />);
    await user.type(screen.getByLabelText('auth.signIn.email'), 'ada@example.com');
    await user.type(screen.getByLabelText('auth.signIn.password'), 'password1');
    signInEmail.mockResolvedValueOnce({});
    await user.click(screen.getByRole('button', { name: 'auth.signIn.submit' }));
    await waitFor(() => expect(navigate).toHaveBeenCalledWith({ to: '/app/dashboard' }));

    signInEmail.mockRejectedValueOnce(new Error('Email verification required'));
    await user.click(screen.getByRole('button', { name: 'auth.signIn.submit' }));
    expect(await screen.findByText('auth.signUp.success.title')).toBeDefined();
  });

  it('shows invite-only copy instead of a public signup form', async () => {
    const { SignUpPage } = await import('@/features/auth/presentation/pages/signup');
    render(<SignUpPage />);

    expect(screen.getByText('auth.signUp.inviteOnlyTitle')).toBeDefined();
    expect(screen.queryByLabelText('auth.signUp.name')).toBeNull();
    expect(signUpEmail).not.toHaveBeenCalled();
  });

  it('covers forgot-password success and retry', async () => {
    const user = userEvent.setup();
    const { ForgotPasswordPage } = await import('@/features/auth/presentation/pages/forgot-password');
    render(<ForgotPasswordPage />);

    await user.type(screen.getByLabelText('auth.forgotPassword.email'), 'ada@example.com');
    requestPasswordReset.mockResolvedValueOnce({ error: { message: 'nope' } });
    await user.click(screen.getByRole('button', { name: 'auth.forgotPassword.submit' }));
    expect(await screen.findByText('nope')).toBeDefined();

    requestPasswordReset.mockResolvedValueOnce({});
    await user.click(screen.getByRole('button', { name: 'auth.forgotPassword.submit' }));
    expect(await screen.findByText('auth.forgotPassword.success.title')).toBeDefined();
    await user.click(screen.getByRole('button', { name: 'auth.forgotPassword.success.tryAnother' }));
    expect(screen.getByLabelText('auth.forgotPassword.email')).toBeDefined();
  });

  it('covers reset-password invalid, success, and missing token submit', async () => {
    const user = userEvent.setup();
    const { ResetPasswordPage } = await import('@/features/auth/presentation/pages/reset-password');
    const invalid = render(<ResetPasswordPage />);
    expect(screen.getByText('auth.resetPassword.invalidLink.title')).toBeDefined();
    invalid.unmount();

    resetSearch.token = 'reset-token';
    render(<ResetPasswordPage />);
    await user.type(screen.getByLabelText('auth.resetPassword.newPassword'), 'password1');
    await user.type(screen.getByLabelText('auth.resetPassword.confirmPassword'), 'password1');
    resetPassword.mockResolvedValueOnce({ error: { message: 'expired' } });
    await user.click(screen.getByRole('button', { name: 'auth.resetPassword.submit' }));
    expect(await screen.findByText('expired')).toBeDefined();

    resetPassword.mockResolvedValueOnce({});
    await user.click(screen.getByRole('button', { name: 'auth.resetPassword.submit' }));
    expect(await screen.findByText('auth.resetPassword.success.title')).toBeDefined();
    await user.click(screen.getByRole('button', { name: 'auth.resetPassword.success.signIn' }));
    expect(navigate).toHaveBeenCalledWith({ to: '/auth/signin' });
  });

  it('covers verify-email missing token, failure, and success', async () => {
    const { VerifyEmailPage } = await import('@/features/auth/presentation/pages/verify-email');
    const missing = render(<VerifyEmailPage />);
    expect(await screen.findByText('auth.verifyEmail.error.title')).toBeDefined();
    missing.unmount();

    verifySearch.token = 'verify-token';
    verifyEmail.mockResolvedValueOnce({ error: { message: 'bad token' } });
    const failed = render(<VerifyEmailPage />);
    expect(await screen.findByText('bad token')).toBeDefined();
    failed.unmount();

    verifyEmail.mockResolvedValueOnce({});
    render(<VerifyEmailPage />);
    expect(await screen.findByText('auth.verifyEmail.success.title')).toBeDefined();
  });

  it('covers users empty and populated lists, refresh, delete, and cache purge', async () => {
    const user = userEvent.setup();
    const { UsersListPage, usersLoader } = await import('@/features/users/presentation/pages/users');
    await usersLoader({ context: { queryClient: undefined } as never });

    const empty = render(<UsersListPage />);
    expect(screen.getByText('app.users.empty')).toBeDefined();
    empty.unmount();

    useUsersSuspense.mockReturnValue({
      data: {
        users: [
          {
            id: 'user-1',
            name: 'Ada',
            email: 'ada@example.com',
            role: 'admin',
            image: null,
            emailVerified: true,
            banned: false,
          },
          {
            id: 'user-2',
            name: 'Grace',
            email: 'grace@example.com',
            role: null,
            image: 'https://example.com/grace.png',
            emailVerified: false,
            banned: true,
          },
        ],
      },
    });
    mutateAsync.mockResolvedValueOnce({});
    purgeCache.mockResolvedValueOnce({});
    render(<UsersListPage />);
    expect(screen.getByText('Ada')).toBeDefined();
    expect(screen.getByText('roles.admin')).toBeDefined();
    expect(screen.getByText('roles.user')).toBeDefined();
    expect(screen.getByText('banned')).toBeDefined();

    await user.click(screen.getByRole('button', { name: 'app.users.ban' }));
    await waitFor(() => expect(mutateAsync).toHaveBeenCalled());
    await user.click(screen.getByRole('button', { name: 'app.users.nameAdmin' }));
    await waitFor(() => expect(mutateAsync).toHaveBeenCalled());

    await user.click(screen.getByTitle('app.users.refresh'));
    const deleteButtons = screen
      .getAllByRole('button')
      .filter((button) => button.className.includes('text-[#7a2e2e]'));
    await user.click(deleteButtons[0]!);
    await waitFor(() => expect(mutateAsync).toHaveBeenCalled());

    await user.click(screen.getByTitle('app.users.purgeCache'));
    await waitFor(() => expect(purgeCache).toHaveBeenCalled());

    vi.spyOn(window, 'confirm').mockReturnValueOnce(false);
    await user.click(deleteButtons[0]!);

    vi.spyOn(window, 'confirm').mockReturnValue(true);
    mutateAsync.mockRejectedValueOnce(new Error('nope'));
    await user.click(deleteButtons[0]!);
    await waitFor(() => expect(window.alert).toHaveBeenCalled());

    vi.spyOn(window, 'confirm').mockReturnValueOnce(false);
    await user.click(screen.getByTitle('app.users.purgeCache'));

    purgeCache.mockRejectedValueOnce(new Error('cache'));
    await user.click(screen.getByTitle('app.users.purgeCache'));
    await waitFor(() => expect(window.alert).toHaveBeenCalledWith('app.users.purgeCacheError'));
  });

  it('covers tenants empty and populated lists', async () => {
    const { TenantsListPage } = await import('@/features/tenants/presentation/pages/tenants');
    const empty = render(<TenantsListPage />);
    expect(screen.getByText('app.tenants.empty')).toBeDefined();
    empty.unmount();

    useTenantsSuspense.mockReturnValue({
      data: {
        tenants: [
          {
            id: 'tenant-1',
            name: 'Acme',
            slug: 'acme',
            status: 'active',
            createdAt: '2026-01-01',
          },
          {
            id: 'tenant-2',
            name: 'Stark',
            slug: 'stark',
            status: 'suspended',
            createdAt: null,
          },
        ],
      },
    });
    render(<TenantsListPage />);
    expect(screen.getByText('Acme')).toBeDefined();
    expect(screen.getByText('app.tenants.status.suspended')).toBeDefined();
  });

  it('covers dashboard, settings, sign out, sidebar, and app layout', async () => {
    const user = userEvent.setup();
    useSession.mockReturnValue({
      data: { user: { name: 'Ada', email: 'ada@example.com' } },
      isPending: false,
    });

    const { DashboardPage } = await import('@/features/app/presentation/pages/dashboard');
    const { SettingsPage } = await import('@/features/settings/presentation/pages/settings');
    const { SignOut } = await import('@/features/app/presentation/ui/signout');
    const { AppSidebar } = await import('@/features/app/presentation/ui/app-sidebar');
    const { AppLayout } = await import('@/features/app/presentation/layout');
    const { UserInfo } = await import('@/features/app/presentation/ui/user-info');
    const { AppNavigation } = await import('@/features/app/presentation/ui/app-navigation');

    render(<DashboardPage />);
    expect(screen.getByText('app.dashboard.title')).toBeDefined();

    render(<SettingsPage />);
    expect(screen.getAllByText('app.settings.title').length).toBeGreaterThan(0);

    signOut.mockResolvedValueOnce(undefined);
    navigate.mockResolvedValueOnce(undefined);
    render(<SignOut />);
    await user.click(screen.getByRole('button', { name: 'nav.signOut' }));
    await waitFor(() => expect(signOut).toHaveBeenCalled());
    await waitFor(() => expect(navigate).toHaveBeenCalledWith({ to: '/' }));

    render(<UserInfo />);
    render(<AppNavigation />);
    render(<AppSidebar />);
    render(<AppLayout />);
    expect(screen.getAllByTestId('outlet').length).toBeGreaterThan(0);
  });

  it('covers pending app layout and root chrome', async () => {
    useSession.mockReturnValue({ data: null, isPending: true });
    const { AppLayout } = await import('@/features/app/presentation/layout');
    const pending = render(<AppLayout />);
    expect(screen.getByText('common.loading')).toBeDefined();
    pending.unmount();

    const { RootDocument, RootChrome, rootHead } = await import('@/shared/presentation/routing/root');
    expect(rootHead().meta.length).toBeGreaterThan(0);
    render(
      <RootDocument>
        <div>child</div>
      </RootDocument>,
    );
    expect(screen.getByText('child')).toBeDefined();
    render(<RootChrome />);
  });

  it('covers language switcher and email verification card', async () => {
    const user = userEvent.setup();
    const { LanguageSwitcher } = await import('@/shared/infrastructure/ui/language-switcher');
    const { EmailVerificationCard } = await import('@/shared/infrastructure/ui/email-verification-card');
    const { useAppStore } = await import('@/shared/application/stores/app-store');

    const switcher = render(<LanguageSwitcher />);
    switcher.unmount();
    const compact = render(<LanguageSwitcher variant="compact" />);
    compact.unmount();
    const { act } = await import('@testing-library/react');
    act(() => {
      useAppStore.getState().setLanguageSwitcherOpen(true);
    });
    const { LanguageSwitcherContent } = await import(
      '@/shared/infrastructure/ui/language-switcher-content'
    );
    const content = render(<LanguageSwitcherContent />);
    await user.click(screen.getByRole('button', { name: /English/ }));
    content.unmount();

    sendVerificationEmail.mockResolvedValueOnce({ error: { message: 'fail' } });
    const failedCard = render(<EmailVerificationCard userEmail="ada@example.com" />);
    await user.click(screen.getByRole('button', { name: 'auth.emailVerification.resend' }));
    expect(await screen.findByText('fail')).toBeDefined();
    failedCard.unmount();

    sendVerificationEmail.mockResolvedValueOnce({});
    render(<EmailVerificationCard userEmail="ada@example.com" />);
    await user.click(screen.getByRole('button', { name: 'auth.emailVerification.resend' }));
    expect(await screen.findByText('auth.emailVerification.resendSuccess')).toBeDefined();
  });

  it('covers remaining form primitives and checkbox', async () => {
    const { Form, FormField, FormItem, FormLabel, FormControl, FormDescription, FormMessage } =
      await import('@/shared/infrastructure/ui/form');
    const { Checkbox } = await import('@/shared/infrastructure/ui/checkbox');
    const { CardAction } = await import('@/shared/infrastructure/ui/card');
    const { Badge } = await import('@/shared/infrastructure/ui/badge');
    const { AuthError } = await import('@/features/auth/presentation/ui/auth-error');
    const { AuthFormSubmit } = await import('@/features/auth/presentation/ui/auth-form-submit');

    const field = {
      name: 'email',
      state: { meta: { isBlurred: true, errors: ['validation.email.invalid'] }, value: '' },
      handleChange: vi.fn(),
      handleBlur: vi.fn(),
    };

    render(
      <Form>
        <FormField field={field as never}>
          <FormLabel>Email</FormLabel>
          <FormControl>
            <input />
          </FormControl>
          <FormDescription>hint</FormDescription>
          <FormMessage />
        </FormField>
        <FormItem>item</FormItem>
      </Form>,
    );
    render(<Checkbox checked />);
    render(<CardAction>action</CardAction>);
    render(
      <Badge asChild>
        <span>badge</span>
      </Badge>,
    );
    render(<AuthError error="broken" />);
    render(<AuthFormSubmit isSubmitting labelKey="submit" submittingLabelKey="saving" />);
    expect(screen.getByText('saving')).toBeDefined();
  });
});
