import { createFileRoute } from '@tanstack/react-router';
import { HomePage, homeLoader } from '@/features/public/presentation/pages/home';

export const Route = createFileRoute('/_public/')({
  loader: homeLoader,
  component: HomePage,
});
