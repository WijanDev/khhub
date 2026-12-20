import { createRoute } from '@tanstack/react-router';
import { rootRoute } from '@shared/presentation/routing/root';
import { PublicLayout } from '@public/presentation/ui/public-layout';
export { homeRoute } from '@public/presentation/pages/home';
export { aboutRoute } from '@public/presentation/pages/about';

export const publicRouting = createRoute({
    id: '_public',
    getParentRoute: () => rootRoute,
    component: PublicLayout,
});