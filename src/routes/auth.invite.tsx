import { createFileRoute } from '@tanstack/react-router';
import {
  InviteAcceptPage,
  validateInviteSearch,
} from '@/features/auth/presentation/pages/invite';

export const Route = createFileRoute('/auth/invite')({
  validateSearch: validateInviteSearch,
  component: InviteAcceptPage,
});
