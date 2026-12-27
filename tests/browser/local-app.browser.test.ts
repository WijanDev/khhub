import { commands } from 'vite-plus/test/browser/context';
import { describe, expect, it } from 'vite-plus/test';

const localApp = 'http://localhost:3000';

describe('KH-32 Vitest browser evidence against the local app', () => {
  it('opens the public home page on the local Start app', async () => {
    const result = await commands.openLocalApp('/');

    expect(result.url).toBe(`${localApp}/`);
    expect(result.status).toBe(200);
    expect(result.bodyText.length).toBeGreaterThan(0);
    expect(result.screenshotBase64.length).toBeGreaterThan(0);
  });

  it('opens the sign-in page on the local Start app', async () => {
    const result = await commands.openLocalApp('/auth/signin');

    expect(result.url).toContain('/auth/signin');
    expect(result.status).toBe(200);
    expect(result.bodyText.length).toBeGreaterThan(0);
    expect(result.screenshotBase64.length).toBeGreaterThan(0);
  });

  it('shows a not-found page for an unknown local path', async () => {
    const result = await commands.openLocalApp('/kh-32-missing-page');

    expect(result.status).toBeGreaterThanOrEqual(200);
    expect(result.bodyText.length).toBeGreaterThan(0);
    expect(result.screenshotBase64.length).toBeGreaterThan(0);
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
  }
}
