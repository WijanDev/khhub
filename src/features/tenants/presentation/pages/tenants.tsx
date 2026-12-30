import { useEffect, useState, type SubmitEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { useQueryClient } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@shared/infrastructure/ui/card';
import { Button } from '@shared/infrastructure/ui/button';
import { Input } from '@shared/infrastructure/ui/input';
import { Label } from '@shared/infrastructure/ui/label';
import { Building2, Plus, RefreshCw } from 'lucide-react';
import { useTenantsSuspense, tenantKeys } from '@shared/infrastructure/lib/queries/tenants';
import { useSession } from '@/shared/infrastructure/lib/auth-client';
import {
    activateCongregationFn,
    archiveCongregationFn,
    assignCoordinatorFn,
    createCongregationFn,
    listCongregationMembersFn,
    markCongregationElderFn,
    replaceCoordinatorFn,
    updateCongregationFn,
} from '@/functions/congregations';
import { roleLabelKey } from '@/shared/types/roles';

type Member = { userId: string; name: string; email: string; role: string; isElder: boolean };

export function TenantsListPage() {
    const { t } = useTranslation();
    const queryClient = useQueryClient();
    const { data: session } = useSession();
    const { data } = useTenantsSuspense();
    const selfId = session?.user?.id;
    const tenants = data.tenants;
    const [name, setName] = useState('');
    const [slug, setSlug] = useState('');
    const [editingId, setEditingId] = useState<string | null>(null);
    const [editingName, setEditingName] = useState('');
    const [membersByTenant, setMembersByTenant] = useState<Record<string, Member[]>>({});
    const [selectedMember, setSelectedMember] = useState<Record<string, string>>({});
    const [error, setError] = useState('');
    const [busyId, setBusyId] = useState<string | null>(null);

    const tenantColorMap = new Map<string | null, string>([
        ['active', 'bg-green-500/10 text-green-500'],
        ['suspended', 'bg-red-500/10 text-red-500'],
        ['inactive', 'bg-yellow-500/10 text-yellow-500'],
        ['archived', 'bg-gray-500/10 text-gray-500'],
        [null, 'bg-gray-500/10 text-gray-500'],
    ]);

    const refresh = async () => {
        await queryClient.invalidateQueries({ queryKey: tenantKeys.list() });
    };

    const loadMembers = async (tenantId: string) => {
        const result = await listCongregationMembersFn({ data: { tenantId } });
        setMembersByTenant((current) => ({ ...current, [tenantId]: result.members }));
        const fallback = result.members.find(
            (member) => member.role !== 'coordinator' && member.isElder,
        );
        setSelectedMember((current) => ({
            ...current,
            [tenantId]: fallback?.userId ?? '',
        }));
    };

    useEffect(() => {
        tenants.forEach((tenant) => {
            void loadMembers(tenant.id).catch(() => undefined);
        });
        // Load members when the congregation list changes.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [tenants.map((tenant) => tenant.id).join(',')]);

    const handleCreate = async (event: SubmitEvent<HTMLFormElement>) => {
        event.preventDefault();
        setError('');
        try {
            await createCongregationFn({ data: { name, slug } });
            setName('');
            setSlug('');
            await refresh();
        } catch (createError) {
            setError(createError instanceof Error ? createError.message : t('app.tenants.saveError'));
        }
    };

    const handleEdit = async (tenantId: string) => {
        setError('');
        setBusyId(tenantId);
        try {
            await updateCongregationFn({ data: { id: tenantId, name: editingName } });
            setEditingId(null);
            await refresh();
        } catch (editError) {
            setError(editError instanceof Error ? editError.message : t('app.tenants.saveError'));
        } finally {
            setBusyId(null);
        }
    };

    const handleArchive = async (tenantId: string) => {
        if (!confirm(t('app.tenants.archiveConfirm'))) {
            return;
        }
        setBusyId(tenantId);
        try {
            await archiveCongregationFn({ data: { id: tenantId } });
            await refresh();
        } catch (archiveError) {
            setError(archiveError instanceof Error ? archiveError.message : t('app.tenants.saveError'));
        } finally {
            setBusyId(null);
        }
    };

    const handleMarkElder = async (tenantId: string, userId: string) => {
        setBusyId(tenantId);
        try {
            await markCongregationElderFn({ data: { tenantId, userId } });
            await loadMembers(tenantId);
        } catch (markError) {
            setError(markError instanceof Error ? markError.message : t('app.tenants.saveError'));
        } finally {
            setBusyId(null);
        }
    };

    const handleAssign = async (tenantId: string, hasCoordinator: boolean) => {
        const userId = selectedMember[tenantId];
        if (!userId) {
            return;
        }
        setBusyId(tenantId);
        try {
            if (hasCoordinator) {
                await replaceCoordinatorFn({ data: { tenantId, successorUserId: userId } });
            } else {
                await assignCoordinatorFn({ data: { tenantId, userId } });
            }
            await loadMembers(tenantId);
            await refresh();
        } catch (assignError) {
            setError(assignError instanceof Error ? assignError.message : t('app.tenants.saveError'));
        } finally {
            setBusyId(null);
        }
    };

    const handleActivate = async (tenantId: string) => {
        setBusyId(tenantId);
        try {
            await activateCongregationFn({ data: { tenantId } });
            await refresh();
        } catch (activateError) {
            setError(activateError instanceof Error ? activateError.message : t('app.tenants.saveError'));
        } finally {
            setBusyId(null);
        }
    };

    return (
        <div className="space-y-8">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">{t('app.tenants.title')}</h1>
                    <p className="text-muted-foreground">{t('app.tenants.description')}</p>
                </div>
                <Button
                    variant="outline"
                    size="icon"
                    onClick={() => queryClient.invalidateQueries({ queryKey: tenantKeys.list() })}
                >
                    <RefreshCw className="h-4 w-4" />
                </Button>
            </div>

            <Card className="border-border/50 bg-card/50">
                <CardHeader>
                    <CardTitle>{t('app.tenants.create')}</CardTitle>
                    <CardDescription>{t('app.tenants.createDescription')}</CardDescription>
                </CardHeader>
                <CardContent>
                    <form className="grid gap-4 md:grid-cols-3" onSubmit={handleCreate}>
                        <div className="space-y-2">
                            <Label htmlFor="congregation-name">{t('app.tenants.name')}</Label>
                            <Input
                                id="congregation-name"
                                value={name}
                                onChange={(event) => setName(event.target.value)}
                                required
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="congregation-slug">{t('app.tenants.slug')}</Label>
                            <Input
                                id="congregation-slug"
                                value={slug}
                                onChange={(event) => setSlug(event.target.value)}
                                required
                            />
                        </div>
                        <div className="flex items-end">
                            <Button type="submit">
                                <Plus className="mr-2 h-4 w-4" />
                                {t('app.tenants.create')}
                            </Button>
                        </div>
                    </form>
                    {error ? <p className="mt-3 text-sm text-destructive">{error}</p> : null}
                </CardContent>
            </Card>

            {tenants.length === 0 && (
                <Card className="border-border/50 bg-card/50">
                    <CardContent className="p-8 text-center">
                        <Building2 className="mx-auto h-12 w-12 text-muted-foreground" />
                        <p className="mt-4 text-muted-foreground">{t('app.tenants.empty')}</p>
                    </CardContent>
                </Card>
            )}

            {tenants.length > 0 && (
                <div className="grid gap-4">
                    {tenants.map((tenant) => {
                        const members = membersByTenant[tenant.id] ?? [];
                        const coordinator = members.find((member) => member.role === 'coordinator');
                        const candidates = members.filter(
                            (member) =>
                                member.role !== 'coordinator' &&
                                member.isElder &&
                                member.userId !== selfId,
                        );
                        return (
                            <Card key={tenant.id} className="border-border/50 bg-card/50">
                                <CardHeader className="flex flex-row items-center gap-4">
                                    <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10">
                                        <Building2 className="h-6 w-6 text-primary" />
                                    </div>
                                    <div className="flex-1">
                                        <CardTitle className="text-lg">{tenant.name}</CardTitle>
                                        <CardDescription>/{tenant.slug}</CardDescription>
                                    </div>
                                    <span
                                        className={`rounded-full px-2 py-1 text-xs font-medium ${tenantColorMap.get(tenant.status) || 'bg-green-500/10 text-green-500'}`}
                                    >
                                        {t(`app.tenants.status.${tenant.status || 'inactive'}`)}
                                    </span>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    <p className="text-sm text-muted-foreground">
                                        {coordinator
                                            ? t('app.tenants.coordinatorAssigned', { name: coordinator.name })
                                            : t('app.tenants.coordinatorMissing')}
                                    </p>
                                    {editingId === tenant.id ? (
                                        <div className="flex flex-wrap gap-2">
                                            <Input
                                                value={editingName}
                                                onChange={(event) => setEditingName(event.target.value)}
                                            />
                                            <Button
                                                onClick={() => handleEdit(tenant.id)}
                                                disabled={busyId === tenant.id}
                                            >
                                                {t('common.save')}
                                            </Button>
                                        </div>
                                    ) : null}
                                    <div className="flex flex-wrap gap-2">
                                        <Button
                                            variant="outline"
                                            onClick={() => {
                                                setEditingId(tenant.id);
                                                setEditingName(tenant.name);
                                            }}
                                        >
                                            {t('app.tenants.edit')}
                                        </Button>
                                        {tenant.status !== 'archived' ? (
                                            <Button
                                                variant="outline"
                                                onClick={() => handleArchive(tenant.id)}
                                                disabled={busyId === tenant.id}
                                            >
                                                {t('app.tenants.archive')}
                                            </Button>
                                        ) : null}
                                        {tenant.status === 'inactive' && coordinator ? (
                                            <Button
                                                variant="outline"
                                                onClick={() => handleActivate(tenant.id)}
                                                disabled={busyId === tenant.id}
                                            >
                                                {t('app.tenants.activateIfNeeded')}
                                            </Button>
                                        ) : null}
                                        <Button variant="outline" asChild>
                                            <Link to="/app/invitations">{t('app.tenants.invite')}</Link>
                                        </Button>
                                    </div>
                                    {tenant.status !== 'archived' && members.length > 0 ? (
                                        <ul className="space-y-2">
                                            {members.map((member) => (
                                                <li
                                                    key={member.userId}
                                                    className="flex flex-wrap items-center justify-between gap-2 text-sm"
                                                >
                                                    <span>
                                                        {member.name} ({t(roleLabelKey(member.role) ?? 'roles.member')})
                                                        {member.isElder ? ` · ${t('app.tenants.elder')}` : ''}
                                                    </span>
                                                    {!member.isElder && member.userId !== selfId ? (
                                                        <Button
                                                            variant="outline"
                                                            size="sm"
                                                            onClick={() => handleMarkElder(tenant.id, member.userId)}
                                                            disabled={busyId === tenant.id}
                                                        >
                                                            {t('app.tenants.markElder')}
                                                        </Button>
                                                    ) : null}
                                                </li>
                                            ))}
                                        </ul>
                                    ) : null}
                                    {tenant.status !== 'archived' && candidates.length > 0 ? (
                                        <div className="flex flex-wrap items-end gap-2">
                                            <div className="space-y-2">
                                                <Label htmlFor={`coordinator-${tenant.id}`}>
                                                    {coordinator
                                                        ? t('app.tenants.replaceCoordinator')
                                                        : t('app.tenants.assignCoordinator')}
                                                </Label>
                                                <select
                                                    id={`coordinator-${tenant.id}`}
                                                    className="border-input h-9 rounded-md border bg-transparent px-3 text-sm"
                                                    value={selectedMember[tenant.id] ?? ''}
                                                    onChange={(event) =>
                                                        setSelectedMember((current) => ({
                                                            ...current,
                                                            [tenant.id]: event.target.value,
                                                        }))
                                                    }
                                                >
                                                    {candidates.map((member) => (
                                                        <option key={member.userId} value={member.userId}>
                                                            {member.name} ({t(roleLabelKey(member.role) ?? 'roles.member')})
                                                        </option>
                                                    ))}
                                                </select>
                                            </div>
                                            <Button
                                                onClick={() => handleAssign(tenant.id, Boolean(coordinator))}
                                                disabled={busyId === tenant.id}
                                            >
                                                {coordinator
                                                    ? t('app.tenants.replaceCoordinator')
                                                    : t('app.tenants.assignCoordinator')}
                                            </Button>
                                        </div>
                                    ) : null}
                                </CardContent>
                            </Card>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
