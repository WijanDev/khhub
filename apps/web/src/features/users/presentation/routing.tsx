import { createRoute } from '@tanstack/react-router';
import { appRoute } from '@/features/app/presentation/routing';

export { usersIndexRoute } from '@users/presentation/pages/users';

export const usersRoute = createRoute({
    getParentRoute: () => appRoute,
    path: '/users',
});