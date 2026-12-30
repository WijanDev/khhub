import { useEffect, useState, type SubmitEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/infrastructure/ui/card';
import { Button } from '@/shared/infrastructure/ui/button';
import { Input } from '@/shared/infrastructure/ui/input';
import { Label } from '@/shared/infrastructure/ui/label';
import { createInvitationFn, getInvitationContextFn } from '@/functions/invitations';
import { roleLabelKey } from '@/shared/types/roles';

export function InvitationsPage() {
    const { t } = useTranslation();
    const [email, setEmail] = useState('');
    const [tenantId, setTenantId] = useState('');
    const [membershipRole, setMembershipRole] = useState<'member' | 'coordinator'>('member');
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [context, setContext] = useState<{
        canInvite: boolean;
        canAssignCoordinator: boolean;
        tenants: Array<{ id: string; name: string }>;
    } | null>(null);

    useEffect(() => {
        getInvitationContextFn()
            .then((result) => {
                setContext(result);
                if (result.tenants[0]?.id) {
                    setTenantId(result.tenants[0].id);
                }
            })
            .catch((loadError: unknown) => {
                setError(loadError instanceof Error ? loadError.message : t('app.invitations.loadError'));
            });
    }, [t]);

    if (context && !context.canInvite) {
        throw new Error('Forbidden: invitation not allowed');
    }

    const handleSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
        event.preventDefault();
        setError('');
        setSuccess('');
        setSubmitting(true);
        try {
            await createInvitationFn({
                data: {
                    email,
                    tenantId,
                    membershipRole: context?.canAssignCoordinator ? membershipRole : 'member',
                },
            });
            setSuccess(t('app.invitations.sent', { email }));
            setEmail('');
        } catch (submitError) {
            setError(submitError instanceof Error ? submitError.message : t('app.invitations.sendError'));
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="space-y-8">
            <div>
                <h1 className="text-3xl font-bold tracking-tight">{t('app.invitations.title')}</h1>
                <p className="text-muted-foreground">{t('app.invitations.description')}</p>
            </div>
            <Card className="border-border/50 bg-card/50">
                <CardHeader>
                    <CardTitle>{t('app.invitations.formTitle')}</CardTitle>
                    <CardDescription>{t('app.invitations.formDescription')}</CardDescription>
                </CardHeader>
                <CardContent>
                    <form className="space-y-4" onSubmit={handleSubmit}>
                        <div className="space-y-2">
                            <Label htmlFor="invite-email">{t('auth.signUp.email')}</Label>
                            <Input
                                id="invite-email"
                                type="email"
                                value={email}
                                onChange={(event) => setEmail(event.target.value)}
                                required
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="invite-tenant">{t('app.invitations.congregation')}</Label>
                            <select
                                id="invite-tenant"
                                className="border-input h-9 w-full rounded-md border bg-transparent px-3 text-sm"
                                value={tenantId}
                                onChange={(event) => setTenantId(event.target.value)}
                                required
                            >
                                {(context?.tenants ?? []).map((tenant) => (
                                    <option key={tenant.id} value={tenant.id}>
                                        {tenant.name}
                                    </option>
                                ))}
                            </select>
                        </div>
                        {context?.canAssignCoordinator ? (
                            <div className="space-y-2">
                                <Label htmlFor="invite-role">{t('app.invitations.role')}</Label>
                                <select
                                    id="invite-role"
                                    className="border-input h-9 w-full rounded-md border bg-transparent px-3 text-sm"
                                    value={membershipRole}
                                    onChange={(event) =>
                                        setMembershipRole(event.target.value as 'member' | 'coordinator')
                                    }
                                >
                                    <option value="member">{t('app.invitations.publisher')}</option>
                                    <option value="coordinator">
                                        {t(roleLabelKey('coordinator') ?? 'roles.coordinator')}
                                    </option>
                                </select>
                            </div>
                        ) : (
                            <p className="text-sm text-muted-foreground">{t('app.invitations.publisherOnly')}</p>
                        )}
                        {error ? <p className="text-sm text-destructive">{error}</p> : null}
                        {success ? <p className="text-sm text-primary">{success}</p> : null}
                        <Button type="submit" disabled={submitting || !tenantId}>
                            {submitting ? t('app.invitations.sending') : t('app.invitations.send')}
                        </Button>
                    </form>
                </CardContent>
            </Card>
        </div>
    );
}
