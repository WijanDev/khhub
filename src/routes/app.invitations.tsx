import { createFileRoute } from '@tanstack/react-router';
import { InvitationsPage } from '@/features/invitations/presentation/pages/invitations';

export const Route = createFileRoute('/app/invitations')({
  component: InvitationsPage,
});
