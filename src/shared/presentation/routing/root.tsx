import { Link, Outlet, useLocation, HeadContent, Scripts } from '@tanstack/react-router';
import type { QueryClient } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/infrastructure/ui/button';
import { LanguageSwitcher } from '@/shared/infrastructure/ui/language-switcher';
import { getCurrentLanguage } from '@/shared/infrastructure/i18n';
import stylesUrl from '@/shared/infrastructure/styles/global.css?url';

export interface MyRouterContext {
    queryClient: QueryClient;
}

export const rootHead = () => ({
    meta: [
        { charSet: 'utf-8' },
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
        { title: 'KH Hub' },
    ],
    links: [
        { rel: 'icon', type: 'image/svg+xml', href: '/kh-hub.svg' },
        { rel: 'stylesheet', href: stylesUrl },
        {
            rel: 'stylesheet',
            href: 'https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&display=swap',
        },
    ],
});

export function RootDocument({ children }: Readonly<{ children: ReactNode }>) {
    const location = useLocation();
    const isAppRoute = location.pathname.startsWith('/app');

    // Normalize language code to prevent hydration mismatch (e.g., 'es-ES' -> 'es')
    const normalizedLang = getCurrentLanguage();

    return (
        <html lang={normalizedLang}>
            <head>
                <HeadContent />
            </head>
            <body
                className="min-h-screen bg-background font-sans antialiased"
                suppressHydrationWarning
            >
                <div className="flex min-h-screen flex-col">
                    {/* App Header - Show when in /app */}
                    {isAppRoute && <AppHeader />}

                    {/* Main Content */}
                    {isAppRoute ? (
                        children
                    ) : (
                        <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-8">
                            {children}
                        </main>
                    )}
                </div>
                <Scripts />
            </body>
        </html>
    );
}

function AppHeader() {
    const { t } = useTranslation();

    return (
        <header className="sticky top-0 z-50 border-b border-border bg-background">
            <nav className="flex items-center justify-between px-6 py-4">
                <Link
                    to="/"
                    className="text-xl font-semibold tracking-tight text-primary"
                >
                    KH Hub
                </Link>
                <div className="flex items-center gap-2">
                    <LanguageSwitcher variant="compact" />
                    <Button variant="outline" size="sm" asChild>
                        <Link to="/">{t('common.backToHome')}</Link>
                    </Button>
                </div>
            </nav>
        </header>
    );
}

export function RootChrome() {
    return (
        <RootDocument>
            <Outlet />
        </RootDocument>
    );
}
