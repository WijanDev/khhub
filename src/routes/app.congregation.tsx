import { createFileRoute } from '@tanstack/react-router';
import { CongregationAccessPage } from '@/features/congregations/presentation/pages/congregation-access';

export const Route = createFileRoute('/app/congregation')({
  component: CongregationAccessPage,
});
