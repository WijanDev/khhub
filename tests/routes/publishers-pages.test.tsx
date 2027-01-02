// @vitest-environment jsdom
import { Component, type ReactNode } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

class CatchRenderError extends Component<{ children: ReactNode }, { message: string }> {
  state = { message: '' };

  static getDerivedStateFromError(error: Error) {
    return { message: error.message };
  }

  render() {
    return this.state.message ? <p>{this.state.message}</p> : this.props.children;
  }
}

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');

const listPublishersFn = vi.fn();
const createPublisherFn = vi.fn();
const updatePublisherFn = vi.fn();
const markPublisherInactiveFn = vi.fn();
const linkPublisherLoginFn = vi.fn();
const unlinkPublisherLoginFn = vi.fn();
const listPublisherLoginsFn = vi.fn();
const getCurrentTenantFn = vi.fn();
const useSession = vi.fn(() => ({
  data: { user: { id: 'coord-acme', role: 'user', name: 'Acme Coordinator' } },
  isPending: false,
}));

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

vi.mock('@/shared/infrastructure/lib/auth-client', () => ({
  useSession: () => useSession(),
}));

vi.mock('cloudflare:workers', () => ({
  env: { ENVIRONMENT: 'development' },
}));

vi.mock('@/functions/tenancy', () => ({
  getCurrentTenantFn: () => getCurrentTenantFn(),
}));

vi.mock('@/functions/congregations', () => ({
  listCongregationsFn: vi.fn(async () => ({ congregations: [] })),
}));

vi.mock('@/functions/publishers', () => ({
  listPublishersFn: (...args: unknown[]) => listPublishersFn(...args),
  createPublisherFn: (...args: unknown[]) => createPublisherFn(...args),
  updatePublisherFn: (...args: unknown[]) => updatePublisherFn(...args),
  markPublisherInactiveFn: (...args: unknown[]) => markPublisherInactiveFn(...args),
  linkPublisherLoginFn: (...args: unknown[]) => linkPublisherLoginFn(...args),
  unlinkPublisherLoginFn: (...args: unknown[]) => unlinkPublisherLoginFn(...args),
  listPublisherLoginsFn: (...args: unknown[]) => listPublisherLoginsFn(...args),
}));

