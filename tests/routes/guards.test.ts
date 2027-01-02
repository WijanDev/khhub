import { describe, expect, it, vi, beforeEach } from 'vite-plus/test';

const mockGetSessionFn = vi.fn();

vi.mock('@/functions/session', () => ({
  getSessionFn: (...args: unknown[]) => mockGetSessionFn(...args),
}));

vi.mock('@/functions/tenancy', () => ({
  getCurrentTenantFn: vi.fn(async () => ({ tenant: null, membership: null, isAdmin: false })),
}));

vi.mock('@tanstack/react-router', async () => {
  const actual =
    await vi.importActual<typeof import('@tanstack/react-router')>('@tanstack/react-router');
  return {
    ...actual,
    redirect: vi.fn((config: { to: string }) => {
      const error = new Error('Redirect') as Error & { to: string };
      error.to = config.to;
      throw error;
    }),
  };
});

const authPaths = [
  '/auth/signin',
  '/auth/signup',
  '/auth/invite',
  '/auth/forgot-password',
  '/auth/reset-password',
  '/auth/verify-email',
] as const;

describe('KH-86 session UX guards', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('redirects anonymous /app visitors to /auth/signin', async () => {
    mockGetSessionFn.mockResolvedValue(null);
    const { appLoader } = await import('@/features/app/presentation/layout');
    const { redirect } = await import('@tanstack/react-router');

    await expect(appLoader()).rejects.toMatchObject({ to: '/auth/signin' });
    expect(redirect).toHaveBeenCalledWith({ to: '/auth/signin' });
    expect(mockGetSessionFn).toHaveBeenCalled();
  });

  it('returns the session for a signed-in /app visitor', async () => {
    const session = { user: { id: '1', email: 'user@example.com' } };
    mockGetSessionFn.mockResolvedValue(session);
    const { appLoader } = await import('@/features/app/presentation/layout');

    await expect(appLoader()).resolves.toEqual({ session });
    expect(mockGetSessionFn).toHaveBeenCalled();
  });

  it.each(authPaths)(
    'redirects a signed-in visitor away from %s to /app/dashboard',
    async (pathname) => {
      mockGetSessionFn.mockResolvedValue({ user: { id: '1' } });
      const { authLoader } = await import('@/features/auth/presentation/layout');
      const { redirect } = await import('@tanstack/react-router');

      await expect(authLoader({ location: { pathname } })).rejects.toMatchObject({
        to: '/app/dashboard',
      });
      expect(redirect).toHaveBeenCalledWith({ to: '/app/dashboard' });
      expect(mockGetSessionFn).toHaveBeenCalled();
    }
  );

  it.each(authPaths)('lets an anonymous visitor stay on %s', async (pathname) => {
    mockGetSessionFn.mockResolvedValue(null);
    const { authLoader } = await import('@/features/auth/presentation/layout');

    await expect(authLoader({ location: { pathname } })).resolves.toBeUndefined();
    expect(mockGetSessionFn).toHaveBeenCalled();
  });

  it('reads the auth-page session through the server session helper', async () => {
    mockGetSessionFn.mockResolvedValue(null);
    const { authLoader } = await import('@/features/auth/presentation/layout');

    await authLoader({ location: { pathname: '/auth/signin' } });

    expect(mockGetSessionFn).toHaveBeenCalledTimes(1);
  });
});
