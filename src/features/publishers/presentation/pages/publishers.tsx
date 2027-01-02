import { useEffect, useState, type SubmitEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/infrastructure/ui/card';
import { Button } from '@/shared/infrastructure/ui/button';
import { Input } from '@/shared/infrastructure/ui/input';
import { Label } from '@/shared/infrastructure/ui/label';
import { getCurrentTenantFn } from '@/functions/tenancy';
import { listCongregationsFn } from '@/functions/congregations';
import {
  createPublisherFn,
  linkPublisherLoginFn,
  listPublisherLoginsFn,
  listPublishersFn,
  markPublisherInactiveFn,
  unlinkPublisherLoginFn,
  updatePublisherFn,
} from '@/functions/publishers';
import { useSession } from '@/shared/infrastructure/lib/auth-client';
import { isGlobalAdminRole } from '@/shared/types/roles';

type PublisherRow = {
  id: string;
  displayName: string;
  email: string | null;
  phone: string | null;
  notes: string | null;
  linkedUserId: string | null;
  status: 'active' | 'inactive';
};

type LoginOption = {
  userId: string;
  name: string;
  email: string;
};

export function PublishersPage() {
  const { t } = useTranslation();
  const { data: session } = useSession();
  const isAdmin = isGlobalAdminRole(session?.user?.role);
  const [tenantId, setTenantId] = useState('');
  const [congregations, setCongregations] = useState<Array<{ id: string; name: string }>>([]);
  const [publishers, setPublishers] = useState<PublisherRow[]>([]);
  const [logins, setLogins] = useState<LoginOption[]>([]);
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [linkUserId, setLinkUserId] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const load = async (nextTenantId?: string) => {
    setError('');
    const current = await getCurrentTenantFn();
    let scopedTenantId = nextTenantId || current.tenant?.id || '';
    if (isAdmin && !scopedTenantId) {
      const listed = await listCongregationsFn();
      setCongregations(listed.congregations.map((item) => ({ id: item.id, name: item.name })));
      scopedTenantId = listed.congregations[0]?.id ?? '';
    }
    setTenantId(scopedTenantId);
    if (!scopedTenantId) {
      throw new Error('Forbidden: coordinator required');
    }
    const [listedPublishers, listedLogins] = await Promise.all([
      listPublishersFn({ data: { tenantId: scopedTenantId } }),
      listPublisherLoginsFn({ data: { tenantId: scopedTenantId } }),
    ]);
    setPublishers(listedPublishers.publishers);
    setLogins(listedLogins.logins);
  };

  useEffect(() => {
    load()
      .catch((loadError: unknown) => {
        setError(loadError instanceof Error ? loadError.message : t('app.publishers.loadError'));
      })
      .finally(() => setLoading(false));
  }, [t]);

  const refresh = async () => {
    await load(tenantId);
  };

  const handleCreate = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    try {
      if (editingId) {
        await updatePublisherFn({
          data: { tenantId, id: editingId, displayName, email, phone, notes },
        });
        setEditingId(null);
      } else {
        await createPublisherFn({
          data: { tenantId, displayName, email, phone, notes },
        });
      }
      setDisplayName('');
      setEmail('');
      setPhone('');
      setNotes('');
      await refresh();
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : t('app.publishers.saveError'));
    }
  };

  if (loading) {
    return <p className="text-muted-foreground">{t('common.loading')}</p>;
  }

  if (error.startsWith('Forbidden') || error === 'Unauthorized') {
    throw new Error(error === 'Unauthorized' ? 'Forbidden: coordinator required' : error);
  }

  if (error && publishers.length === 0 && !tenantId) {
    throw new Error('Forbidden: coordinator required');
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">{t('app.publishers.title')}</h1>
        <p className="text-muted-foreground">{t('app.publishers.description')}</p>
      </div>

      {isAdmin && congregations.length > 0 ? (
        <div className="space-y-2">
          <Label htmlFor="publisher-tenant">{t('app.publishers.congregation')}</Label>
          <select
            id="publisher-tenant"
            className="border-input h-9 w-full rounded-md border bg-transparent px-3 text-sm"
            value={tenantId}
            onChange={(event) => {
              const next = event.target.value;
              setTenantId(next);
              void load(next).catch((loadError: unknown) => {
                setError(loadError instanceof Error ? loadError.message : t('app.publishers.loadError'));
              });
            }}
          >
            {congregations.map((congregation) => (
              <option key={congregation.id} value={congregation.id}>
                {congregation.name}
              </option>
            ))}
          </select>
        </div>
      ) : null}

      <Card className="border-border bg-card">
        <CardHeader>
          <CardTitle>{editingId ? t('app.publishers.editTitle') : t('app.publishers.createTitle')}</CardTitle>
          <CardDescription>{t('app.publishers.formDescription')}</CardDescription>
        </CardHeader>
        <CardContent>
          <form className="space-y-4" onSubmit={handleCreate}>
            <div className="space-y-2">
              <Label htmlFor="publisher-display-name">{t('app.publishers.displayName')}</Label>
              <Input
                id="publisher-display-name"
                value={displayName}
                onChange={(event) => setDisplayName(event.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="publisher-email">{t('app.publishers.email')}</Label>
              <Input
                id="publisher-email"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="publisher-phone">{t('app.publishers.phone')}</Label>
              <Input
                id="publisher-phone"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="publisher-notes">{t('app.publishers.notes')}</Label>
              <Input
                id="publisher-notes"
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
              />
            </div>
            {error ? <p className="text-sm text-destructive">{error}</p> : null}
            <Button type="submit">{editingId ? t('app.publishers.save') : t('app.publishers.create')}</Button>
          </form>
        </CardContent>
      </Card>

      <Card className="border-border bg-card">
        <CardHeader>
          <CardTitle>{t('app.publishers.listTitle')}</CardTitle>
          <CardDescription>{t('app.publishers.listDescription')}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {publishers.length === 0 ? (
            <p className="text-muted-foreground">{t('app.publishers.empty')}</p>
          ) : (
            publishers.map((publisher) => (
              <div key={publisher.id} className="space-y-3 rounded-lg border border-border p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-medium">{publisher.displayName}</p>
                    <p className="text-sm text-muted-foreground">
                      {publisher.status === 'inactive'
                        ? t('app.publishers.inactive')
                        : t('app.publishers.active')}
                      {publisher.linkedUserId
                        ? ` · ${t('app.publishers.linked')}`
                        : ` · ${t('app.publishers.noLogin')}`}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        setEditingId(publisher.id);
                        setDisplayName(publisher.displayName);
                        setEmail(publisher.email ?? '');
                        setPhone(publisher.phone ?? '');
                        setNotes(publisher.notes ?? '');
                      }}
                    >
                      {t('app.publishers.edit')}
                    </Button>
                    {publisher.status === 'active' ? (
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => {
                          void markPublisherInactiveFn({ data: { tenantId, id: publisher.id } })
                            .then(() => refresh())
                            .catch((markError: unknown) => {
                              setError(
                                markError instanceof Error
                                  ? markError.message
                                  : t('app.publishers.saveError'),
                              );
                            });
                        }}
                      >
                        {t('app.publishers.markInactive')}
                      </Button>
                    ) : null}
                  </div>
                </div>
                <div className="flex flex-wrap items-end gap-2">
                  {publisher.linkedUserId ? (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        void unlinkPublisherLoginFn({
                          data: { tenantId, publisherId: publisher.id },
                        })
                          .then(() => refresh())
                          .catch((unlinkError: unknown) => {
                            setError(
                              unlinkError instanceof Error
                                ? unlinkError.message
                                : t('app.publishers.saveError'),
                            );
                          });
                      }}
                    >
                      {t('app.publishers.unlink')}
                    </Button>
                  ) : (
                    <>
                      <div className="space-y-2">
                        <Label htmlFor={`link-${publisher.id}`}>{t('app.publishers.linkLogin')}</Label>
                        <select
                          id={`link-${publisher.id}`}
                          className="border-input h-9 rounded-md border bg-transparent px-3 text-sm"
                          value={linkUserId[publisher.id] ?? ''}
                          onChange={(event) =>
                            setLinkUserId((current) => ({
                              ...current,
                              [publisher.id]: event.target.value,
                            }))
                          }
                        >
                          <option value="">{t('app.publishers.chooseLogin')}</option>
                          {logins.map((login) => (
                            <option key={login.userId} value={login.userId}>
                              {login.name} ({login.email})
                            </option>
                          ))}
                        </select>
                      </div>
                      <Button
                        type="button"
                        disabled={!linkUserId[publisher.id]}
                        onClick={() => {
                          const userId = linkUserId[publisher.id];
                          if (!userId) {
                            return;
                          }
                          void linkPublisherLoginFn({
                            data: { tenantId, publisherId: publisher.id, userId },
                          })
                            .then(() => refresh())
                            .catch((linkError: unknown) => {
                              setError(
                                linkError instanceof Error
                                  ? linkError.message
                                  : t('app.publishers.saveError'),
                              );
                            });
                        }}
                      >
                        {t('app.publishers.link')}
                      </Button>
                    </>
                  )}
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
