import { createFileRoute } from '@tanstack/react-router';
import { PublicLayout } from '@/features/public/presentation/ui/public-layout';

export const Route = createFileRoute('/_public')({
  component: PublicLayout,
});
