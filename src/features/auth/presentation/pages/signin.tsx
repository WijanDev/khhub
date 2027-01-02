import { Link, useNavigate } from '@tanstack/react-router';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useForm } from '@tanstack/react-form';
import { signIn } from '@shared/infrastructure/lib/auth-client';
import { SignInSchema } from '@shared/types/auth';
import { zodValidator, zodFieldValidator } from '@shared/infrastructure/lib/form-utils';
import { EmailVerificationCard } from '@shared/infrastructure/ui/email-verification-card';
import { Button } from '@shared/infrastructure/ui/button';
import { GoogleIcon } from '@shared/infrastructure/ui/google-icon';
import { AuthFormSubmit } from '@auth/presentation/ui/auth-form-submit';
import { BaseAuthForm } from '@auth/presentation/ui/base-auth-form';
import { BaseAuthField } from '@auth/presentation/ui/base-auth-field';
import { getSocialAuthConfigFn } from '@/functions/social-auth';

function socialErrorKey(error: string | null): string | null {
    if (!error) {
        return null;
    }
    const normalized = error.toLowerCase();
    if (normalized.includes('account_not_linked') || normalized.includes('account not linked')) {
        return 'auth.errors.socialNotLinked';
    }
    if (normalized.includes('signup_disabled') || normalized.includes('signup disabled')) {
        return 'auth.errors.socialSignupDisabled';
    }
    return 'auth.errors.genericError';
}

export function SignInPage() {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const [serverError, setServerError] = useState('');
    const [emailNotVerified, setEmailNotVerified] = useState(false);
    const [userEmail, setUserEmail] = useState('');
    const [googleEnabled, setGoogleEnabled] = useState(false);
    const [appleEnabled, setAppleEnabled] = useState(false);

    useEffect(() => {
        const error = new URLSearchParams(window.location.search).get('error');
        const key = socialErrorKey(error);
        if (key) {
            setServerError(t(key));
        }
        getSocialAuthConfigFn()
            .then((config) => {
                setGoogleEnabled(Boolean(config.google));
                setAppleEnabled(Boolean(config.apple));
            })
            .catch(() => {
                setGoogleEnabled(false);
                setAppleEnabled(false);
            });
    }, [t]);

    const form = useForm({
        defaultValues: {
            email: '',
            password: '',
        },
        validators: {
            onSubmit: zodValidator(SignInSchema),
        },
        onSubmit: async ({ value }) => {
            setServerError('');
            setEmailNotVerified(false);

            try {
                const result = await signIn.email({
                    email: value.email,
                    password: value.password,
                });

                if (result.error) {
                    // Check if error is related to email verification
                    const errorMessage = result.error.message || JSON.stringify(result.error);
                    if (
                        errorMessage.toLowerCase().includes('email') &&
                        (errorMessage.toLowerCase().includes('verify') ||
                            errorMessage.toLowerCase().includes('verification') ||
                            errorMessage.toLowerCase().includes('not verified'))
                    ) {
                        setEmailNotVerified(true);
                        setUserEmail(value.email);
                        setServerError(t('auth.errors.emailNotVerified'));
                    } else {
                        setServerError(t('auth.errors.invalidCredentials'));
                    }
                    return;
                }

                await navigate({ to: '/app/dashboard' });
            } catch (error: any) {
                // Check if error is related to email verification
                const errorMessage = error?.message || error?.toString() || '';
                if (
                    errorMessage.toLowerCase().includes('email') &&
                    (errorMessage.toLowerCase().includes('verify') ||
                        errorMessage.toLowerCase().includes('verification') ||
                        errorMessage.toLowerCase().includes('not verified'))
                ) {
                    setEmailNotVerified(true);
                    setUserEmail(form.state.values.email);
                    setServerError(t('auth.errors.emailNotVerified'));
                } else {
                    setServerError(t('auth.errors.genericError'));
                }
            }
        },
    });

    if (emailNotVerified) {
        return <EmailVerificationCard userEmail={userEmail} />;
    }

    return (
        <BaseAuthForm
            form={form}
            title={t('auth.signIn.title')}
            description={t('auth.signIn.description')}
            serverError={serverError}
            footer={
                <>
                    <AuthFormSubmit
                        isSubmitting={form.state.isSubmitting}
                        labelKey="auth.signIn.submit"
                        submittingLabelKey="auth.signIn.submitting"
                    />
                    {googleEnabled ? (
                        <div className="flex justify-center">
                            <Button
                                type="button"
                                variant="outline"
                                size="icon"
                                aria-label={t('auth.signIn.google')}
                                onClick={() =>
                                    void signIn.social({
                                        provider: 'google',
                                        callbackURL: '/app/dashboard',
                                        errorCallbackURL: '/auth/signin',
                                    })
                                }
                            >
                                <GoogleIcon />
                            </Button>
                        </div>
                    ) : null}
                    {appleEnabled ? (
                        <Button
                            type="button"
                            variant="outline"
                            className="w-full"
                            onClick={() =>
                                void signIn.social({
                                    provider: 'apple',
                                    callbackURL: '/app/dashboard',
                                    errorCallbackURL: '/auth/signin',
                                })
                            }
                        >
                            {t('auth.signIn.apple')}
                        </Button>
                    ) : null}
                    <p className="text-center text-sm text-muted-foreground">
                        {t('auth.signIn.inviteOnly')}
                    </p>
                    {googleEnabled || appleEnabled ? (
                        <p className="text-center text-sm text-muted-foreground">
                            {t('auth.signIn.socialHint')}
                        </p>
                    ) : null}
                </>
            }
        >
            <BaseAuthField
                Field={form.Field}
                name="email"
                label={t('auth.signIn.email')}
                type="email"
                placeholder="name@example.com"
                validator={zodFieldValidator(SignInSchema.shape.email)}
                disabled={form.state.isSubmitting}
            />

            <BaseAuthField
                Field={form.Field}
                name="password"
                label={t('auth.signIn.password')}
                type="password"
                placeholder="••••••••"
                validator={zodFieldValidator(SignInSchema.shape.password)}
                disabled={form.state.isSubmitting}
                rightElement={
                    <Link
                        to="/auth/forgot-password"
                        className="text-xs text-muted-foreground hover:text-primary"
                    >
                        {t('auth.signIn.forgotPassword')}
                    </Link>
                }
            />
        </BaseAuthForm>
    );
}
