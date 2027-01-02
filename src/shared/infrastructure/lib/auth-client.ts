import { createAuthClient } from 'better-auth/react';
import { adminClient, inferAdditionalFields } from 'better-auth/client/plugins';

function getStartAuthBaseUrl(): string {
  if (typeof window !== 'undefined') {
    return window.location.origin;
  }

  // SSR fetch needs an absolute URL. Local Start stays on port 3000.
  return 'http://localhost:3000';
}

// Same-origin Better Auth on the root Start app.
export const authClient = createAuthClient({
  baseURL: getStartAuthBaseUrl(),
  basePath: '/api/auth',
  plugins: [
    adminClient(),
    inferAdditionalFields({
      user: {
        language: {
          type: 'string',
        },
      },
    }),
  ],
});

// Export hooks for convenience
export const {
  useSession,
  signIn,
  signUp,
  signOut,
  verifyEmail,
  resetPassword,
  sendVerificationEmail,
  requestPasswordReset,
  updateUser,
  changePassword,
  deleteUser,
  linkSocial,
  listAccounts,
} = authClient;

// Type exports
export type Session = typeof authClient.$Infer.Session;
export type User = Session['user'];
