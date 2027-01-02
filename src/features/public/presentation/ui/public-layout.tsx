import { Link, Outlet, useLocation } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/infrastructure/ui/button';
import { LanguageSwitcher } from '@/shared/infrastructure/ui/language-switcher';
import { useSession } from '@/shared/infrastructure/lib/auth-client';

export function PublicLayout() {
    const location = useLocation();
    const isAuthRoute = location.pathname.startsWith('/auth');

    return (
        <div className="flex min-h-screen flex-col">
            <PublicHeader isAuthRoute={isAuthRoute} />
            <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-8">
                <Outlet />
            </main>
            <Footer />
        </div>
    );
}

function PublicHeader({ isAuthRoute }: Readonly<{ isAuthRoute: boolean }>) {
    const { t } = useTranslation();
    const { data: session, isPending } = useSession();

    return (
        <header className="sticky top-0 z-50 border-b border-border bg-background">
            <nav className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-3 gap-y-2 px-4 py-3 sm:px-6 sm:py-4">
                <Link
                    to="/"
                    className="shrink-0 text-xl font-semibold tracking-tight text-primary"
                >
                    KH Hub
                </Link>
                <div className="flex min-w-0 flex-1 flex-wrap items-center justify-end gap-1">
                    {!isAuthRoute && (
                        <>
                            <Button variant="ghost" size="sm" className="whitespace-nowrap" asChild>
                                <Link
                                    to="/"
                                    activeProps={{ className: 'bg-accent text-accent-foreground' }}
                                >
                                    {t('nav.home')}
                                </Link>
                            </Button>
                            <Button variant="ghost" size="sm" className="whitespace-nowrap" asChild>
                                <Link
                                    to="/about"
                                    activeProps={{ className: 'bg-accent text-accent-foreground' }}
                                >
                                    {t('nav.about')}
                                </Link>
                            </Button>
                        </>
                    )}

                    {/* Language Switcher */}
                    <LanguageSwitcher variant="compact" />

                    {/* Auth buttons */}
                    {!isPending && (
                        <>
                            {session ? (
                                <Button variant="default" size="sm" className="whitespace-nowrap" asChild>
                                    <Link to={'/app/dashboard'}>{t('nav.goToDashboard')}</Link>
                                </Button>
                            ) : (
                                <>
                                    <Button variant="ghost" size="sm" className="whitespace-nowrap" asChild>
                                        <Link to={'/auth/signin'}>{t('nav.signIn')}</Link>
                                    </Button>
                                    <Button variant="default" size="sm" className="whitespace-nowrap" asChild>
                                        <Link to={'/auth/signin'}>{t('nav.signIn')}</Link>
                                    </Button>
                                </>
                            )}
                        </>
                    )}
                </div>
            </nav>
        </header>
    );
}

function Footer() {
    const { t } = useTranslation();

    return (
        <footer className="border-t border-border py-6 text-center text-sm text-muted-foreground">
            <p>{t('common.copyright', { year: new Date().getFullYear() })}</p>
        </footer>
    );
}
