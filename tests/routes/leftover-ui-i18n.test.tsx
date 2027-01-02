// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import i18n from '@/shared/infrastructure/i18n';

const mutateAsync = vi.fn();
const useUsersSuspense = vi.fn(() => ({
  data: {
    users: [
      {
        id: 'user-1',
        name: 'Ada',
        email: 'ada@example.com',
        role: 'user',
        image: null,
        emailVerified: true,
        banned: false,
      },
    ],
  },
}));
const useSession = vi.fn(() => ({ data: null, isPending: false }));
const updateUser = vi.fn(async () => ({}));

vi.mock('@tanstack/react-router', async () => {
  const React = await import('react');
  return {
    Link: ({ to, children, ...props }: { to: string; children: React.ReactNode }) =>
      React.createElement('a', { href: to, ...props }, children),
    Outlet: () => React.createElement('div', { 'data-testid': 'outlet' }, 'Outlet'),
    useLocation: () => ({ pathname: '/' }),
    useNavigate: () => vi.fn(),
  };
});

vi.mock('@/shared/infrastructure/lib/auth-client', () => ({
  useSession: () => useSession(),
  updateUser: (...args: unknown[]) => updateUser(...args),
}));

vi.mock('@/shared/infrastructure/lib/queries/users', () => ({
  useUsersSuspense: () => useUsersSuspense(),
  userKeys: { list: () => ['users'] },
  useDeleteUser: () => ({ mutateAsync }),
  useUpdateUser: () => ({ mutateAsync }),
  prefetchUsers: vi.fn(),
}));

vi.mock('@tanstack/react-query', () => ({
  useQueryClient: () => ({ invalidateQueries: vi.fn() }),
}));

vi.mock('@/functions/cache', () => ({
  purgeCache: vi.fn(),
}));

const copy = {
  es: {
    deleteConfirm: '¿Seguro que quieres eliminar a Ada? Se le enviará un correo de aviso.',
    deleteError: 'No se pudo eliminar el usuario. Inténtalo de nuevo.',
    projectStructure: 'Estructura del proyecto',
    startDescription: 'Aplicación full-stack con React y SSR',
    footer: 'Construido con TanStack Start',
  },
  en: {
    deleteConfirm:
      'Are you sure you want to delete Ada? This will send them an email notification.',
    deleteError: 'Failed to delete user. Please try again.',
    projectStructure: 'Project Structure',
    startDescription: 'Full-stack React app with SSR',
    footer: 'Built with TanStack Start',
  },
  ca: {
    deleteConfirm: "Segur que vols eliminar Ada? Se li enviarà un correu d'avís.",
    deleteError: "No s'ha pogut eliminar l'usuari. Torna-ho a provar.",
    projectStructure: 'Estructura del projecte',
    startDescription: 'Aplicació full-stack amb React i SSR',
    footer: 'Construït amb TanStack Start',
  },
} as const;

describe('leftover UI translations and Hono rewrite', () => {
  beforeEach(async () => {
    mutateAsync.mockReset();
    updateUser.mockReset();
    useSession.mockReturnValue({ data: null, isPending: false });
    await i18n.changeLanguage('es');
  });

  it.each(['es', 'en', 'ca'] as const)(
    'shows users delete confirm and failure alert in %s',
    async (language) => {
      const user = userEvent.setup();
      await i18n.changeLanguage(language);
      const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(true);
      const alertSpy = vi.spyOn(window, 'alert').mockImplementation(() => undefined);
      mutateAsync.mockRejectedValueOnce(new Error('delete failed'));

      const { UsersListPage } = await import('@/features/users/presentation/pages/users');
      render(<UsersListPage />);

      const deleteButton = screen
        .getAllByRole('button')
        .find((button) => button.className.includes('text-[#7a2e2e]'));
      await user.click(deleteButton!);

      expect(confirmSpy).toHaveBeenCalledWith(copy[language].deleteConfirm);
      expect(alertSpy).toHaveBeenCalledWith(copy[language].deleteError);
    }
  );

  it.each(['es', 'en', 'ca'] as const)(
    'rewrites about and footer without Hono claims in %s',
    async (language) => {
      await i18n.changeLanguage(language);
      const { AboutPage } = await import('@/features/public/presentation/pages/about');
      const { PublicLayout } = await import('@/features/public/presentation/ui/public-layout');

      const about = render(<AboutPage />);
      expect(about.container.textContent).not.toMatch(/\bHono\b/);
      expect(about.container.textContent).not.toMatch(/apps\/api|packages\//);
      expect(screen.getByText(copy[language].projectStructure)).toBeDefined();
      expect(screen.getByText('TanStack Start')).toBeDefined();
      expect(screen.getByText(copy[language].startDescription)).toBeDefined();
      expect(about.container.textContent).toMatch(/src\//);
      expect(about.container.textContent).toMatch(/migrations\//);
      about.unmount();

      const layout = render(<PublicLayout />);
      expect(layout.container.textContent).not.toMatch(/\bHono\b/);
      expect(layout.container.textContent).toContain(copy[language].footer);
    }
  );

  it('persists a signed-in language change on the user row', async () => {
    const user = userEvent.setup();
    useSession.mockReturnValue({
      data: { user: { id: 'user-1', name: 'Ada', email: 'ada@example.com' } },
      isPending: false,
    });
    const { useAppStore } = await import('@/shared/application/stores/app-store');
    const { LanguageSwitcherContent } =
      await import('@/shared/infrastructure/ui/language-switcher-content');
    useAppStore.getState().setLanguageSwitcherOpen(true);
    render(<LanguageSwitcherContent />);
    await user.click(screen.getByRole('button', { name: /English/ }));
    expect(updateUser).toHaveBeenCalledWith({ language: 'en' });
  });

  it('does not persist language for an anonymous visitor', async () => {
    const user = userEvent.setup();
    useSession.mockReturnValue({ data: null, isPending: false });
    const { useAppStore } = await import('@/shared/application/stores/app-store');
    const { LanguageSwitcherContent } =
      await import('@/shared/infrastructure/ui/language-switcher-content');
    useAppStore.getState().setLanguageSwitcherOpen(true);
    render(<LanguageSwitcherContent />);
    await user.click(screen.getByRole('button', { name: /English/ }));
    expect(updateUser).not.toHaveBeenCalled();
  });
});
