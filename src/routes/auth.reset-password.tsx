import { createFileRoute } from '@tanstack/react-router';
import {
  ResetPasswordPage,
  validateResetPasswordSearch,
} from '@/features/auth/presentation/pages/reset-password';

export const Route = createFileRoute('/auth/reset-password')({
  validateSearch: validateResetPasswordSearch,
  component: ResetPasswordPage,
});
