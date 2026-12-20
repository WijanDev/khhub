import { createFileRoute } from '@tanstack/react-router';
import { AppLayout, appLoader } from '@/features/app/presentation/layout';

export const Route = createFileRoute('/app')({
  beforeLoad: appLoader,
  component: AppLayout,
});
