// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vite-plus/test';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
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
      activeProps: _activeProps,
      ...props
    }: {
      to: string;
      children: React.ReactNode;
      activeProps?: unknown;
    }) => React.createElement('a', { href: to, ...props }, children),
    Outlet: () => React.createElement('div', { 'data-testid': 'outlet' }, 'Outlet'),
    useLocation: () => ({ pathname: '/' }),
    useNavigate: () => vi.fn(),
    getRouteApi: () => ({
      useLoaderData: () => ({ message: 'Hello from KH Hub!' }),
      useSearch: () => ({ token: '', redirectTo: '/auth/signin' }),
    }),
    createFileRoute: () => (config: unknown) => config,
    redirect: vi.fn(),
  };
});

vi.mock('@/functions/social-auth', () => ({
  getSocialAuthConfigFn: vi.fn(async () => ({ google: false })),
}));

vi.mock('@/functions/session', () => ({
  getSessionFn: vi.fn(async () => null),
}));

vi.mock('@/shared/infrastructure/lib/auth-client', () => ({
  useSession: () => ({ data: null, isPending: false }),
  authClient: { getSession: vi.fn() },
  signIn: { email: vi.fn(), social: vi.fn() },
  signUp: vi.fn(),
  signOut: vi.fn(),
  verifyEmail: vi.fn(),
  resetPassword: vi.fn(),
  requestPasswordReset: vi.fn(),
  updateUser: vi.fn(),
  changePassword: vi.fn(),
  deleteUser: vi.fn(),
}));

vi.mock('@/shared/infrastructure/lib/queries/users', () => ({
  useUsersSuspense: () => ({ data: { users: [] } }),
  userKeys: { list: () => ['users'] },
  useDeleteUser: () => ({ mutateAsync: vi.fn() }),
  useUpdateUser: () => ({ mutateAsync: vi.fn() }),
  prefetchUsers: vi.fn(),
}));

vi.mock('@/shared/infrastructure/lib/queries/tenants', () => ({
  useTenantsSuspense: () => ({ data: { tenants: [] } }),
  tenantKeys: { list: () => ['tenants'] },
}));

vi.mock('@tanstack/react-query', () => ({
  useQueryClient: () => ({ invalidateQueries: vi.fn() }),
}));

describe('KH-024 copied feature pages and layouts', () => {
  it('renders the public home page', async () => {
    const { HomePage } = await import('@/features/public/presentation/pages/home');
    render(<HomePage />);
    expect(screen.getByText('landing.hero.title')).toBeDefined();
  });

  it('renders the about page', async () => {
    const { AboutPage } = await import('@/features/public/presentation/pages/about');
    render(<AboutPage />);
    expect(screen.getByText('about.title')).toBeDefined();
  });

  it('renders the public layout around an outlet', async () => {
    const { PublicLayout } = await import('@/features/public/presentation/ui/public-layout');
    render(<PublicLayout />);
    expect(screen.getByTestId('outlet')).toBeDefined();
  });

  it('renders the auth layout around an outlet', async () => {
    const { AuthLayout } = await import('@/features/auth/presentation/layout');
    render(<AuthLayout />);
    expect(screen.getByTestId('outlet')).toBeDefined();
  });

  it('renders the sign-in page', async () => {
    const { SignInPage } = await import('@/features/auth/presentation/pages/signin');
    render(<SignInPage />);
    expect(screen.getByText('auth.signIn.title')).toBeDefined();
  });
});
