import { commands } from 'vite-plus/test/browser/context';
import { describe, expect, it } from 'vite-plus/test';

const authPaths = [
  '/auth/signin',
  '/auth/signup',
  '/auth/invite',
  '/auth/forgot-password',
  '/auth/reset-password',
  '/auth/verify-email',
] as const;

describe('KH-86 signed-in auth-page redirects', () => {
  it.each(authPaths)(
    'sends a signed-in visitor from %s to /app/dashboard',
    { timeout: 45_000 },
    async (path) => {
      const result = await commands.visitSignedInAuthPage(path);

      expect(result.url).toContain('/app/dashboard');
      expect(result.bodyText.length).toBeGreaterThan(0);
      expect(result.screenshotBase64.length).toBeGreaterThan(0);
    }
  );

  it.each(authPaths)('keeps a signed-out visitor on %s', { timeout: 30_000 }, async (path) => {
    const result = await commands.visitSignedOutAuthPage(path);

    expect(result.url).toContain(path);
    expect(result.status).toBe(200);
    expect(result.bodyText.length).toBeGreaterThan(0);
  });

  it(
    'shows an icon-only Google control on signed-out /auth/signin when Google is configured',
    { timeout: 30_000 },
    async () => {
      const result = await commands.inspectSignedOutSignInGoogleControl();

      expect(result.screenshotBase64.length).toBeGreaterThan(0);
      if (result.googleConfigured) {
        expect(result.accessibleName).toMatch(
          /Continue with Google|Continuar con Google|Continua amb Google/
        );
        expect(result.visibleText).toBe('');
        expect(result.dataSize).toBe('icon');
        expect(result.dataVariant).toBe('outline');
        expect(result.hasIcon).toBe(true);
        expect(result.socialHintVisible).toBe(true);
      } else {
        expect(result.googleConfigured).toBe(false);
      }
      if (result.appleVisibleText) {
        expect(result.appleVisibleText.length).toBeGreaterThan(0);
      }
    }
  );
});

declare module 'vite-plus/test/browser/context' {
  interface BrowserCommands {
    visitSignedInAuthPage: (path: string) => Promise<{
      url: string;
      status: number;
      bodyText: string;
      screenshotBase64: string;
    }>;
    visitSignedOutAuthPage: (path: string) => Promise<{
      url: string;
      status: number;
      bodyText: string;
      screenshotBase64: string;
    }>;
    inspectSignedOutSignInGoogleControl: () => Promise<{
      googleConfigured: boolean;
      accessibleName: string | null;
      visibleText: string;
      dataSize: string | null;
      dataVariant: string | null;
      hasIcon: boolean;
      appleVisibleText: string | null;
      socialHintVisible: boolean;
      screenshotBase64: string;
    }>;
  }
}
