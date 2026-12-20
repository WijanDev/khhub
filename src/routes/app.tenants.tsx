import { createFileRoute } from '@tanstack/react-router';
import { TenantsListPage } from '@/features/tenants/presentation/pages/tenants';

export const Route = createFileRoute('/app/tenants')({
  component: TenantsListPage,
});
