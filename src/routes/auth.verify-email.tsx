import { createFileRoute } from '@tanstack/react-router';
import {
  VerifyEmailPage,
  validateVerifyEmailSearch,
} from '@/features/auth/presentation/pages/verify-email';

export const Route = createFileRoute('/auth/verify-email')({
  validateSearch: validateVerifyEmailSearch,
  component: VerifyEmailPage,
});
