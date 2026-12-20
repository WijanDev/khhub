import { createRoute } from '@tanstack/react-router';
import { rootRoute } from '@/shared/presentation/routing/root';
import { AuthLayout, authLoader } from '@auth/presentation/layout';

export { signInRoute } from '@auth/presentation/pages/signin';
export { signUpRoute } from '@auth/presentation/pages/signup';
export { forgotPasswordRoute } from '@auth/presentation/pages/forgot-password';
export { resetPasswordRoute } from '@auth/presentation/pages/reset-password';
export { verifyEmailRoute } from '@auth/presentation/pages/verify-email';

export const authRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/auth',
    beforeLoad: authLoader,
    component: AuthLayout,
});
