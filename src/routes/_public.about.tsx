import { createFileRoute } from '@tanstack/react-router';
import { AboutPage } from '@/features/public/presentation/pages/about';

export const Route = createFileRoute('/_public/about')({
  component: AboutPage,
});
