import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { AuthCard } from '@auth/presentation/ui/auth-card';
import { Button } from '@/shared/infrastructure/ui/button';

export function SignUpPage() {
    const { t } = useTranslation();

    return (
        <AuthCard
            title={t('auth.signUp.inviteOnlyTitle')}
            description={t('auth.signUp.inviteOnlyDescription')}
            footer={
                <p className="text-center text-sm text-muted-foreground">
                    {t('auth.signUp.hasAccount')}{' '}
                    <Link to="/auth/signin" className="font-medium text-primary hover:underline">
                        {t('auth.signUp.signIn')}
                    </Link>
                </p>
            }
        >
            <p className="text-sm text-muted-foreground">{t('auth.signUp.inviteOnlyHint')}</p>
            <Button className="mt-4 w-full" asChild>
                <Link to="/auth/signin">{t('auth.signUp.signIn')}</Link>
            </Button>
        </AuthCard>
    );
}