describe('publishers screens', () => {
  beforeEach(() => {
    listPublishersFn.mockReset();
    createPublisherFn.mockReset();
    updatePublisherFn.mockReset();
    markPublisherInactiveFn.mockReset();
    linkPublisherLoginFn.mockReset();
    unlinkPublisherLoginFn.mockReset();
    listPublisherLoginsFn.mockReset();
    getCurrentTenantFn.mockReset();
    getCurrentTenantFn.mockResolvedValue({
      tenant: { id: 'tenant-001', name: 'Acme Corp', status: 'active' },
      membership: { tenantId: 'tenant-001', role: 'coordinator' },
      isAdmin: false,
    });
    listPublishersFn.mockResolvedValue({
      publishers: [
        {
          id: 'pub-1',
          displayName: 'Fake Publisher North',
          email: 'fake.north@example.test',
          phone: null,
          notes: null,
          linkedUserId: null,
          status: 'active',
        },
      ],
    });
    listPublisherLoginsFn.mockResolvedValue({
      logins: [{ userId: 'member-acme', name: 'Acme Publisher', email: 'member.acme@example.test' }],
    });
    createPublisherFn.mockResolvedValue({
      publisher: { id: 'pub-2', displayName: 'Fake Publisher South', status: 'active' },
    });
  });

  it('adds the publishers route, navigation, and Spanish English and Catalan strings', () => {
    expect(readFileSync(join(repoRoot, 'src/routes/app.publishers.tsx'), 'utf8')).toMatch(
      /PublishersPage/,
    );
    const navigation = readFileSync(
      join(repoRoot, 'src/features/app/presentation/ui/app-navigation.tsx'),
      'utf8',
    );
    expect(navigation).toMatch(/\/app\/publishers/);
    for (const locale of ['es', 'en', 'ca']) {
      const dictionary = JSON.parse(
        readFileSync(join(repoRoot, `src/shared/infrastructure/i18n/locales/${locale}.json`), 'utf8'),
      ) as { app: { sidebar: { publishers?: string }; publishers?: { title?: string } } };
      expect(dictionary.app.sidebar.publishers).toBeTruthy();
      expect(dictionary.app.publishers?.title).toBeTruthy();
    }
  });

  it('lets an authorized person list and create a fake publisher', async () => {
    const { PublishersPage } = await import(
      '@/features/publishers/presentation/pages/publishers'
    );
    render(<PublishersPage />);
    expect(await screen.findByText('Fake Publisher North')).toBeDefined();
    expect(screen.queryByText(/delete/i)).toBeNull();

    await userEvent.type(screen.getByLabelText('app.publishers.displayName'), 'Fake Publisher South');
    await userEvent.click(screen.getByRole('button', { name: 'app.publishers.create' }));
    expect(createPublisherFn).toHaveBeenCalled();
  });

  it('lets an authorized person edit, mark inactive, link, and unlink a fake publisher', async () => {
    updatePublisherFn.mockResolvedValue({
      publisher: { id: 'pub-1', displayName: 'Fake Publisher North Edited', status: 'active' },
    });
    markPublisherInactiveFn.mockResolvedValue({
      publisher: { id: 'pub-1', displayName: 'Fake Publisher North', status: 'inactive' },
    });
    linkPublisherLoginFn.mockResolvedValue({
      publisher: { id: 'pub-1', linkedUserId: 'member-acme', status: 'active' },
    });
    unlinkPublisherLoginFn.mockResolvedValue({
      publisher: { id: 'pub-1', linkedUserId: null, status: 'active' },
    });

    const { PublishersPage } = await import(
      '@/features/publishers/presentation/pages/publishers'
    );
    render(<PublishersPage />);
    expect(await screen.findByText('Fake Publisher North')).toBeDefined();

    await userEvent.click(screen.getByRole('button', { name: 'app.publishers.edit' }));
    const nameField = screen.getByLabelText('app.publishers.displayName');
    await userEvent.clear(nameField);
    await userEvent.type(nameField, 'Fake Publisher North Edited');
    await userEvent.click(screen.getByRole('button', { name: 'app.publishers.save' }));
    expect(updatePublisherFn).toHaveBeenCalled();

    await userEvent.click(screen.getByRole('button', { name: 'app.publishers.markInactive' }));
    expect(markPublisherInactiveFn).toHaveBeenCalled();

    await userEvent.selectOptions(screen.getByLabelText('app.publishers.linkLogin'), 'member-acme');
    await userEvent.click(screen.getByRole('button', { name: 'app.publishers.link' }));
    expect(linkPublisherLoginFn).toHaveBeenCalled();

    listPublishersFn.mockResolvedValue({
      publishers: [
        {
          id: 'pub-1',
          displayName: 'Fake Publisher North',
          email: 'fake.north@example.test',
          phone: null,
          notes: null,
          linkedUserId: 'member-acme',
          status: 'active',
        },
      ],
    });
    const linkedPage = await import('@/features/publishers/presentation/pages/publishers');
    render(<linkedPage.PublishersPage />);
    expect(await screen.findByRole('button', { name: 'app.publishers.unlink' })).toBeDefined();
    await userEvent.click(screen.getByRole('button', { name: 'app.publishers.unlink' }));
    expect(unlinkPublisherLoginFn).toHaveBeenCalled();
  });

  it('shows access denied when a signed-in member with a congregation is rejected', async () => {
    useSession.mockReturnValue({
      data: { user: { id: 'member-acme', role: 'user', name: 'Acme Publisher' } },
      isPending: false,
    });
    getCurrentTenantFn.mockResolvedValue({
      tenant: { id: 'tenant-001', name: 'Acme Corp', status: 'active' },
      membership: { tenantId: 'tenant-001', role: 'member' },
      isAdmin: false,
    });
    listPublishersFn.mockRejectedValue(new Error('Forbidden: coordinator required'));
    listPublisherLoginsFn.mockRejectedValue(new Error('Forbidden: coordinator required'));

    const { PublishersPage } = await import(
      '@/features/publishers/presentation/pages/publishers'
    );
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    render(
      <CatchRenderError>
        <PublishersPage />
      </CatchRenderError>,
    );

    expect(await screen.findByText('Forbidden: coordinator required')).toBeDefined();
    expect(screen.queryByText('app.publishers.create')).toBeNull();
    expect(screen.queryByLabelText('app.publishers.displayName')).toBeNull();
    consoleError.mockRestore();
  });
});
