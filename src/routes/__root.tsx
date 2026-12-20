import { createRootRouteWithContext } from '@tanstack/react-router';
import { RootChrome, rootHead, type MyRouterContext } from '@/shared/presentation/routing/root';

export const Route = createRootRouteWithContext<MyRouterContext>()({
  head: rootHead,
  component: RootChrome,
});
