import { createFileRoute } from '@tanstack/react-router';
import { DashboardPage } from '@/features/app/presentation/pages/dashboard';

export const Route = createFileRoute('/app/dashboard')({
  component: DashboardPage,
});
