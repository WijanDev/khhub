import { createFileRoute } from '@tanstack/react-router';
import { SignUpPage } from '@/features/auth/presentation/pages/signup';

export const Route = createFileRoute('/auth/signup')({
  component: SignUpPage,
});
