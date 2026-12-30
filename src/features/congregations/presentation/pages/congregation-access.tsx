import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/infrastructure/ui/card';
import { Button } from '@/shared/infrastructure/ui/button';
import { activateCongregationFn, getCongregationAccessFn } from '@/functions/congregations';

type Access = {
    kind: 'admin' | 'waiting' | 'active' | 'archived' | 'none';
    registrationComplete: boolean;
    congregationActive: boolean;
    isCoordinator: boolean;
    tenant: { id: string; name: string; status: string } | null;
};

export function CongregationAccessPage() {
    const { t } = useTranslation();
    const [access, setAccess] = useState<Access | null>(null);
    const [error, setError] = useState('');
    const [activating, setActivating] = useState(false);

    useEffect(() => {
        getCongregationAccessFn()
            .then((result) => setAccess(result as Access))
            .catch((loadError: unknown) => {
                setError(loadError instanceof Error ? loadError.message : t('app.congregation.loadError'));
            });
    }, [t]);

    const handleActivate = async () => {
        if (!access?.tenant?.id) {
            return;
        }
        setActivating(true);
        setError('');
        try {
            await activateCongregationFn({ data: { tenantId: access.tenant.id } });
            const next = await getCongregationAccessFn();
            setAccess(next as Access);
        } catch (activateError) {
            setError(activateError instanceof Error ? activateError.message : t('app.congregation.activateError'));
        } finally {
            setActivating(false);
        }
    };

    if (error && !access) {
        return <p className="text-sm text-destructive">{error}</p>;
    }

    if (!access) {
        return <p className="text-muted-foreground">{t('common.loading')}</p>;
    }

    return (
        <div className="space-y-8">
            <div>
                <h1 className="text-3xl font-bold tracking-tight">{t('app.congregation.title')}</h1>
                <p className="text-muted-foreground">
                    {access.kind === 'admin'
                        ? t('app.congregation.adminTitle')
                        : (access.tenant?.name ?? t('app.congregation.none'))}
                </p>
            </div>
            <Card className="border-border/50 bg-card/50">
                <CardHeader>
                    <CardTitle>
                        {access.kind === 'waiting'
                            ? t('app.congregation.waitingTitle')
                            : access.kind === 'active'
                              ? t('app.congregation.activeTitle')
                              : access.kind === 'archived'
                                ? t('app.congregation.archivedTitle')
                                : access.kind === 'admin'
                                  ? t('app.congregation.adminTitle')
                                  : t('app.congregation.none')}
                    </CardTitle>
                    <CardDescription>
                        {access.kind === 'waiting'
                            ? t('app.congregation.waitingDescription')
                            : access.kind === 'active'
                              ? t('app.congregation.activeDescription')
                              : access.kind === 'archived'
                                ? t('app.congregation.archivedDescription')
                                : access.kind === 'admin'
                                  ? t('app.congregation.adminDescription')
                                  : t('app.congregation.noneDescription')}
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    {access.kind === 'waiting' ? (
                        <>
                            <p>{t('app.congregation.registrationComplete')}</p>
                            <p>{t('app.congregation.notYetActive')}</p>
                            {access.isCoordinator ? (
                                <Button onClick={handleActivate} disabled={activating}>
                                    {activating ? t('app.congregation.activating') : t('app.congregation.activate')}
                                </Button>
                            ) : (
                                <p className="text-sm text-muted-foreground">{t('app.congregation.waitForCoordinator')}</p>
                            )}
                        </>
                    ) : null}
                    {error ? <p className="text-sm text-destructive">{error}</p> : null}
                </CardContent>
            </Card>
        </div>
    );
}
