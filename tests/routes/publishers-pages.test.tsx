// @vitest-environment jsdom
import { Component, type ReactNode } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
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
const listCongregationsFn = vi.fn(async () => ({ congregations: [] as Array<{ id: string; name: string }> }));
const getCurrentTenantFn = vi.fn();
const closeSidebar = vi.fn();
const useSession = vi.fn(() => ({
  data: { user: { id: 'coord-acme', role: 'user', name: 'Acme Coordinator' } },
  isPending: false,
}));

const translate = (key: string) => key;

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: translate,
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

vi.mock('@/shared/application/stores/app-store', () => ({
  useAppStore: () => ({ closeSidebar }),
}));

vi.mock('@/functions/congregations', () => ({
  listCongregationsFn: (...args: unknown[]) => listCongregationsFn(...args),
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
    listCongregationsFn.mockReset();
    listCongregationsFn.mockResolvedValue({ congregations: [] });
    closeSidebar.mockReset();
    getCurrentTenantFn.mockReset();
    useSession.mockReset();
    useSession.mockReturnValue({
      data: { user: { id: 'coord-acme', role: 'user', name: 'Acme Coordinator' } },
      isPending: false,
    });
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

  it('shows an empty list and records optional fake fields', async () => {
    listPublishersFn.mockResolvedValue({ publishers: [] });
    const { PublishersPage } = await import(
      '@/features/publishers/presentation/pages/publishers'
    );
    render(<PublishersPage />);
    expect(await screen.findByText('app.publishers.empty')).toBeDefined();

    await userEvent.type(screen.getByLabelText('app.publishers.email'), 'fake.south@example.test');
    await userEvent.type(screen.getByLabelText('app.publishers.phone'), '600000002');
    await userEvent.type(screen.getByLabelText('app.publishers.notes'), 'Fake note');
    await userEvent.type(screen.getByLabelText('app.publishers.displayName'), 'Fake Publisher South');
    await userEvent.click(screen.getByRole('button', { name: 'app.publishers.create' }));
    expect(createPublisherFn).toHaveBeenCalled();
  });

  it('lets a global admin choose a congregation and shows save and link errors', async () => {
    useSession.mockReturnValue({
      data: { user: { id: 'admin-1', role: 'admin', name: 'Global Admin' } },
      isPending: false,
    });
    getCurrentTenantFn.mockResolvedValue({ tenant: null, membership: null, isAdmin: true });
    listCongregationsFn.mockResolvedValue({
      congregations: [
        { id: 'tenant-001', name: 'Acme Corp' },
        { id: 'tenant-002', name: 'Stark Industries' },
      ],
    });
    listPublishersFn.mockResolvedValue({ publishers: [] });
    createPublisherFn.mockRejectedValueOnce(new Error('save failed'));
    const { PublishersPage } = await import(
      '@/features/publishers/presentation/pages/publishers'
    );
    render(<PublishersPage />);
    expect(await screen.findByLabelText('app.publishers.congregation')).toBeDefined();

    listPublishersFn.mockRejectedValueOnce(new Error('reload failed'));
    await userEvent.selectOptions(screen.getByLabelText('app.publishers.congregation'), 'tenant-002');
    expect(await screen.findByText('reload failed')).toBeDefined();

    await userEvent.type(screen.getByLabelText('app.publishers.displayName'), 'Fake Admin Publisher');
    await userEvent.click(screen.getByRole('button', { name: 'app.publishers.create' }));
    expect(await screen.findByText('save failed')).toBeDefined();

    createPublisherFn.mockRejectedValueOnce('not-an-error');
    await userEvent.click(screen.getByRole('button', { name: 'app.publishers.create' }));
    expect(await screen.findByText('app.publishers.saveError')).toBeDefined();
  });

  it('shows mark, link, and unlink failures and ignores an empty link click', async () => {
    markPublisherInactiveFn.mockRejectedValueOnce(new Error('mark failed'));
    linkPublisherLoginFn.mockRejectedValueOnce(new Error('link failed'));
    const { PublishersPage } = await import(
      '@/features/publishers/presentation/pages/publishers'
    );
    const first = render(<PublishersPage />);
    expect(await screen.findByText('Fake Publisher North')).toBeDefined();

    await userEvent.click(screen.getByRole('button', { name: 'app.publishers.markInactive' }));
    expect(await screen.findByText('mark failed')).toBeDefined();

    const emptyLink = screen.getByRole('button', { name: 'app.publishers.link' }) as HTMLButtonElement;
    emptyLink.disabled = false;
    fireEvent.click(emptyLink);
    expect(linkPublisherLoginFn).not.toHaveBeenCalled();

    await userEvent.selectOptions(screen.getByLabelText('app.publishers.linkLogin'), 'member-acme');
    await userEvent.click(screen.getByRole('button', { name: 'app.publishers.link' }));
    expect(await screen.findByText('link failed')).toBeDefined();
    first.unmount();

    listPublishersFn.mockResolvedValue({
      publishers: [
        {
          id: 'pub-1',
          displayName: 'Fake Publisher North',
          email: null,
          phone: null,
          notes: null,
          linkedUserId: null,
          status: 'active',
        },
      ],
    });
    linkPublisherLoginFn.mockRejectedValueOnce('link-bad');
    const linkPage = render(<PublishersPage />);
    expect(await screen.findByText('Fake Publisher North')).toBeDefined();
    await userEvent.click(screen.getByRole('button', { name: 'app.publishers.edit' }));
    await userEvent.selectOptions(screen.getByLabelText('app.publishers.linkLogin'), 'member-acme');
    await userEvent.click(screen.getByRole('button', { name: 'app.publishers.link' }));
    expect(await screen.findByText('app.publishers.saveError')).toBeDefined();
    linkPage.unmount();

    listPublishersFn.mockResolvedValue({
      publishers: [
        {
          id: 'pub-1',
          displayName: 'Fake Publisher North',
          email: null,
          phone: null,
          notes: null,
          linkedUserId: 'member-acme',
          status: 'inactive',
        },
      ],
    });
    unlinkPublisherLoginFn.mockRejectedValueOnce('unlink-bad');
    first.unmount();
    render(<PublishersPage />);
    expect(await screen.findByRole('button', { name: 'app.publishers.unlink' })).toBeDefined();
    expect(screen.queryByRole('button', { name: 'app.publishers.markInactive' })).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'app.publishers.unlink' }));
    expect(await screen.findByText('app.publishers.saveError')).toBeDefined();
  });

  it('denies an admin when no congregation is available to maintain', async () => {
    useSession.mockReturnValue({
      data: { user: { id: 'admin-1', role: 'admin', name: 'Global Admin' } },
      isPending: false,
    });
    getCurrentTenantFn.mockResolvedValue({ tenant: null, membership: null, isAdmin: true });
    listCongregationsFn.mockResolvedValue({ congregations: [] });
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
    consoleError.mockRestore();
  });

  it('denies publishers when a congregation load fails before a tenant is chosen', async () => {
    useSession.mockReturnValue({
      data: { user: { id: 'admin-1', role: 'admin', name: 'Global Admin' } },
      isPending: false,
    });
    getCurrentTenantFn.mockResolvedValue({ tenant: null, membership: null, isAdmin: true });
    listCongregationsFn.mockRejectedValue(' congregations unavailable ');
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
    consoleError.mockRestore();
  });

  it('shows a load error when switching congregation fails without an Error object', async () => {
    useSession.mockReturnValue({
      data: { user: { id: 'admin-1', role: 'admin', name: 'Global Admin' } },
      isPending: false,
    });
    getCurrentTenantFn.mockResolvedValue({ tenant: null, membership: null, isAdmin: true });
    listCongregationsFn.mockResolvedValue({
      congregations: [
        { id: 'tenant-001', name: 'Acme Corp' },
        { id: 'tenant-002', name: 'Stark Industries' },
      ],
    });
    listPublishersFn.mockResolvedValue({ publishers: [] });
    const { PublishersPage } = await import(
      '@/features/publishers/presentation/pages/publishers'
    );
    render(<PublishersPage />);
    expect(await screen.findByLabelText('app.publishers.congregation')).toBeDefined();
    listPublishersFn.mockRejectedValueOnce('reload-bad');
    await userEvent.selectOptions(screen.getByLabelText('app.publishers.congregation'), 'tenant-002');
    expect(await screen.findByText('app.publishers.loadError')).toBeDefined();
  });

  it('shows a save error when marking a publisher inactive fails without an Error object', async () => {
    markPublisherInactiveFn.mockRejectedValueOnce('mark-bad');
    const { PublishersPage } = await import(
      '@/features/publishers/presentation/pages/publishers'
    );
    render(<PublishersPage />);
    expect(await screen.findByText('Fake Publisher North')).toBeDefined();
    await userEvent.click(screen.getByRole('button', { name: 'app.publishers.markInactive' }));
    expect(await screen.findByText('app.publishers.saveError')).toBeDefined();
  });

  it('denies a caller without a congregation and maps unauthorized loads to access denied', async () => {
    getCurrentTenantFn.mockResolvedValue({ tenant: null, membership: null, isAdmin: false });
    const { PublishersPage } = await import(
      '@/features/publishers/presentation/pages/publishers'
    );
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    const first = render(
      <CatchRenderError>
        <PublishersPage />
      </CatchRenderError>,
    );
    expect(await screen.findByText('Forbidden: coordinator required')).toBeDefined();
    first.unmount();
    consoleError.mockRestore();

    getCurrentTenantFn.mockResolvedValue({
      tenant: { id: 'tenant-001', name: 'Acme Corp', status: 'active' },
      membership: { tenantId: 'tenant-001', role: 'coordinator' },
      isAdmin: false,
    });
    listPublishersFn.mockRejectedValue(new Error('Unauthorized'));
    listPublisherLoginsFn.mockRejectedValue(new Error('Unauthorized'));
    const second = vi.spyOn(console, 'error').mockImplementation(() => {});
    render(
      <CatchRenderError>
        <PublishersPage />
      </CatchRenderError>,
    );
    expect(await screen.findByText('Forbidden: coordinator required')).toBeDefined();
    second.mockRestore();
  });

  it('shows publishers navigation for a coordinator and closes the sidebar', async () => {
    getCurrentTenantFn.mockResolvedValue({
      tenant: { id: 'tenant-001', name: 'Acme Corp', status: 'active' },
      membership: { tenantId: 'tenant-001', role: 'coordinator' },
      isAdmin: false,
    });
    const { AppNavigation } = await import('@/features/app/presentation/ui/app-navigation');
    render(<AppNavigation />);
    const link = await screen.findByText('app.sidebar.publishers');
    await userEvent.click(link);
    expect(closeSidebar).toHaveBeenCalled();
  });

  it('hides publishers when there is no signed-in person', async () => {
    useSession.mockReturnValue({ data: null, isPending: false });
    const { AppNavigation } = await import('@/features/app/presentation/ui/app-navigation');
    render(<AppNavigation />);
    expect(screen.queryByText('app.sidebar.publishers')).toBeNull();
  });
});
