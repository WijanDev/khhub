import { Button } from "@/shared/infrastructure/ui/button";
import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { LayoutDashboard, Building2, Users, Settings, MailPlus, Landmark, BookUser } from "lucide-react";
import { useAppStore } from "@/shared/application/stores/app-store";
import { useSession } from "@/shared/infrastructure/lib/auth-client";
import { getCurrentTenantFn } from "@/functions/tenancy";
import { isGlobalAdminRole, isTenantCoordinatorRole } from "@/shared/types/roles";

export function AppNavigation() {
    const { closeSidebar } = useAppStore();
    const { t } = useTranslation();
    const { data: session } = useSession();
    const isAdmin = isGlobalAdminRole(session?.user?.role);
    const [hasMembership, setHasMembership] = useState(false);
    const [isCoordinator, setIsCoordinator] = useState(false);

    useEffect(() => {
        if (!session?.user) {
            setHasMembership(false);
            setIsCoordinator(false);
            return;
        }
        getCurrentTenantFn()
            .then((current) => {
                setHasMembership(Boolean(current.membership ?? current.tenant));
                setIsCoordinator(isTenantCoordinatorRole(current.membership?.role));
            })
            .catch(() => {
                setHasMembership(false);
                setIsCoordinator(false);
            });
    }, [session]);

    const canMaintainPublishers = isAdmin || isCoordinator;
    const sidebarLinks = [
        { to: '/app/dashboard', label: t('app.sidebar.dashboard'), icon: LayoutDashboard },
        ...(isAdmin
            ? [
                { to: '/app/tenants' as const, label: t('app.sidebar.tenants'), icon: Building2 },
                { to: '/app/users' as const, label: t('app.sidebar.users'), icon: Users },
                ...(hasMembership
                    ? [{ to: '/app/congregation' as const, label: t('app.sidebar.congregation'), icon: Landmark }]
                    : []),
            ]
            : [{ to: '/app/congregation' as const, label: t('app.sidebar.congregation'), icon: Landmark }]),
        ...(canMaintainPublishers
            ? [{ to: '/app/publishers' as const, label: t('app.sidebar.publishers'), icon: BookUser }]
            : []),
        { to: '/app/invitations', label: t('app.sidebar.invitations'), icon: MailPlus },
        { to: '/app/settings', label: t('app.sidebar.settings'), icon: Settings },
    ];

    return (
        <nav className="flex-1 space-y-1 p-4">
            {sidebarLinks.map((link) => (
                <Button
                    key={link.to}
                    variant="ghost"
                    className="w-full justify-start gap-3"
                    asChild
                >
                    <Link
                        to={link.to}
                        activeProps={{ className: 'bg-accent text-accent-foreground' }}
                        onClick={() => closeSidebar()}
                    >
                        <link.icon className="h-4 w-4" />
                        {link.label}
                    </Link>
                </Button>
            ))}
        </nav>
    )
}