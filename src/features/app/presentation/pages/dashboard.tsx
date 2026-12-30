import { useTranslation } from 'react-i18next';
import { Link } from '@tanstack/react-router';
import { useEffect, useState } from 'react';
import { useSession } from '@/shared/infrastructure/lib/auth-client';
import { getCongregationAccessFn } from '@/functions/congregations';
import { getCurrentTenantFn } from '@/functions/tenancy';
import { isGlobalAdminRole } from '@/shared/types/roles';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/infrastructure/ui/card';
import { Button } from '@/shared/infrastructure/ui/button';
import { Building2, Landmark, MailPlus, Settings, Users } from 'lucide-react';

export function DashboardPage() {
    const { t } = useTranslation();
    const { data: session } = useSession();
    const [waiting, setWaiting] = useState(false);
    const [congregationName, setCongregationName] = useState<string | null>(null);
    const [isCoordinator, setIsCoordinator] = useState(false);
    const isAdmin = isGlobalAdminRole(session?.user?.role);
    const canInvite = isAdmin || isCoordinator;

    useEffect(() => {
        if (!session?.user) {
            setWaiting(false);
            setCongregationName(null);
            setIsCoordinator(false);
            return;
        }
        getCongregationAccessFn()
            .then((access) => {
                setWaiting(access.kind === 'waiting');
                setIsCoordinator(Boolean(access.isCoordinator));
            })
            .catch(() => {
                setWaiting(false);
                setIsCoordinator(false);
            });
        getCurrentTenantFn()
            .then((current) => setCongregationName(current.tenant?.name ?? null))
            .catch(() => setCongregationName(null));
    }, [session]);

    const links = [
        ...(isAdmin
            ? [
                { to: '/app/tenants' as const, label: t('app.sidebar.tenants'), icon: Building2 },
                { to: '/app/users' as const, label: t('app.sidebar.users'), icon: Users },
            ]
            : []),
        ...(!isAdmin || congregationName
            ? [{ to: '/app/congregation' as const, label: t('app.congregation.open'), icon: Landmark }]
            : []),
        ...(canInvite
            ? [{
                to: '/app/invitations' as const,
                label: t('app.dashboard.quickActions.inviteTeam'),
                icon: MailPlus,
            }]
            : []),
        { to: '/app/settings' as const, label: t('app.settings.title'), icon: Settings },
    ];

    return (
        <div className="space-y-8">
            <div>
                <h1 className="text-3xl font-bold tracking-tight">{t('app.dashboard.title')}</h1>
                <p className="text-muted-foreground">
                    {t('app.dashboard.welcome', { name: session?.user?.name })}
                </p>
                {congregationName ? (
                    <p className="text-muted-foreground">
                        {t('app.dashboard.currentCongregation', { name: congregationName })}
                    </p>
                ) : null}
            </div>

            {waiting ? (
                <Card className="border-border/50 bg-card/50">
                    <CardHeader>
                        <CardTitle>{t('app.congregation.waitingTitle')}</CardTitle>
                        <CardDescription>{t('app.congregation.waitingDescription')}</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-2">
                        <p>{t('app.congregation.registrationComplete')}</p>
                        <p>{t('app.congregation.notYetActive')}</p>
                        <Button asChild variant="outline">
                            <Link to="/app/congregation">{t('app.congregation.open')}</Link>
                        </Button>
                    </CardContent>
                </Card>
            ) : null}

            <Card className="border-border/50 bg-card/50">
                <CardHeader>
                    <CardTitle>{t('app.dashboard.links.title')}</CardTitle>
                    <CardDescription>{t('app.dashboard.links.description')}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                    {links.map((link) => (
                        <Button key={link.to} className="w-full justify-start" variant="outline" asChild>
                            <Link to={link.to}>
                                <link.icon className="mr-2 h-4 w-4" />
                                {link.label}
                            </Link>
                        </Button>
                    ))}
                </CardContent>
            </Card>
        </div>
    );
}
