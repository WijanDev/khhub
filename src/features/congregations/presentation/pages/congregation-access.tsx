import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/infrastructure/ui/card';
import { Button } from '@/shared/infrastructure/ui/button';
import { Label } from '@/shared/infrastructure/ui/label';
import {
    activateCongregationFn,
    getCongregationAccessFn,
    listOwnCongregationMembersFn,
    replaceCoordinatorFn,
} from '@/functions/congregations';
import { roleLabelKey } from '@/shared/types/roles';

type Access = {
    kind: 'admin' | 'waiting' | 'active' | 'archived' | 'none';
    registrationComplete: boolean;
    congregationActive: boolean;
    isCoordinator: boolean;
    tenant: { id: string; name: string; status: string } | null;
};

type Member = { userId: string; name: string; email: string; role: string; isElder: boolean };

export function CongregationAccessPage() {
    const { t } = useTranslation();
    const [access, setAccess] = useState<Access | null>(null);
    const [members, setMembers] = useState<Member[]>([]);
    const [successorUserId, setSuccessorUserId] = useState('');
    const [error, setError] = useState('');
    const [activating, setActivating] = useState(false);
    const [replacing, setReplacing] = useState(false);

    useEffect(() => {
        getCongregationAccessFn()
            .then((result) => setAccess(result as Access))
            .catch((loadError: unknown) => {
                setError(loadError instanceof Error ? loadError.message : t('app.congregation.loadError'));
            });
    }, [t]);

    useEffect(() => {
        if (!access?.isCoordinator || !access.tenant?.id || access.kind === 'archived') {
            setMembers([]);
            return;
        }
        listOwnCongregationMembersFn({ data: { tenantId: access.tenant.id } })
            .then((result) => {
                const nextMembers = result.members as Member[];
                setMembers(nextMembers);
                const successor = nextMembers.find(
                    (member) => member.role !== 'coordinator' && member.isElder,
                );
                setSuccessorUserId(successor?.userId ?? '');
            })
            .catch(() => setMembers([]));
    }, [access]);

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

    const handleReplace = async () => {
        if (!access?.tenant?.id || !successorUserId) {
            return;
        }
        setReplacing(true);
        setError('');
        try {
            await replaceCoordinatorFn({
                data: { tenantId: access.tenant.id, successorUserId },
            });
            const next = await getCongregationAccessFn();
            setAccess(next as Access);
        } catch (replaceError) {
            setError(replaceError instanceof Error ? replaceError.message : t('app.congregation.replaceError'));
        } finally {
            setReplacing(false);
        }
    };

    if (error && !access) {
        return <p className="text-sm text-destructive">{error}</p>;
    }

    if (!access) {
        return <p className="text-muted-foreground">{t('common.loading')}</p>;
    }

    const successors = members.filter((member) => member.role !== 'coordinator' && member.isElder);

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
                            : access.kind === 'active' && access.congregationActive
                              ? t('app.congregation.activeTitle')
                              : access.kind === 'active'
                                ? t('app.congregation.title')
                                : access.kind === 'archived'
                                  ? t('app.congregation.archivedTitle')
                                  : access.kind === 'admin'
                                    ? t('app.congregation.adminTitle')
                                    : t('app.congregation.none')}
                    </CardTitle>
                    <CardDescription>
                        {access.kind === 'waiting'
                            ? t('app.congregation.waitingDescription')
                            : access.kind === 'active' && access.congregationActive
                              ? t('app.congregation.activeDescription')
                              : access.kind === 'active'
                                ? t('app.congregation.inactiveAdminDescription')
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
                    {access.isCoordinator &&
                    !access.congregationActive &&
                    access.kind !== 'waiting' &&
                    access.kind !== 'archived' ? (
                        <Button onClick={handleActivate} disabled={activating}>
                            {activating ? t('app.congregation.activating') : t('app.congregation.activate')}
                        </Button>
                    ) : null}
                    {access.isCoordinator && access.kind !== 'archived' && successors.length > 0 ? (
                        <div className="flex flex-wrap items-end gap-2">
                            <div className="space-y-2">
                                <Label htmlFor="successor-coordinator">{t('app.congregation.replaceCoordinator')}</Label>
                                <select
                                    id="successor-coordinator"
                                    className="border-input h-9 rounded-md border bg-transparent px-3 text-sm"
                                    value={successorUserId}
                                    onChange={(event) => setSuccessorUserId(event.target.value)}
                                >
                                    {successors.map((member) => (
                                        <option key={member.userId} value={member.userId}>
                                            {member.name} ({t(roleLabelKey(member.role) ?? 'roles.member')})
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <Button onClick={handleReplace} disabled={replacing}>
                                {t('app.congregation.replaceCoordinator')}
                            </Button>
                        </div>
                    ) : null}
                    {error ? <p className="text-sm text-destructive">{error}</p> : null}
                </CardContent>
            </Card>
        </div>
    );
}
