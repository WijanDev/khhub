import { createFileRoute } from '@tanstack/react-router';
import { SettingsPage } from '@/features/settings/presentation/pages/settings';

export const Route = createFileRoute('/app/settings')({
  component: SettingsPage,
});
