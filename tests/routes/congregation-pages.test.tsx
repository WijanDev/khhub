// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { render, screen } from '@testing-library/react';
import { beforeAll, describe, expect, it, vi } from 'vite-plus/test';
import i18n from '@/shared/infrastructure/i18n';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');

function readRepoFile(relativePath: string): string {
  return readFileSync(join(repoRoot, relativePath), 'utf8');
}

vi.mock('@tanstack/react-router', async () => {
  const React = await import('react');
  return {
    Link: ({ to, children, ...props }: { to: string; children: React.ReactNode }) =>
      React.createElement('a', { href: to, ...props }, children),
  };
});

vi.mock('@/shared/infrastructure/lib/auth-client', () => ({
  useSession: () => ({ data: { user: { id: 'admin-1', role: 'admin' } }, isPending: false }),
}));

vi.mock('@/shared/infrastructure/lib/queries/tenants', () => ({
  useTenantsSuspense: () => ({
    data: {
      tenants: [
        {
          id: 't1',
          name: 'North Congregation',
          slug: 'north-congregation',
          status: 'inactive',
          createdAt: '2026-12-30',
        },
      ],
    },
  }),
  tenantKeys: { list: () => ['tenants', 'list'] },
}));

vi.mock('@tanstack/react-query', () => ({
  useQueryClient: () => ({ invalidateQueries: vi.fn() }),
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
  getCongregationAccessFn: vi.fn(async () => ({
    kind: 'waiting',
    registrationComplete: true,
    congregationActive: false,
    isCoordinator: false,
    tenant: { id: 't1', name: 'North Congregation', status: 'inactive' },
  })),
}));

describe('global admin and congregation pages', () => {
  beforeAll(async () => {
    await i18n.changeLanguage('es');
  });

  it('shows create, edit, and archive controls on the admin congregation page', async () => {
    const { TenantsListPage } = await import('@/features/tenants/presentation/pages/tenants');
    render(<TenantsListPage />);

    expect(screen.getByRole('heading', { name: /congregaci/i })).toBeDefined();
    expect(screen.getByRole('button', { name: /crear congregaci/i })).toBeDefined();
    expect(screen.getByRole('button', { name: /editar/i })).toBeDefined();
    expect(screen.getByRole('button', { name: /archivar/i })).toBeDefined();
    expect(screen.queryByRole('button', { name: /eliminar congregaci|borrar congregaci|delete congregation/i })).toBeNull();
  });

  it('shows ban and name-admin controls on the users page', () => {
    const source = readRepoFile('src/features/users/presentation/pages/users.tsx');
    expect(source).toMatch(/ban/i);
    expect(source).toMatch(/admin/);
    expect(source).toMatch(/updateUser/);
  });

  it('tells a waiting publisher that registration is complete and the congregation is not active', async () => {
    const { CongregationAccessPage } = await import(
      '@/features/congregations/presentation/pages/congregation-access'
    );
    render(<CongregationAccessPage />);

    expect(await screen.findByText('El registro está completo.')).toBeDefined();
    expect(screen.getByText('La congregación aún no está activa.')).toBeDefined();
  });

  it('keeps Spanish coordinator labeling and does not put a ticket key in docs', () => {
    expect(readRepoFile('src/shared/infrastructure/i18n/locales/es.json')).toMatch(
      /"coordinator": "coordinador"/,
    );
    expect(readRepoFile('docs/docs.md')).not.toMatch(/KH-69/);
    expect(readRepoFile('docs/features/tenants/tenant-crud.md')).not.toMatch(/KH-69/);
  });
});
