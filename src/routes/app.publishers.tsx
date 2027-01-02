import { createFileRoute } from '@tanstack/react-router';
import { PublishersPage } from '@/features/publishers/presentation/pages/publishers';

export const Route = createFileRoute('/app/publishers')({
  component: PublishersPage,
});
