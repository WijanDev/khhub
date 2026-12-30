import { commands } from 'vite-plus/test/browser/context';
import { describe, expect, it } from 'vite-plus/test';

describe('global admin module access', () => {
  it('sends an anonymous visitor from the congregation admin page to sign-in', { timeout: 30_000 }, async () => {
    const result = await commands.openLocalApp('/app/tenants');

    expect(result.url).toMatch(/\/auth\/signin/);
  });

  it('sends an anonymous visitor from the waiting congregation page to sign-in', { timeout: 30_000 }, async () => {
    const result = await commands.openLocalApp('/app/congregation');

    expect(result.url).toMatch(/\/auth\/signin/);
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
