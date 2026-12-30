// @vitest-environment jsdom
import { render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vite-plus/test';

const useSession = vi.fn(() => ({
  data: { user: { name: 'Ada', role: 'user' } },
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

vi.mock('@/functions/tenancy', () => ({
  getCurrentTenantFn: (...args: unknown[]) => getCurrentTenantFn(...args),
}));

vi.mock('@/functions/congregations', () => ({
  getCongregationAccessFn: (...args: unknown[]) => getCongregationAccessFn(...args),
}));

describe('dashboard current tenant', () => {
  beforeEach(() => {
    getCurrentTenantFn.mockReset();
    getCongregationAccessFn.mockReset();
    useSession.mockReturnValue({
      data: { user: { name: 'Ada', role: 'user' } },
      isPending: false,
    });
  });

  it('shows the resolved congregation name for a signed-in member', async () => {
    getCongregationAccessFn.mockResolvedValue({ kind: 'active' });
    getCurrentTenantFn.mockResolvedValue({
      tenant: { id: 'north', name: 'North Hall', slug: 'north-hall', status: 'active' },
    });

    const { DashboardPage } = await import('@/features/app/presentation/pages/dashboard');
    render(<DashboardPage />);

    await waitFor(() =>
      expect(screen.getByText('app.dashboard.currentCongregation:North Hall')).toBeDefined()
    );
  });

  it('keeps the waiting copy for a member of an inactive congregation', async () => {
    getCongregationAccessFn.mockResolvedValue({ kind: 'waiting' });
    getCurrentTenantFn.mockResolvedValue({
      tenant: { id: 'waiting', name: 'Waiting Hall', slug: 'waiting-hall', status: 'inactive' },
    });

    const { DashboardPage } = await import('@/features/app/presentation/pages/dashboard');
    render(<DashboardPage />);

    await waitFor(() => expect(screen.getByText('app.congregation.waitingTitle')).toBeDefined());
    expect(screen.getByText('app.congregation.notYetActive')).toBeDefined();
  });
});
