import type { ErrorComponentProps } from '@tanstack/react-router';
import { Link } from '@tanstack/react-router';
import { ShieldAlert, TriangleAlert } from 'lucide-react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/infrastructure/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/shared/infrastructure/ui/card';

const PERMISSION_PATTERN = /forbidden|admin required|\b403\b/i;

export function isPermissionError(error: unknown, depth = 0): boolean {
  if (error == null || depth > 5) {
    return false;
  }

  if (typeof error === 'string') {
    return PERMISSION_PATTERN.test(error);
  }

  if (typeof error === 'number') {
    return error === 403;
  }

  if (typeof error !== 'object') {
    return false;
  }

  const record = error as {
    message?: unknown;
    status?: unknown;
    statusCode?: unknown;
    cause?: unknown;
  };

  if (record.status === 403 || record.statusCode === 403) {
    return true;
  }

  if (typeof record.message === 'string' && PERMISSION_PATTERN.test(record.message)) {
    return true;
  }

  return isPermissionError(record.cause, depth + 1);
}

function RouteMessage({
  title,
  description,
  testId,
  icon,
}: Readonly<{
  title: string;
  description: string;
  testId: string;
  icon: ReactNode;
}>) {
  const { t } = useTranslation();

  return (
    <div className="mx-auto flex w-full max-w-lg flex-col" data-testid={testId}>
      <Card className="border-border/50 bg-card/50">
        <CardHeader>
          <div className="bg-primary/10 text-primary mb-2 flex h-12 w-12 items-center justify-center rounded-full">
            {icon}
          </div>
          <CardTitle>
            <h1 className="text-3xl font-bold tracking-tight">{title}</h1>
          </CardTitle>
          <CardDescription className="text-base">{description}</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-3">
          <Button asChild>
            <Link to="/">{t('common.backToHome')}</Link>
          </Button>
          <Button variant="outline" asChild>
            <Link to="/app/dashboard">{t('nav.dashboard')}</Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}

export function RouteErrorPage({ error }: Readonly<ErrorComponentProps>) {
  const { t } = useTranslation();

  if (isPermissionError(error)) {
    return (
      <RouteMessage
        testId="access-denied"
        title={t('app.accessDenied.title')}
        description={t('app.accessDenied.description')}
        icon={<ShieldAlert className="h-6 w-6" aria-hidden="true" />}
      />
    );
  }

  return (
    <RouteMessage
      testId="route-error"
      title={t('app.routeError.title')}
      description={t('app.routeError.description')}
      icon={<TriangleAlert className="h-6 w-6" aria-hidden="true" />}
    />
  );
}
