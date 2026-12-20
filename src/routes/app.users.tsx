import { createFileRoute } from '@tanstack/react-router';
import { UsersListPage, usersLoader } from '@/features/users/presentation/pages/users';

export const Route = createFileRoute('/app/users')({
  loader: usersLoader,
  component: UsersListPage,
});
