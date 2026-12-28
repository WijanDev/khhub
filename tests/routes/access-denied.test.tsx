// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { render, screen } from '@testing-library/react';
import { beforeAll, describe, expect, it, vi } from 'vite-plus/test';
import i18n from '@/shared/infrastructure/i18n';

vi.mock('@tanstack/react-router', async () => {
  const React = await import('react');
  return {
    Link: ({ to, children, ...props }: { to: string; children: React.ReactNode }) =>
      React.createElement('a', { href: to, ...props }, children),
  };
});

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');

function readRepoFile(relativePath: string): string {
  return readFileSync(join(repoRoot, relativePath), 'utf8');
}

describe('access denied page', () => {
  beforeAll(async () => {
    await i18n.changeLanguage('en');
  });

  it('shows a usable permission page instead of the router error overlay', async () => {
    const { RouteErrorPage } = await import('@/features/app/presentation/ui/route-error');

    render(<RouteErrorPage error={new Error('Forbidden: admin required')} />);

    expect(
      screen.getByRole('heading', { name: /do not have permission to view this page/i })
    ).toBeDefined();
    expect(screen.getByText(/request permissions from an administrator/i)).toBeDefined();
    expect(screen.getByRole('link', { name: /back to home/i }).getAttribute('href')).toBe('/');
    expect(screen.getByRole('link', { name: /dashboard/i }).getAttribute('href')).toBe(
      '/app/dashboard'
    );
    expect(document.body.textContent).not.toMatch(/Something went wrong!/);
    expect(document.body.textContent).not.toMatch(/Hide Error/);
    expect(document.body.textContent).not.toMatch(/Forbidden: admin required/);
  });

  it('uses the same permission page for a forbidden cause', async () => {
    const { RouteErrorPage } = await import('@/features/app/presentation/ui/route-error');
    const error = new Error('Request failed');
    error.cause = new Error('Forbidden: banned');

    render(<RouteErrorPage error={error} />);

    expect(screen.getByText(/request permissions from an administrator/i)).toBeDefined();
    expect(document.body.textContent).not.toMatch(/Forbidden: banned/);
  });

  it('keeps other failures on a usable page without the technical payload', async () => {
    const { RouteErrorPage } = await import('@/features/app/presentation/ui/route-error');

    render(<RouteErrorPage error={new Error('database exploded')} />);

    expect(screen.getByRole('link', { name: /back to home/i })).toBeDefined();
    expect(document.body.textContent).not.toMatch(/Something went wrong!/);
    expect(document.body.textContent).not.toMatch(/Hide Error/);
    expect(document.body.textContent).not.toMatch(/database exploded/);
    expect(document.body.textContent).not.toMatch(/request permissions from an administrator/i);
  });

  it('translates the permission message for Spanish and Catalan', async () => {
    const { RouteErrorPage } = await import('@/features/app/presentation/ui/route-error');

    await i18n.changeLanguage('es');
    const { unmount } = render(<RouteErrorPage error={new Error('Forbidden: admin required')} />);
    expect(screen.getByText(/no tienes permiso para ver esta página/i)).toBeDefined();
    expect(screen.getByText(/solicita permisos a un administrador/i)).toBeDefined();
    unmount();

    await i18n.changeLanguage('ca');
    render(<RouteErrorPage error={new Error('Forbidden: admin required')} />);
    expect(screen.getByText(/no tens permís per veure aquesta pàgina/i)).toBeDefined();
    expect(screen.getByText(/demana permisos a un administrador/i)).toBeDefined();

    await i18n.changeLanguage('en');
  });

  it('classifies permission failures without showing them', async () => {
    const { isPermissionError, RouteErrorPage } =
      await import('@/features/app/presentation/ui/route-error');

    expect(isPermissionError('Forbidden: admin required')).toBe(true);
    expect(isPermissionError('not this')).toBe(false);
    expect(isPermissionError(403)).toBe(true);
    expect(isPermissionError(500)).toBe(false);
    expect(isPermissionError(true)).toBe(false);
    expect(isPermissionError(null)).toBe(false);
    expect(isPermissionError({ status: 403 })).toBe(true);
    expect(isPermissionError({ statusCode: 403 })).toBe(true);
    expect(isPermissionError({ message: 'nope' }, 6)).toBe(false);

    render(<RouteErrorPage error="Forbidden: admin required" />);
    expect(screen.getByTestId('access-denied')).toBeDefined();
    expect(document.body.textContent).not.toMatch(/Forbidden: admin required/);
  });

  it('keeps the router error boundary and server admin check', () => {
    expect(readRepoFile('src/router.tsx')).toMatch(/defaultErrorComponent/);
    expect(readRepoFile('src/router.tsx')).toMatch(/RouteErrorPage/);
    expect(readRepoFile('src/functions/admin.ts')).toMatch(/Forbidden: admin required/);
    expect(readRepoFile('src/features/app/presentation/layout.tsx')).toMatch(
      /redirect\(\{\s*to:\s*['"]\/auth\/signin['"]\s*\}\)/
    );
  });
});
