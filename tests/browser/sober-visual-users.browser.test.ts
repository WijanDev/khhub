import { commands } from 'vite-plus/test/browser/context';
import { describe, expect, it } from 'vite-plus/test';

describe('sober visual users-list fit', () => {
  it.each(['es', 'en', 'ca'] as const)(
    'keeps %s users-list labels fully visible at 390px',
    { timeout: 45_000 },
    async (language) => {
      const result = await commands.measureUsersListFit(language);

      expect(result.language).toBe(language);
      expect(result.innerWidth).toBe(390);
      expect(result.overflow).toBeLessThanOrEqual(0);
      expect(result.clippedLabels).toEqual([]);
    },
  );
});

declare module 'vite-plus/test/browser/context' {
  interface BrowserCommands {
    measureUsersListFit: (language: string) => Promise<{
      language: string;
      innerWidth: number;
      scrollWidth: number;
      overflow: number;
      clippedLabels: string[];
    }>;
  }
}
