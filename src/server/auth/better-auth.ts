import { betterAuth } from 'better-auth';
import { APIError } from 'better-auth/api';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { admin } from 'better-auth/plugins';
import type { D1Database } from '@cloudflare/workers-types';
import type { Env } from '../env';
import { drizzle } from 'drizzle-orm/d1';
import * as schema from '../db/schema';
import { type EmailService } from '../email/domain/types';
import { createEmailServiceFromEnv } from '../email/service';
import { EmailTemplates } from '../email/application/templates';
import { createD1CongregationClient, type CongregationSqlClient } from '../congregations/sql';
import { requireStrongAuthSecret } from './auth-secret';
import { assertSelfAccountDelete } from './self-account-delete';

export async function rejectDisallowedSelfAccountDelete(
    client: CongregationSqlClient,
    user: { id: string },
): Promise<void> {
    try {
        await assertSelfAccountDelete(client, { id: user.id });
    } catch (error) {
        throw new APIError('BAD_REQUEST', {
            message:
                error instanceof Error
                    ? error.message
                    : 'Account deletion is not allowed',
        });
    }
}

export function keepPublicSignupAsUser<TUser extends Record<string, unknown>>(
    user: TUser,
    context: { path?: string } | null,
): Promise<{ data: TUser & { role: 'user' } } | void> {
    if (context?.path === '/admin/create-user') {
        return Promise.resolve();
    }

    return Promise.resolve({
        data: {
            ...user,
            role: 'user',
        },
    });
}

interface AuthOptions {
    baseURL: string;
    secret: string;
    emailService: EmailService;
    webAppUrl?: string;
    environment?: string;
    basePath?: string;
    trustedOrigins?: string[];
    googleClientId?: string;
    googleClientSecret?: string;
    appleClientId?: string;
    appleClientSecret?: string;
}

export function isGoogleSocialConfigured(options: {
    googleClientId?: string;
    googleClientSecret?: string;
}): boolean {
    return Boolean(options.googleClientId?.trim() && options.googleClientSecret?.trim());
}

export function isAppleSocialConfigured(options: {
    appleClientId?: string;
    appleClientSecret?: string;
}): boolean {
    return Boolean(options.appleClientId?.trim() && options.appleClientSecret?.trim());
}

function socialProviders(options: AuthOptions) {
    const providers: {
        google?: {
            clientId: string;
            clientSecret: string;
            disableSignUp: true;
            requireEmailVerification: true;
        };
        apple?: {
            clientId: string;
            clientSecret: string;
            disableSignUp: true;
            requireEmailVerification: true;
        };
    } = {};

    if (isGoogleSocialConfigured(options)) {
        providers.google = {
            clientId: options.googleClientId!.trim(),
            clientSecret: options.googleClientSecret!.trim(),
            disableSignUp: true,
            requireEmailVerification: true,
        };
    }

    if (isAppleSocialConfigured(options)) {
        providers.apple = {
            clientId: options.appleClientId!.trim(),
            clientSecret: options.appleClientSecret!.trim(),
            disableSignUp: true,
            requireEmailVerification: true,
        };
    }

    return Object.keys(providers).length > 0 ? providers : undefined;
}

export function createAuth(d1: D1Database, options: AuthOptions) {
    const db = drizzle(d1, { schema });
    const isProduction = options.environment === 'production';

    return betterAuth({
        database: drizzleAdapter(db, {
            provider: 'sqlite',
            schema: {
                user: schema.users,
                session: schema.sessions,
                account: schema.accounts,
                verification: schema.verifications,
            },
        }),
        baseURL: options.baseURL,
        basePath: options.basePath ?? '/auth',
        secret: options.secret,
        advanced: {
            disableOriginCheck: !isProduction,
            useSecureCookies: options.environment === 'production',
            defaultCookieAttributes: {
                httpOnly: true,
                sameSite: 'lax',
                secure: isProduction,
                path: '/',
            },
        },
        socialProviders: socialProviders(options),
        account: {
            accountLinking: {
                enabled: true,
                disableImplicitLinking: true,
                allowDifferentEmails: true,
            },
        },
        emailAndPassword: {
            enabled: true,
            disableSignUp: true,
            requireEmailVerification: true,
            minPasswordLength: 8,
            maxPasswordLength: 128,
            sendResetPassword: async ({ user, token }) => {
                const resetPasswordUrl = `${options.webAppUrl}/auth/reset-password?token=${token}`;
                await options.emailService.sendEmail({
                    to: user.email,
                    subject: 'Reset your password - KH Hub',
                    html: EmailTemplates.passwordReset(user.name, resetPasswordUrl),
                });
            },
        },
        emailVerification: {
            enabled: true,
            sendOnSignUp: true,
            sendVerificationEmail: async ({ user, token }) => {
                const verificationUrl = `${options.webAppUrl}/auth/verify-email?token=${token}`;
                await options.emailService.sendEmail({
                    to: user.email,
                    subject: 'Verify your email - KH Hub',
                    html: EmailTemplates.emailVerification(user.name, verificationUrl),
                });
            },
        },
        user: {
            deleteUser: {
                enabled: true,
                beforeDelete: async (user) => {
                    await rejectDisallowedSelfAccountDelete(createD1CongregationClient(d1), user);
                },
            },
        },
        databaseHooks: {
            user: {
                create: {
                    before: keepPublicSignupAsUser,
                },
            },
        },
        plugins: [
            admin(),
        ],
        session: {
            expiresIn: 60 * 60 * 24 * 7, // 7 days
            updateAge: 60 * 60 * 24, // 1 day
        },
        trustedOrigins: [
            ...(options.trustedOrigins ?? [options.baseURL]),
            ...(isAppleSocialConfigured(options) ? ['https://appleid.apple.com'] : []),
        ],
    });
}

export type Auth = ReturnType<typeof createAuth>;

/**
 * Get Better Auth for the Start Worker.
 * Requires a strong AUTH_SECRET in every environment and mounts /api/auth.
 */
export function getStartAuth(env: Env, requestUrl: string): Auth {
    const secret = requireStrongAuthSecret(env.AUTH_SECRET);
    const emailService = createEmailServiceFromEnv(env);
    const startOrigin = normalizeOrigin(env.WEB_APP_URL || getBaseURL(requestUrl));

    return createAuth(env.DB, {
        baseURL: startOrigin,
        secret,
        emailService,
        webAppUrl: env.WEB_APP_URL,
        environment: env.ENVIRONMENT,
        basePath: '/api/auth',
        trustedOrigins: [startOrigin],
        googleClientId: env.GOOGLE_CLIENT_ID,
        googleClientSecret: env.GOOGLE_CLIENT_SECRET,
        appleClientId: env.APPLE_CLIENT_ID,
        appleClientSecret: env.APPLE_CLIENT_SECRET,
    });
}

function normalizeOrigin(value: string): string {
    return value.replace(/\/$/, '');
}

/**
 * Get base URL from request URL
 */
function getBaseURL(url: string): string {
    const urlObj = new URL(url);
    return `${urlObj.protocol}//${urlObj.host}`;
}
