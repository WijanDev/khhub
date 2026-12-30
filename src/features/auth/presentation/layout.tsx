import { Outlet, redirect } from '@tanstack/react-router';
import { authClient } from '@/shared/infrastructure/lib/auth-client';

export const authLoader = async () => {
    let headers: HeadersInit | undefined;

    // Only fetch headers on the server
    if (import.meta.env.SSR) {
        const { getRequestHeaders } = await import('@tanstack/react-start/server');
        headers = getRequestHeaders();
    }

    // If user is already logged in, redirect to app
    const { data: session } = await authClient.getSession({
        fetchOptions: {
            headers,
        },
    });
    if (session) {
        const pathname =
            typeof window !== 'undefined'
                ? window.location.pathname
                : new URL((await import('@tanstack/react-start/server')).getRequest().url).pathname;
        if (!pathname.startsWith('/auth/invite')) {
            throw redirect({ to: '/app/dashboard' });
        }
    }
};

export function AuthLayout() {
    return (
        <div className="flex min-h-[calc(100vh-200px)] items-center justify-center">
            <Outlet />
        </div>
    );
}
