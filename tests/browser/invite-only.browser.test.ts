import { commands } from 'vite-plus/test/browser/context';
import { describe, expect, it } from 'vite-plus/test';

describe('invite-only public signup', () => {
  it('shows invite-only copy on the public signup page and does not offer open registration', { timeout: 30_000 }, async () => {
    const result = await commands.openLocalApp('/auth/signup');

    expect(result.status).toBe(200);
    expect(result.bodyText.toLowerCase()).toMatch(/invit/);
    expect(result.bodyText).not.toMatch(/Create an account|Crear una cuenta|Crea un compte/);
    expect(result.screenshotBase64.length).toBeGreaterThan(0);
  });

  it('shows an invalid invitation instead of a signup form', { timeout: 30_000 }, async () => {
    const result = await commands.openLocalApp('/auth/invite?token=missing-token');

    expect(result.status).toBe(200);
    expect(result.bodyText.toLowerCase()).toMatch(/invit/);
    expect(result.bodyText).not.toMatch(/Create an account|Crear una cuenta|Crea un compte/);
    expect(result.bodyText).not.toMatch(/Comprobando esta invitación|Checking this invitation|Comprovant aquesta invitació/);
  });

  it('rejects Better Auth public email signup', async () => {
    const result = await commands.requestLocalApp({
      path: '/api/auth/sign-up/email',
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        name: 'Public Signup',
        email: 'public-signup@example.test',
        password: 'password1',
      }),
    });

    expect(result.status).toBeGreaterThanOrEqual(400);
    expect(result.bodyText.toLowerCase()).not.toMatch(/invitee@example/);
  });
});

declare module 'vite-plus/test/browser/context' {
  interface BrowserCommands {
    openLocalApp: (path: string) => Promise<{
      url: string;
      status: number;
      bodyText: string;
      screenshotBase64: string;
    }>;
    requestLocalApp: (input: {
      path: string;
      method?: string;
      headers?: Record<string, string>;
      body?: string;
    }) => Promise<{
      status: number;
      bodyText: string;
    }>;
  }
}
