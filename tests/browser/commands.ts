import type { BrowserCommand } from 'vite-plus/test/node';

const localAppOrigin = 'http://localhost:3000';

export type LocalAppVisit = {
  url: string;
  status: number;
  bodyText: string;
  screenshotBase64: string;
};

export const openLocalApp: BrowserCommand<[string], LocalAppVisit> = async (ctx, path) => {
  if (ctx.provider.name !== 'playwright') {
    throw new Error(`openLocalApp requires the Playwright provider, got ${ctx.provider.name}`);
  }

  const page = await ctx.context.newPage();
  try {
    const target = new URL(path, localAppOrigin).toString();
    const response = await page.goto(target, { waitUntil: 'networkidle' });
    const screenshot = await page.screenshot({ encoding: 'base64', fullPage: true });
    return {
      url: page.url(),
      status: response?.status() ?? 0,
      bodyText: (await page.locator('body').innerText()).trim(),
      screenshotBase64: typeof screenshot === 'string' ? screenshot : screenshot.toString('base64'),
    };
  } finally {
    await page.close();
  }
};
