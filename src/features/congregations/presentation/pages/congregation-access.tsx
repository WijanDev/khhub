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

type Translate = (key: string) => string;

function accessHeading(access: Access, t: Translate): string {
    if (access.kind === 'admin') {
        return t('app.congregation.adminTitle');
    }
    return access.tenant?.name ?? t('app.congregation.none');
}

function accessTitle(access: Access, t: Translate): string {
    if (access.kind === 'waiting') {
        return t('app.congregation.waitingTitle');
    }
    if (access.kind === 'active') {
        return access.congregationActive ? t('app.congregation.activeTitle') : t('app.congregation.title');
    }
    if (access.kind === 'archived') {
        return t('app.congregation.archivedTitle');
    }
    if (access.kind === 'admin') {
        return t('app.congregation.adminTitle');
    }
    return t('app.congregation.none');
}

function accessDescription(access: Access, t: Translate): string {
    if (access.kind === 'waiting') {
        return t('app.congregation.waitingDescription');
    }
    if (access.kind === 'active') {
        return access.congregationActive
            ? t('app.congregation.activeDescription')
            : t('app.congregation.inactiveAdminDescription');
    }
    if (access.kind === 'archived') {
        return t('app.congregation.archivedDescription');
    }
    if (access.kind === 'admin') {
        return t('app.congregation.adminDescription');
    }
    return t('app.congregation.noneDescription');
}

function WaitingPanel({
    access,
    activating,
    onActivate,
    t,
}: Readonly<{
    access: Access;
    activating: boolean;
    onActivate: () => void;
    t: Translate;
}>) {
    if (access.kind !== 'waiting') {
        return null;
    }

    return (
        <>
            <p>{t('app.congregation.registrationComplete')}</p>
            <p>{t('app.congregation.notYetActive')}</p>
            {access.isCoordinator ? (
                <Button onClick={onActivate} disabled={activating}>
                    {activating ? t('app.congregation.activating') : t('app.congregation.activate')}
                </Button>
            ) : (
                <p className="text-sm text-muted-foreground">{t('app.congregation.waitForCoordinator')}</p>
            )}
        </>
    );
}

function InactiveActivateButton({
    access,
    activating,
    onActivate,
    t,
}: Readonly<{
    access: Access;
    activating: boolean;
    onActivate: () => void;
    t: Translate;
}>) {
    if (!access.isCoordinator || access.congregationActive || access.kind === 'waiting' || access.kind === 'archived') {
        return null;
    }

    return (
        <Button onClick={onActivate} disabled={activating}>
            {activating ? t('app.congregation.activating') : t('app.congregation.activate')}
        </Button>
    );
}

function ReplaceCoordinatorForm({
    access,
    successors,
    successorUserId,
    replacing,
    onSuccessorChange,
    onReplace,
    t,
}: Readonly<{
    access: Access;
    successors: Member[];
    successorUserId: string;
    replacing: boolean;
    onSuccessorChange: (userId: string) => void;
    onReplace: () => void;
    t: Translate;
}>) {
    if (!access.isCoordinator || access.kind === 'archived' || successors.length === 0) {
        return null;
    }

    return (
        <div className="flex flex-wrap items-end gap-2">
            <div className="space-y-2">
                <Label htmlFor="successor-coordinator">{t('app.congregation.replaceCoordinator')}</Label>
                <select
                    id="successor-coordinator"
                    className="border-input h-9 rounded-md border bg-transparent px-3 text-sm"
                    value={successorUserId}
                    onChange={(event) => onSuccessorChange(event.target.value)}
                >
                    {successors.map((member) => (
                        <option key={member.userId} value={member.userId}>
                            {member.name} ({t(roleLabelKey(member.role) ?? 'roles.member')})
                        </option>
                    ))}
                </select>
            </div>
            <Button onClick={onReplace} disabled={replacing}>
                {t('app.congregation.replaceCoordinator')}
            </Button>
        </div>
    );
}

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
                <p className="text-muted-foreground">{accessHeading(access, t)}</p>
            </div>
            <Card className="border-border/50 bg-card/50">
                <CardHeader>
                    <CardTitle>{accessTitle(access, t)}</CardTitle>
                    <CardDescription>{accessDescription(access, t)}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    <WaitingPanel access={access} activating={activating} onActivate={handleActivate} t={t} />
                    <InactiveActivateButton
                        access={access}
                        activating={activating}
                        onActivate={handleActivate}
                        t={t}
                    />
                    <ReplaceCoordinatorForm
                        access={access}
                        successors={successors}
                        successorUserId={successorUserId}
                        replacing={replacing}
                        onSuccessorChange={setSuccessorUserId}
                        onReplace={handleReplace}
                        t={t}
                    />
                    {error ? <p className="text-sm text-destructive">{error}</p> : null}
                </CardContent>
            </Card>
        </div>
    );
}
