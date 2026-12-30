import { Link, getRouteApi } from '@tanstack/react-router';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useForm } from '@tanstack/react-form';
import { z } from 'zod';
import { SignUpSchema } from '@shared/types/auth';
import { zodFieldValidator, zodValidator } from '@shared/infrastructure/lib/form-utils';
import { AuthFormSubmit } from '@auth/presentation/ui/auth-form-submit';
import { BaseAuthForm } from '@auth/presentation/ui/base-auth-form';
import { BaseAuthField } from '@auth/presentation/ui/base-auth-field';
import { ConfirmPasswordField } from '@auth/presentation/ui/confirm-password-field';
import { AuthCard } from '@auth/presentation/ui/auth-card';
import { Button } from '@/shared/infrastructure/ui/button';
import { acceptInvitationFn, previewInvitationFn } from '@/functions/invitations';

const InviteFormSchema = SignUpSchema.omit({ email: true })
    .extend({
        confirmPassword: z.string(),
    })
    .refine((data) => data.password === data.confirmPassword, {
        message: 'validation.password.mismatch',
        path: ['confirmPassword'],
    });

export function validateInviteSearch(search: Record<string, unknown>) {
    return {
        token: (search.token as string) || '',
    };
}

export function InviteAcceptPage() {
    const { t } = useTranslation();
    const routeApi = getRouteApi('/auth/invite');
    const { token } = routeApi.useSearch();
    const [serverError, setServerError] = useState('');
    const [accepted, setAccepted] = useState(false);
    const [preview, setPreview] = useState<{
        email: string;
        tenantName: string;
        accountExists: boolean;
    } | null>(null);

    useEffect(() => {
        let cancelled = false;
        previewInvitationFn({ data: { token } })
            .then((result) => {
                if (!cancelled) {
                    setPreview(result.invitation);
                }
            })
            .catch(() => {
                if (!cancelled) {
                    setServerError(t('auth.invite.invalid'));
                }
            });
        return () => {
            cancelled = true;
        };
    }, [token, t]);

    const form = useForm({
        defaultValues: {
            name: '',
            password: '',
            confirmPassword: '',
        },
        validators: {
            onSubmit: zodValidator(InviteFormSchema),
        },
        onSubmit: async ({ value }) => {
            setServerError('');
            try {
                await acceptInvitationFn({
                    data: {
                        token,
                        name: value.name,
                        password: value.password,
                    },
                });
                setAccepted(true);
            } catch (error) {
                setServerError(error instanceof Error ? error.message : t('auth.errors.genericError'));
            }
        },
    });

    if (accepted) {
        return (
            <AuthCard
                title={t('auth.invite.acceptedTitle')}
                description={t('auth.invite.acceptedDescription')}
                footer={
                    <Button className="w-full" asChild>
                        <Link to="/auth/signin">{t('auth.signUp.signIn')}</Link>
                    </Button>
                }
            >
                <p className="text-sm text-muted-foreground">{t('auth.invite.acceptedHint')}</p>
            </AuthCard>
        );
    }

    if (!preview) {
        if (serverError) {
            return (
                <AuthCard
                    title={t('auth.invite.title')}
                    description={t('auth.invite.invalid')}
                    footer={
                        <Button className="w-full" asChild>
                            <Link to="/auth/signin">{t('auth.signUp.signIn')}</Link>
                        </Button>
                    }
                >
                    <></>
                </AuthCard>
            );
        }

        return (
            <AuthCard
                title={t('auth.invite.title')}
                description={t('auth.invite.loading')}
                footer={null}
            >
                <></>
            </AuthCard>
        );
    }

    if (preview.accountExists) {
        return (
            <AuthCard
                title={t('auth.invite.title')}
                description={t('auth.invite.existingDescription', { email: preview.email })}
                footer={
                    <Button
                        className="w-full"
                        onClick={async () => {
                            setServerError('');
                            try {
                                await acceptInvitationFn({ data: { token } });
                                setAccepted(true);
                            } catch (error) {
                                setServerError(
                                    error instanceof Error ? error.message : t('auth.errors.genericError'),
                                );
                            }
                        }}
                    >
                        {t('auth.invite.accept')}
                    </Button>
                }
            >
                {serverError ? <p className="text-sm text-destructive">{serverError}</p> : null}
            </AuthCard>
        );
    }

    return (
        <BaseAuthForm
            form={form}
            title={t('auth.invite.title')}
            description={t('auth.invite.description', {
                email: preview.email,
                congregation: preview.tenantName,
            })}
            serverError={serverError}
            footer={
                <AuthFormSubmit
                    isSubmitting={form.state.isSubmitting}
                    labelKey="auth.invite.accept"
                    submittingLabelKey="auth.invite.accepting"
                />
            }
        >
            <BaseAuthField
                Field={form.Field}
                name="name"
                label={t('auth.signUp.name')}
                placeholder="Ada Lovelace"
                validator={zodFieldValidator(SignUpSchema.shape.name)}
                disabled={form.state.isSubmitting}
            />
            <BaseAuthField
                Field={form.Field}
                name="password"
                label={t('auth.signUp.password')}
                type="password"
                placeholder="••••••••"
                validator={zodFieldValidator(SignUpSchema.shape.password)}
                disabled={form.state.isSubmitting}
            />
            <ConfirmPasswordField
                Field={form.Field}
                passwordFieldName="password"
                label={t('auth.signUp.confirmPassword')}
                disabled={form.state.isSubmitting}
            />
        </BaseAuthForm>
    );
}
