import { commands } from 'vite-plus/test/browser/context';
import { describe, expect, it } from 'vite-plus/test';

describe('publishers screens in the local app', () => {
  it('sends an anonymous visitor from publishers to sign-in', { timeout: 30_000 }, async () => {
    const result = await commands.openLocalApp('/app/publishers');

    expect(result.url).toMatch(/\/auth\/signin/);
  });

  it('lets a signed-in admin list, maintain, and link a fake publisher', { timeout: 60_000 }, async () => {
    const result = await commands.exercisePublishersFlow();

    expect(result.url).toContain('/app/publishers');
    expect(result.bodyText).toMatch(/Fake Browser Publisher \d+ Edited/);
    expect(result.bodyText.toLowerCase()).toMatch(
      /login linked|acceso vinculado|accés vinculat|inicio de sesión vinculado|inici de sessió vinculat/,
    );
    expect(result.bodyText.toLowerCase()).toMatch(/hard delete is not offered|no se ofrece el borrado|no s'ofereix l'esborrat/);
    expect(result.bodyText.toLowerCase()).not.toMatch(/\bdelete publisher\b|\beliminar publicador\b/);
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
    exercisePublishersFlow: () => Promise<{
      url: string;
      status: number;
      bodyText: string;
      screenshotBase64: string;
    }>;
  }
}
