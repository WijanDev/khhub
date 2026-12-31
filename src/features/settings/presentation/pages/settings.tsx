import { useEffect, useState, type SubmitEvent } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import {
    changePassword,
    deleteUser,
    linkSocial,
    listAccounts,
    signOut,
    updateUser,
    useSession,
} from '@shared/infrastructure/lib/auth-client';
import { getSocialAuthConfigFn } from '@/functions/social-auth';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@shared/infrastructure/ui/card';
import { Button } from '@shared/infrastructure/ui/button';
import { Input } from '@shared/infrastructure/ui/input';
import { Label } from '@shared/infrastructure/ui/label';
import { Separator } from '@shared/infrastructure/ui/separator';
import { LanguageSwitcher } from '@shared/infrastructure/ui/language-switcher';
import { ChangePasswordWithConfirmSchema } from '@shared/types/auth';
import { UpdateProfileSchema } from '@shared/types/user';

export function SettingsPage() {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const { data: session } = useSession();
    const [name, setName] = useState(session?.user?.name || '');
    const [currentPassword, setCurrentPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [profileMessage, setProfileMessage] = useState('');
    const [passwordMessage, setPasswordMessage] = useState('');
    const [deleteMessage, setDeleteMessage] = useState('');
    const [confirmDelete, setConfirmDelete] = useState(false);
    const [savingProfile, setSavingProfile] = useState(false);
    const [savingPassword, setSavingPassword] = useState(false);
    const [deleting, setDeleting] = useState(false);
    const [googleEnabled, setGoogleEnabled] = useState(false);
    const [appleEnabled, setAppleEnabled] = useState(false);
    const [googleLinked, setGoogleLinked] = useState(false);
    const [appleLinked, setAppleLinked] = useState(false);
    const [linkingGoogle, setLinkingGoogle] = useState(false);
    const [linkingApple, setLinkingApple] = useState(false);
    const [socialMessage, setSocialMessage] = useState('');

    useEffect(() => {
        setName(session?.user?.name || '');
    }, [session?.user?.name]);

    useEffect(() => {
        getSocialAuthConfigFn()
            .then((config) => {
                setGoogleEnabled(Boolean(config.google));
                setAppleEnabled(Boolean(config.apple));
            })
            .catch(() => {
                setGoogleEnabled(false);
                setAppleEnabled(false);
            });
        listAccounts()
            .then((result) => {
                const accounts = Array.isArray(result.data) ? result.data : [];
                setGoogleLinked(accounts.some((account) => account.providerId === 'google'));
                setAppleLinked(accounts.some((account) => account.providerId === 'apple'));
            })
            .catch(() => {
                setGoogleLinked(false);
                setAppleLinked(false);
            });
    }, []);

    const handleProfileSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
        event.preventDefault();
        setProfileMessage('');
        const parsed = UpdateProfileSchema.safeParse({ name });
        if (!parsed.success || !parsed.data.name) {
            setProfileMessage(t(parsed.success ? 'validation.name.minLength' : parsed.error.issues[0]?.message || 'validation.name.minLength'));
            return;
        }
        setSavingProfile(true);
        try {
            const response = await updateUser({ name: parsed.data.name });
            if (response.error) {
                setProfileMessage(response.error.message || t('app.settings.profile.saveError'));
                return;
            }
            setProfileMessage(t('app.settings.profile.saved'));
        } catch {
            setProfileMessage(t('app.settings.profile.saveError'));
        } finally {
            setSavingProfile(false);
        }
    };

    const handlePasswordSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
        event.preventDefault();
        setPasswordMessage('');
        const parsed = ChangePasswordWithConfirmSchema.safeParse({
            currentPassword,
            newPassword,
            confirmPassword,
        });
        if (!parsed.success) {
            setPasswordMessage(t(parsed.error.issues[0]?.message || 'validation.password.mismatch'));
            return;
        }
        setSavingPassword(true);
        try {
            const response = await changePassword({
                currentPassword: parsed.data.currentPassword,
                newPassword: parsed.data.newPassword,
                revokeOtherSessions: true,
            });
            if (response.error) {
                setPasswordMessage(response.error.message || t('app.settings.security.updateError'));
                return;
            }
            setCurrentPassword('');
            setNewPassword('');
            setConfirmPassword('');
            setPasswordMessage(t('app.settings.security.updated'));
        } catch {
            setPasswordMessage(t('app.settings.security.updateError'));
        } finally {
            setSavingPassword(false);
        }
    };

    const handleLinkSocial = async (provider: 'google' | 'apple') => {
        setSocialMessage('');
        if (provider === 'google') {
            setLinkingGoogle(true);
        } else {
            setLinkingApple(true);
        }
        try {
            const response = await linkSocial({
                provider,
                callbackURL: '/app/settings',
                errorCallbackURL: '/app/settings',
            });
            if (response.error) {
                setSocialMessage(response.error.message || t('app.settings.social.linkError'));
            }
        } catch {
            setSocialMessage(t('app.settings.social.linkError'));
        } finally {
            setLinkingGoogle(false);
            setLinkingApple(false);
        }
    };

    const handleDelete = async () => {
        if (!confirmDelete) {
            setConfirmDelete(true);
            setDeleteMessage('');
            return;
        }
        setDeleting(true);
        setDeleteMessage('');
        try {
            const response = await deleteUser();
            if (response.error) {
                setDeleteMessage(response.error.message || t('app.settings.danger.deleteError'));
                setConfirmDelete(false);
                return;
            }
            await signOut();
            await navigate({ to: '/auth/signin' });
        } catch {
            setDeleteMessage(t('app.settings.danger.deleteError'));
            setConfirmDelete(false);
        } finally {
            setDeleting(false);
        }
    };

    return (
        <div className="space-y-8">
            <div>
                <h1 className="text-3xl font-bold tracking-tight">{t('app.settings.title')}</h1>
                <p className="text-muted-foreground">{t('app.settings.description')}</p>
            </div>

            <Card className="border-border/50 bg-card/50">
                <CardHeader>
                    <CardTitle>{t('app.settings.profile.title')}</CardTitle>
                    <CardDescription>{t('app.settings.profile.description')}</CardDescription>
                </CardHeader>
                <CardContent>
                    <form className="space-y-4" onSubmit={handleProfileSubmit}>
                        <div className="space-y-2">
                            <Label htmlFor="name">{t('app.settings.profile.name')}</Label>
                            <Input
                                id="name"
                                value={name}
                                onChange={(event) => setName(event.target.value)}
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="email">{t('app.settings.profile.email')}</Label>
                            <Input id="email" type="email" value={session?.user?.email || ''} disabled />
                            <p className="text-xs text-muted-foreground">
                                {t('app.settings.profile.emailHint')}
                            </p>
                        </div>
                        <div className="space-y-2">
                            <Label>{t('app.settings.profile.language')}</Label>
                            <LanguageSwitcher />
                        </div>
                        {profileMessage ? <p className="text-sm">{profileMessage}</p> : null}
                        <Button type="submit" disabled={savingProfile}>
                            {t('app.settings.profile.save')}
                        </Button>
                    </form>
                </CardContent>
            </Card>

            {googleEnabled || appleEnabled ? (
                <Card className="border-border/50 bg-card/50">
                    <CardHeader>
                        <CardTitle>{t('app.settings.social.title')}</CardTitle>
                        <CardDescription>{t('app.settings.social.description')}</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        {googleEnabled ? (
                            <div className="space-y-2">
                                <p className="text-sm text-muted-foreground">
                                    {googleLinked
                                        ? t('app.settings.social.linked')
                                        : t('app.settings.social.notLinked')}
                                </p>
                                {googleLinked ? null : (
                                    <Button
                                        type="button"
                                        disabled={linkingGoogle}
                                        onClick={() => void handleLinkSocial('google')}
                                    >
                                        {t('app.settings.social.linkGoogle')}
                                    </Button>
                                )}
                            </div>
                        ) : null}
                        {appleEnabled ? (
                            <div className="space-y-2">
                                <p className="text-sm text-muted-foreground">
                                    {appleLinked
                                        ? t('app.settings.social.appleLinked')
                                        : t('app.settings.social.appleNotLinked')}
                                </p>
                                {appleLinked ? null : (
                                    <Button
                                        type="button"
                                        disabled={linkingApple}
                                        onClick={() => void handleLinkSocial('apple')}
                                    >
                                        {t('app.settings.social.linkApple')}
                                    </Button>
                                )}
                            </div>
                        ) : null}
                        {socialMessage ? <p className="text-sm">{socialMessage}</p> : null}
                    </CardContent>
                </Card>
            ) : null}

            <Card className="border-border/50 bg-card/50">
                <CardHeader>
                    <CardTitle>{t('app.settings.security.title')}</CardTitle>
                    <CardDescription>{t('app.settings.security.description')}</CardDescription>
                </CardHeader>
                <CardContent>
                    <form className="space-y-4" onSubmit={handlePasswordSubmit}>
                        <div className="space-y-2">
                            <Label htmlFor="current-password">{t('app.settings.security.currentPassword')}</Label>
                            <Input
                                id="current-password"
                                type="password"
                                value={currentPassword}
                                onChange={(event) => setCurrentPassword(event.target.value)}
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="new-password">{t('app.settings.security.newPassword')}</Label>
                            <Input
                                id="new-password"
                                type="password"
                                value={newPassword}
                                onChange={(event) => setNewPassword(event.target.value)}
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="confirm-password">{t('app.settings.security.confirmPassword')}</Label>
                            <Input
                                id="confirm-password"
                                type="password"
                                value={confirmPassword}
                                onChange={(event) => setConfirmPassword(event.target.value)}
                            />
                        </div>
                        {passwordMessage ? <p className="text-sm">{passwordMessage}</p> : null}
                        <Button type="submit" disabled={savingPassword}>
                            {t('app.settings.security.update')}
                        </Button>
                    </form>
                </CardContent>
            </Card>

            <Card className="border-destructive/50 bg-card/50">
                <CardHeader>
                    <CardTitle className="text-destructive">{t('app.settings.danger.title')}</CardTitle>
                    <CardDescription>{t('app.settings.danger.description')}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    <Separator />
                    <div className="flex items-center justify-between gap-4">
                        <div>
                            <p className="font-medium">{t('app.settings.danger.deleteAccount')}</p>
                            <p className="text-sm text-muted-foreground">
                                {t('app.settings.danger.deleteAccountDescription')}
                            </p>
                        </div>
                        <Button
                            type="button"
                            variant="destructive"
                            disabled={deleting}
                            onClick={() => void handleDelete()}
                        >
                            {confirmDelete
                                ? t('app.settings.danger.confirmDelete')
                                : t('app.settings.danger.deleteAccount')}
                        </Button>
                    </div>
                    {deleteMessage ? <p className="text-sm text-destructive">{deleteMessage}</p> : null}
                </CardContent>
            </Card>
        </div>
    );
}
