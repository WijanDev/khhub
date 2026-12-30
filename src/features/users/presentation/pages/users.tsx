import { useTranslation } from 'react-i18next';
import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/infrastructure/ui/card';
import { Button } from '@/shared/infrastructure/ui/button';
import { Plus, RefreshCw, Users, Trash2, Trash } from 'lucide-react';
import { useUsersSuspense, userKeys, useDeleteUser, useUpdateUser, prefetchUsers } from '@/shared/infrastructure/lib/queries/users';
import { Checkbox } from '@/shared/infrastructure/ui/checkbox';
import { purgeCache } from '@/functions/cache';
import { getQueryClientFromContext } from '@/shared/infrastructure/lib/router-utils';
import type { MyRouterContext } from '@/shared/presentation/routing/root';
import { roleLabelKey } from '@/shared/types/roles';
import { Link } from '@tanstack/react-router';

export async function usersLoader({ context }: { context: MyRouterContext }) {
    // Prefetch users data in the loader
    const queryClient = getQueryClientFromContext(context);
    if (queryClient) {
        await prefetchUsers(queryClient);
    }
}

export function UsersListPage() {
    const { t } = useTranslation();
    const queryClient = useQueryClient();
    const deleteUserMutation = useDeleteUser();
    const updateUserMutation = useUpdateUser();
    const [deletingUserId, setDeletingUserId] = useState<string | null>(null);
    const [updatingUserId, setUpdatingUserId] = useState<string | null>(null);
    const [purgingCache, setPurgingCache] = useState(false);
    // Get data with suspense (uses prefetched data from loader)
    const { data } = useUsersSuspense();
    const users = data.users;

    const handleDelete = async (userId: string, userName: string) => {
        if (!confirm(`Are you sure you want to delete ${userName}? This will send them an email notification.`)) {
            return;
        }

        setDeletingUserId(userId);
        try {
            await deleteUserMutation.mutateAsync(userId);
        } catch (error) {
            console.error('Failed to delete user:', error);
            alert('Failed to delete user. Please try again.');
        } finally {
            setDeletingUserId(null);
        }
    };

    const handleBan = async (userId: string, banned: boolean) => {
        setUpdatingUserId(userId);
        try {
            await updateUserMutation.mutateAsync({ id: userId, banned: !banned });
        } catch (error) {
            console.error('Failed to update ban:', error);
            alert(t('app.users.banError'));
        } finally {
            setUpdatingUserId(null);
        }
    };

    const handleNameAdmin = async (userId: string) => {
        setUpdatingUserId(userId);
        try {
            await updateUserMutation.mutateAsync({ id: userId, role: 'admin' });
        } catch (error) {
            console.error('Failed to name admin:', error);
            alert(t('app.users.adminError'));
        } finally {
            setUpdatingUserId(null);
        }
    };

    const handlePurgeCache = async () => {
        if (!confirm(t('app.users.purgeCacheConfirm'))) {
            return;
        }

        setPurgingCache(true);
        try {
            await purgeCache();
            // Invalidate and refetch users
            await queryClient.invalidateQueries({ queryKey: userKeys.list() });
            alert(t('app.users.purgeCacheSuccess'));
        } catch (error) {
            console.error('Failed to purge cache:', error);
            alert(t('app.users.purgeCacheError'));
        } finally {
            setPurgingCache(false);
        }
    };

    return (
        <div className="space-y-8">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">{t('app.users.title')}</h1>
                    <p className="text-muted-foreground">{t('app.users.description')}</p>
                </div>
                <div className="flex gap-2">
                    <Button
                        variant="outline"
                        size="icon"
                        onClick={() => queryClient.invalidateQueries({ queryKey: userKeys.list() })}
                        title={t('app.users.refresh')}
                    >
                        <RefreshCw className="h-4 w-4" />
                    </Button>
                    <Button
                        variant="outline"
                        size="icon"
                        onClick={handlePurgeCache}
                        disabled={purgingCache}
                        title={t('app.users.purgeCache')}
                    >
                        {purgingCache ? (
                            <RefreshCw className="h-4 w-4 animate-spin" />
                        ) : (
                            <Trash className="h-4 w-4" />
                        )}
                    </Button>
                    <Button asChild>
                        <Link to="/app/invitations">
                            <Plus className="mr-2 h-4 w-4" />
                            {t('app.users.invite')}
                        </Link>
                    </Button>
                </div>
            </div>

            {/* Empty State */}
            {users.length === 0 && (
                <Card className="border-border/50 bg-card/50">
                    <CardContent className="p-8 text-center">
                        <Users className="mx-auto h-12 w-12 text-muted-foreground" />
                        <p className="mt-4 text-muted-foreground">{t('app.users.empty')}</p>
                        <Button className="mt-4" asChild>
                            <Link to="/app/invitations">
                                <Plus className="mr-2 h-4 w-4" />
                                {t('app.users.inviteFirst')}
                            </Link>
                        </Button>
                    </CardContent>
                </Card>
            )}

            {/* Users Table */}
            {users.length > 0 && (
                <Card className="border-border/50 bg-card/50">
                    <CardHeader>
                        <CardTitle>{t('app.users.all')}</CardTitle>
                        <CardDescription>
                            {t('app.users.allDescription')} ({t('app.users.total', { count: users.length })})
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="space-y-4">
                            {users.map((user) => {
                                const roleKey = roleLabelKey(user.role);
                                return (
                                <div
                                    key={user.id}
                                    className="flex items-center justify-between rounded-lg border border-border/40 p-4"
                                >
                                    <div className="flex items-center gap-4">
                                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary">
                                            {user.image ? (
                                                <img
                                                    src={user.image}
                                                    alt={user.name}
                                                    className="h-10 w-10 rounded-full object-cover"
                                                />
                                            ) : (
                                                user.name?.charAt(0).toUpperCase() || '?'
                                            )}
                                        </div>
                                        <div>
                                            <p className="font-medium">{user.name}</p>
                                            <p className="text-sm text-muted-foreground">{user.email}</p>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-4">
                                        <div className="flex items-center gap-2" title={user.emailVerified ? t('app.users.emailVerified') : t('app.users.emailNotVerified')}>
                                            <Checkbox checked={user.emailVerified === true} disabled={true} />
                                            <span className="text-xs text-muted-foreground">
                                                {user.emailVerified ? t('app.users.verified') : t('app.users.notVerified')}
                                            </span>
                                        </div>
                                        <span className="rounded-full bg-accent px-2 py-1 text-xs font-medium">
                                            {roleKey ? t(roleKey) : user.role || 'user'}
                                        </span>
                                        <span
                                            className={`rounded-full px-2 py-1 text-xs font-medium ${user.banned === true
                                                ? 'bg-red-500/10 text-red-500'
                                                : 'bg-green-500/10 text-green-500'
                                                }`}
                                        >
                                            {user.banned === true ? 'banned' : 'active'}
                                        </span>
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            onClick={() => handleBan(user.id, user.banned === true)}
                                            disabled={updatingUserId === user.id}
                                        >
                                            {user.banned === true ? t('app.users.unban') : t('app.users.ban')}
                                        </Button>
                                        {user.role !== 'admin' ? (
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                onClick={() => handleNameAdmin(user.id)}
                                                disabled={updatingUserId === user.id}
                                            >
                                                {t('app.users.nameAdmin')}
                                            </Button>
                                        ) : null}
                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            onClick={() => handleDelete(user.id, user.name)}
                                            disabled={deletingUserId === user.id}
                                            className="text-red-500 hover:text-red-600 hover:bg-red-500/10"
                                        >
                                            {deletingUserId === user.id ? (
                                                <RefreshCw className="h-4 w-4 animate-spin" />
                                            ) : (
                                                <Trash2 className="h-4 w-4" />
                                            )}
                                        </Button>
                                    </div>
                                </div>
                                );
                            })}
                        </div>
                    </CardContent>
                </Card>
            )}
        </div>
    );
}
