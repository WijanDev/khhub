import { createFileRoute } from '@tanstack/react-router';
import { AuthLayout, authLoader } from '@/features/auth/presentation/layout';

export const Route = createFileRoute('/auth')({
  beforeLoad: authLoader,
  component: AuthLayout,
});
