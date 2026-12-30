import { describe, expect, it, vi, beforeEach } from 'vite-plus/test';

const mockGetSession = vi.fn();

vi.mock('@/shared/infrastructure/lib/auth-client', () => ({
  authClient: {
    getSession: (...args: unknown[]) => mockGetSession(...args),
  },
}));

vi.mock('@/functions/tenancy', () => ({
  getCurrentTenantFn: vi.fn(async () => ({ tenant: null, membership: null, isAdmin: false })),
}));

vi.mock('@tanstack/react-start/server', () => ({
  getRequestHeaders: () => ({}),
}));

vi.mock('@tanstack/react-router', async () => {
  const actual = await vi.importActual<typeof import('@tanstack/react-router')>(
    '@tanstack/react-router',
  );
  return {
    ...actual,
    redirect: vi.fn((config: { to: string }) => {
      const error = new Error('Redirect') as Error & { to: string };
      error.to = config.to;
      throw error;
    }),
  };
});

describe('KH-024 session UX guards', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('redirects anonymous /app visitors to /auth/signin', async () => {
    mockGetSession.mockResolvedValue({ data: null });
    const { appLoader } = await import('@/features/app/presentation/layout');
    const { redirect } = await import('@tanstack/react-router');

    await expect(appLoader()).rejects.toMatchObject({ to: '/auth/signin' });
    expect(redirect).toHaveBeenCalledWith({ to: '/auth/signin' });
  });

  it('returns the session for a signed-in /app visitor', async () => {
    const session = { user: { id: '1', email: 'user@example.com' } };
    mockGetSession.mockResolvedValue({ data: session });
    const { appLoader } = await import('@/features/app/presentation/layout');

    await expect(appLoader()).resolves.toEqual({ session });
  });

  it('redirects a signed-in visitor away from /auth to /app/dashboard', async () => {
    mockGetSession.mockResolvedValue({ data: { user: { id: '1' } } });
    const { authLoader } = await import('@/features/auth/presentation/layout');
    const { redirect } = await import('@tanstack/react-router');

    await expect(authLoader({ location: { pathname: '/auth/signin' } })).rejects.toMatchObject({
      to: '/app/dashboard',
    });
    expect(redirect).toHaveBeenCalledWith({ to: '/app/dashboard' });
  });

  it('lets a signed-in visitor stay on /auth/invite', async () => {
    mockGetSession.mockResolvedValue({ data: { user: { id: '1' } } });
    const { authLoader } = await import('@/features/auth/presentation/layout');

    await expect(authLoader({ location: { pathname: '/auth/invite' } })).resolves.toBeUndefined();
  });

  it('lets an anonymous visitor stay on /auth', async () => {
    mockGetSession.mockResolvedValue({ data: null });
    const { authLoader } = await import('@/features/auth/presentation/layout');

    await expect(authLoader({ location: { pathname: '/auth/signin' } })).resolves.toBeUndefined();
  });

  it('forwards SSR request headers from the root auth loader', async () => {
    mockGetSession.mockResolvedValue({ data: null });
    const { authLoader } = await import('@/features/auth/presentation/layout');

    await authLoader({ location: { pathname: '/auth/signin' } });

    expect(mockGetSession).toHaveBeenCalled();
    const [options] = mockGetSession.mock.calls.at(-1) ?? [];
    if (import.meta.env.SSR) {
      expect(options).toEqual(
        expect.objectContaining({
          fetchOptions: expect.objectContaining({
            headers: expect.anything(),
          }),
        }),
      );
    }
  });
});
