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
    getSocialAuthConfigFn.mockResolvedValue({ google: true, apple: false });
    listAccounts.mockResolvedValue({ data: [{ providerId: 'credential' }] });
  });

  it('offers Google sign-in on the invite-only sign-in page', async () => {
    const { SignInPage } = await import('@/features/auth/presentation/pages/signin');
    render(<SignInPage />);

    const googleButton = await screen.findByRole('button', { name: 'auth.signIn.google' });
    expect(googleButton.getAttribute('data-size')).toBe('icon');
    expect(googleButton.getAttribute('data-variant')).toBe('outline');
    expect(googleButton.querySelector('svg')).not.toBeNull();
    expect(googleButton.textContent).not.toMatch(
      /auth\.signIn\.google|Continue with Google|Continuar con Google|Continua amb Google/
    );
    expect(screen.queryByText('auth.signIn.google')).toBeNull();
    expect(screen.getByText('auth.signIn.inviteOnly')).toBeDefined();
    expect(screen.getByText('auth.signIn.socialHint')).toBeDefined();
  });

  it('starts Google sign-in without creating an account from the sign-in page', async () => {
    const user = userEvent.setup();
    const { SignInPage } = await import('@/features/auth/presentation/pages/signin');
    render(<SignInPage />);

    const googleButton = await screen.findByRole('button', { name: 'auth.signIn.google' });
    expect(googleButton.querySelector('svg')).not.toBeNull();
    await user.click(googleButton);
    expect(signInSocial).toHaveBeenCalledWith(
      expect.objectContaining({
        provider: 'google',
        callbackURL: '/app/dashboard',
        errorCallbackURL: '/auth/signin',
      })
    );
  });

  it('lets a signed-in person start explicit Google linking from settings', async () => {
    const user = userEvent.setup();
    const { SettingsPage } = await import('@/features/settings/presentation/pages/settings');
    render(<SettingsPage />);

    expect(await screen.findByText('app.settings.social.title')).toBeDefined();
    const googleButton = screen.getByRole('button', { name: 'app.settings.social.linkGoogle' });
    expect(googleButton.textContent).not.toMatch(/Link Google|Vincular Google|Vincula Google/);
    expect(googleButton.querySelector('svg')).not.toBeNull();
    await user.click(googleButton);
    expect(linkSocial).toHaveBeenCalledWith(
      expect.objectContaining({
        provider: 'google',
      })
    );
  });

  it('shows social sign-in errors from the sign-in query string', async () => {
    const { SignInPage } = await import('@/features/auth/presentation/pages/signin');

    window.history.replaceState({}, '', '/auth/signin?error=account_not_linked');
    const notLinked = render(<SignInPage />);
    expect(await screen.findByText('auth.errors.socialNotLinked')).toBeDefined();
    notLinked.unmount();

    window.history.replaceState({}, '', '/auth/signin?error=account%20not%20linked');
    const notLinkedText = render(<SignInPage />);
    expect(await screen.findByText('auth.errors.socialNotLinked')).toBeDefined();
    notLinkedText.unmount();

    window.history.replaceState({}, '', '/auth/signin?error=signup_disabled');
    const signupDisabled = render(<SignInPage />);
    expect(await screen.findByText('auth.errors.socialSignupDisabled')).toBeDefined();
    signupDisabled.unmount();

    window.history.replaceState({}, '', '/auth/signin?error=signup%20disabled');
    const signupDisabledText = render(<SignInPage />);
    expect(await screen.findByText('auth.errors.socialSignupDisabled')).toBeDefined();
    signupDisabledText.unmount();

    window.history.replaceState({}, '', '/auth/signin?error=access_denied');
    render(<SignInPage />);
    expect(await screen.findByText('auth.errors.genericError')).toBeDefined();
    window.history.replaceState({}, '', '/');
  });

  it('hides Google sign-in when social config cannot be loaded', async () => {
    getSocialAuthConfigFn.mockRejectedValue(new Error('config unavailable'));
    const { SignInPage } = await import('@/features/auth/presentation/pages/signin');
    render(<SignInPage />);

    expect(await screen.findByText('auth.signIn.inviteOnly')).toBeDefined();
    expect(screen.queryByRole('button', { name: 'auth.signIn.google' })).toBeNull();
  });

  it('shows Google as linked and hides the link button', async () => {
    listAccounts.mockResolvedValue({ data: [{ providerId: 'google' }] });
    const { SettingsPage } = await import('@/features/settings/presentation/pages/settings');
    render(<SettingsPage />);

    expect(await screen.findByText('app.settings.social.linked')).toBeDefined();
    expect(screen.queryByRole('button', { name: 'app.settings.social.linkGoogle' })).toBeNull();
  });

  it('shows Apple as linked and hides the Apple icon control', async () => {
    getSocialAuthConfigFn.mockResolvedValue({ google: true, apple: true });
    listAccounts.mockResolvedValue({ data: [{ providerId: 'apple' }] });
    const { SettingsPage } = await import('@/features/settings/presentation/pages/settings');
    render(<SettingsPage />);

    expect(await screen.findByText('app.settings.social.appleLinked')).toBeDefined();
    expect(screen.queryByRole('button', { name: 'app.settings.social.linkApple' })).toBeNull();
    expect(screen.getByRole('button', { name: 'app.settings.social.linkGoogle' })).toBeDefined();
  });

  it('keeps linked indications when every configured provider is already linked', async () => {
    getSocialAuthConfigFn.mockResolvedValue({ google: true, apple: true });
    listAccounts.mockResolvedValue({ data: [{ providerId: 'google' }, { providerId: 'apple' }] });
    const { SettingsPage } = await import('@/features/settings/presentation/pages/settings');
    render(<SettingsPage />);

    expect(await screen.findByText('app.settings.social.linked')).toBeDefined();
    expect(screen.getByText('app.settings.social.appleLinked')).toBeDefined();
    expect(screen.queryByRole('button', { name: 'app.settings.social.linkGoogle' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'app.settings.social.linkApple' })).toBeNull();
  });

  it('treats a missing accounts list as unlinked Google', async () => {
    listAccounts.mockResolvedValue({ data: null });
    const { SettingsPage } = await import('@/features/settings/presentation/pages/settings');
    render(<SettingsPage />);

    expect(await screen.findByRole('button', { name: 'app.settings.social.linkGoogle' })).toBeDefined();
  });

  it('hides Google linking when social config or accounts cannot be loaded', async () => {
    getSocialAuthConfigFn.mockRejectedValue(new Error('config unavailable'));
    listAccounts.mockRejectedValue(new Error('accounts unavailable'));
    const { SettingsPage } = await import('@/features/settings/presentation/pages/settings');
    render(<SettingsPage />);

    expect(await screen.findByText('app.settings.profile.title')).toBeDefined();
    expect(screen.queryByText('app.settings.social.title')).toBeNull();
  });

  it('shows the Google linking error returned by the server', async () => {
    const user = userEvent.setup();
    linkSocial.mockResolvedValue({ error: { message: 'unable to link' } });
    const { SettingsPage } = await import('@/features/settings/presentation/pages/settings');
    render(<SettingsPage />);

    await user.click(await screen.findByRole('button', { name: 'app.settings.social.linkGoogle' }));
    expect(await screen.findByText('unable to link')).toBeDefined();
  });

  it('shows the fallback Google linking error when the server omits a message', async () => {
    const user = userEvent.setup();
    linkSocial.mockResolvedValue({ error: {} });
    const { SettingsPage } = await import('@/features/settings/presentation/pages/settings');
    render(<SettingsPage />);

    await user.click(await screen.findByRole('button', { name: 'app.settings.social.linkGoogle' }));
    expect(await screen.findByText('app.settings.social.linkError')).toBeDefined();
  });

  it('hides the Apple link button when Apple secrets are not configured', async () => {
    getSocialAuthConfigFn.mockResolvedValue({ google: true, apple: false });
    const { SettingsPage } = await import('@/features/settings/presentation/pages/settings');
    render(<SettingsPage />);

    expect(await screen.findByRole('button', { name: 'app.settings.social.linkGoogle' })).toBeDefined();
    expect(screen.queryByRole('button', { name: 'app.settings.social.linkApple' })).toBeNull();
  });

  it('hides the Google link button when Google secrets are not configured', async () => {
    getSocialAuthConfigFn.mockResolvedValue({ google: false, apple: true });
    const { SettingsPage } = await import('@/features/settings/presentation/pages/settings');
    render(<SettingsPage />);

    expect(await screen.findByRole('button', { name: 'app.settings.social.linkApple' })).toBeDefined();
    expect(screen.queryByRole('button', { name: 'app.settings.social.linkGoogle' })).toBeNull();
  });

  it('lets a signed-in person start explicit Apple linking from settings', async () => {
    const user = userEvent.setup();
    getSocialAuthConfigFn.mockResolvedValue({ google: false, apple: true });
    const { SettingsPage } = await import('@/features/settings/presentation/pages/settings');
    render(<SettingsPage />);

    const appleButton = await screen.findByRole('button', { name: 'app.settings.social.linkApple' });
    expect(appleButton.textContent).not.toMatch(/Link Apple|Vincular Apple|Vincula Apple/);
    expect(appleButton.querySelector('svg')).not.toBeNull();
    await user.click(appleButton);
    expect(linkSocial).toHaveBeenCalledWith(
      expect.objectContaining({
        provider: 'apple',
      })
    );
  });

  it('places Google and Apple icon controls side by side', async () => {
    getSocialAuthConfigFn.mockResolvedValue({ google: true, apple: true });
    const { SettingsPage } = await import('@/features/settings/presentation/pages/settings');
    render(<SettingsPage />);

    const googleButton = await screen.findByRole('button', { name: 'app.settings.social.linkGoogle' });
    const appleButton = screen.getByRole('button', { name: 'app.settings.social.linkApple' });
    const row = googleButton.parentElement;
    expect(row).toBe(appleButton.parentElement);
    expect(row?.className).toMatch(/flex-row/);
    expect(screen.queryByText('app.settings.social.linkGoogle')).toBeNull();
    expect(screen.queryByText('app.settings.social.linkApple')).toBeNull();
  });

  it('offers Apple sign-in when Apple is configured', async () => {
    getSocialAuthConfigFn.mockResolvedValue({ google: false, apple: true });
    const user = userEvent.setup();
    const { SignInPage } = await import('@/features/auth/presentation/pages/signin');
    render(<SignInPage />);

    const appleButton = await screen.findByRole('button', { name: 'auth.signIn.apple' });
    expect(appleButton.textContent).toMatch(/auth\.signIn\.apple/);
    expect(appleButton.getAttribute('data-size')).not.toBe('icon');
    await user.click(appleButton);
    expect(signInSocial).toHaveBeenCalledWith(
      expect.objectContaining({
        provider: 'apple',
      })
    );
    expect(screen.queryByRole('button', { name: 'auth.signIn.google' })).toBeNull();
  });
});
