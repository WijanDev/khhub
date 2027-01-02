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

vi.mock('@/shared/infrastructure/lib/auth-client', () => ({
  useSession: () => ({ data: null, isPending: false }),
  authClient: { getSession: vi.fn() },
  signIn: { email: vi.fn(), social: vi.fn() },
  signUp: vi.fn(),
  signOut: vi.fn(),
  verifyEmail: vi.fn(),
  resetPassword: vi.fn(),
  requestPasswordReset: vi.fn(),
  sendVerificationEmail: vi.fn(),
}));

function markupHasCyberpunkChrome(container: HTMLElement): boolean {
  const html = container.innerHTML;
  return /bg-gradient-to-|bg-clip-text|backdrop-blur|animate-ping|blur-\[/.test(html);
}

describe('sober elegant page chrome', () => {
  it('renders public home and about without gradient wordmarks, glass, or ping lights', async () => {
    const { HomePage } = await import('@/features/public/presentation/pages/home');
    const home = render(<HomePage />);
    expect(screen.getByText('landing.hero.title')).toBeDefined();
    expect(markupHasCyberpunkChrome(home.container)).toBe(false);
    home.unmount();

    const { AboutPage } = await import('@/features/public/presentation/pages/about');
    const about = render(<AboutPage />);
    expect(screen.getByText('about.title')).toBeDefined();
    expect(markupHasCyberpunkChrome(about.container)).toBe(false);
  });

  it('renders public and auth chrome without glass blur or gradient wordmarks', async () => {
    const { PublicLayout } = await import('@/features/public/presentation/ui/public-layout');
    const publicLayout = render(<PublicLayout />);
    expect(screen.getByText('KH Hub')).toBeDefined();
    expect(markupHasCyberpunkChrome(publicLayout.container)).toBe(false);
    publicLayout.unmount();

    const { SignInPage } = await import('@/features/auth/presentation/pages/signin');
    const signIn = render(<SignInPage />);
    expect(screen.getByText('auth.signIn.title')).toBeDefined();
    expect(markupHasCyberpunkChrome(signIn.container)).toBe(false);
    signIn.unmount();

    const { SignUpPage } = await import('@/features/auth/presentation/pages/signup');
    const signUp = render(<SignUpPage />);
    expect(markupHasCyberpunkChrome(signUp.container)).toBe(false);
  });

  it('keeps keyboard focus styles on shared buttons and inputs', async () => {
    const { Button } = await import('@/shared/infrastructure/ui/button');
    const { Input } = await import('@/shared/infrastructure/ui/input');
    render(
      <>
        <Button>Save</Button>
        <Input aria-label="Email" />
      </>,
    );

    expect(screen.getByRole('button', { name: 'Save' }).className).toMatch(/focus-visible:ring/);
    expect(screen.getByLabelText('Email').className).toMatch(/focus-visible:ring/);
  });
});
