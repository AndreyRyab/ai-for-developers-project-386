import type { FastifyInstance } from 'fastify';
import { chromium, type Browser } from 'playwright-core';
import { createServer, type ViteDevServer } from 'vite';

export async function withCalendarBrowser(
  app: FastifyInstance,
  run: (browser: Browser, home: string) => Promise<void>,
) {
  let web: ViteDevServer | undefined;
  let browser: Browser | undefined;
  try {
    const api = await app.listen({ host: '127.0.0.1', port: 0 });
    web = await createServer({
      root: 'web',
      server: { host: '127.0.0.1', port: 0, proxy: { '/api': api } },
      logLevel: 'error',
    });
    await web.listen();
    const home = web.resolvedUrls?.local[0];
    if (!home) throw new Error('The web server did not publish a local URL.');
    browser = await chromium.launch({ channel: 'chrome' });
    await run(browser, home);
  } finally {
    await browser?.close();
    await web?.close();
    await app.close();
  }
}
