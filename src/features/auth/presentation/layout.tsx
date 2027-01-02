import { Outlet, redirect } from '@tanstack/react-router';
import { getSessionFn } from '@/functions/session';

export const authLoader = async (_opts?: { location: { pathname: string } }) => {
    const session = await getSessionFn();
    if (session) {
        throw redirect({ to: '/app/dashboard' });
    }
};

export function AuthLayout() {
    return (
        <div className="flex min-h-[calc(100vh-200px)] items-center justify-center">
            <Outlet />
        </div>
    );
}
