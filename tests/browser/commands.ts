import type { BrowserCommand } from 'vite-plus/test/node';

const localAppOrigin = 'http://localhost:3000';

export type LocalAppVisit = {
  url: string;
  status: number;
  bodyText: string;
  screenshotBase64: string;
};

export type LocalAppRequest = {
  path: string;
  method?: string;
  headers?: Record<string, string>;
  body?: string;
};

export type LocalAppResponse = {
  status: number;
  bodyText: string;
};

export const requestLocalApp: BrowserCommand<[LocalAppRequest], LocalAppResponse> = async (
  _ctx,
  request,
) => {
  const method = request.method ?? 'GET';
  const response = await fetch(new URL(request.path, localAppOrigin), {
    method,
    headers: {
      'Sec-Fetch-Site': 'same-origin',
      Origin: localAppOrigin,
      Referer: `${localAppOrigin}/`,
      ...request.headers,
    },
    redirect: 'manual',
    body: request.body,
    signal: AbortSignal.timeout(20_000),
  });

  return {
    status: response.status,
    bodyText: await response.text(),
  };
};

export const openLocalApp: BrowserCommand<[string], LocalAppVisit> = async (ctx, path) => {
  if (ctx.provider.name !== 'playwright') {
    throw new Error(`openLocalApp requires the Playwright provider, got ${ctx.provider.name}`);
  }

  const page = await ctx.context.newPage();
  try {
    const target = new URL(path, localAppOrigin).toString();
    const response = await page.goto(target, { waitUntil: 'load', timeout: 30_000 });
    await page.waitForFunction(() => document.body.innerText.trim().length > 0, undefined, {
      timeout: 15_000,
    });
    if (path.startsWith('/auth/invite')) {
      await page.waitForFunction(
        () =>
          !/Comprobando esta invitación|Checking this invitation|Comprovant aquesta invitació/.test(
            document.body.innerText,
          ),
        undefined,
        { timeout: 15_000 },
      );
    }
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
