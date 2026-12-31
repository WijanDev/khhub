// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vite-plus/test';

const signInEmail = vi.fn();
const signInSocial = vi.fn();
const linkSocial = vi.fn();
const listAccounts = vi.fn();
const getSocialAuthConfigFn = vi.fn();
const useSession = vi.fn(() => ({
  data: { user: { id: 'user-1', name: 'Ada', email: 'ada@example.test', role: 'user' } },
  isPending: false,
}));

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
    i18n: { language: 'es' },
  }),
}));

vi.mock('@tanstack/react-router', async () => {
  const React = await import('react');
  return {
    Link: ({ to, children, ...props }: { to: string; children: React.ReactNode }) =>
      React.createElement('a', { href: to, ...props }, children),
    useNavigate: () => vi.fn(),
    useSearch: () => ({}),
  };
});

vi.mock('@/shared/infrastructure/lib/auth-client', () => ({
  signIn: {
    email: (...args: unknown[]) => signInEmail(...args),
    social: (...args: unknown[]) => signInSocial(...args),
  },
  linkSocial: (...args: unknown[]) => linkSocial(...args),
  listAccounts: (...args: unknown[]) => listAccounts(...args),
  useSession: () => useSession(),
  updateUser: vi.fn(),
  changePassword: vi.fn(),
  deleteUser: vi.fn(),
  signOut: vi.fn(),
}));

vi.mock('@/functions/social-auth', () => ({
  getSocialAuthConfigFn: (...args: unknown[]) => getSocialAuthConfigFn(...args),
}));

vi.mock('@/shared/infrastructure/ui/language-switcher', () => ({
  LanguageSwitcher: () => <div>language-switcher</div>,
}));

describe('social sign-in and linking UI', () => {
  beforeEach(() => {
    signInEmail.mockReset();
    signInSocial.mockReset();
    linkSocial.mockReset();
    listAccounts.mockReset();
    getSocialAuthConfigFn.mockReset();
    getSocialAuthConfigFn.mockResolvedValue({ google: true });
    listAccounts.mockResolvedValue({ data: [{ providerId: 'credential' }] });
  });

  it('offers Google sign-in on the invite-only sign-in page', async () => {
    const { SignInPage } = await import('@/features/auth/presentation/pages/signin');
    render(<SignInPage />);

    expect(await screen.findByRole('button', { name: 'auth.signIn.google' })).toBeDefined();
    expect(screen.getByText('auth.signIn.inviteOnly')).toBeDefined();
  });

  it('starts Google sign-in without creating an account from the sign-in page', async () => {
    const user = userEvent.setup();
    const { SignInPage } = await import('@/features/auth/presentation/pages/signin');
    render(<SignInPage />);

    await user.click(await screen.findByRole('button', { name: 'auth.signIn.google' }));
    expect(signInSocial).toHaveBeenCalledWith(
      expect.objectContaining({
        provider: 'google',
      })
    );
  });

  it('lets a signed-in person start explicit Google linking from settings', async () => {
    const user = userEvent.setup();
    const { SettingsPage } = await import('@/features/settings/presentation/pages/settings');
    render(<SettingsPage />);

    expect(await screen.findByText('app.settings.social.title')).toBeDefined();
    await user.click(screen.getByRole('button', { name: 'app.settings.social.linkGoogle' }));
    expect(linkSocial).toHaveBeenCalledWith(
      expect.objectContaining({
        provider: 'google',
      })
    );
  });
});
