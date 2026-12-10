import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import { createApp } from './app.ts';

async function withWebApp(run: (address: string) => Promise<void>) {
  const webRoot = await mkdtemp(join(tmpdir(), 'call-calendar-web-'));
  await writeFile(join(webRoot, 'index.html'), '<title>Call Calendar</title>');
  await mkdir(join(webRoot, 'assets'));
  await writeFile(join(webRoot, 'assets', 'app.js'), 'export {};');
  const app = createApp({ webRoot });
  try {
    await run(await app.listen({ host: '127.0.0.1', port: 0 }));
  } finally {
    await app.close();
    await rm(webRoot, { recursive: true, force: true });
  }
}

it('serves the web app on every page a person can open directly', () => withWebApp(async (address) => {
  for (const path of ['/', '/owner', '/booking', '/booking/', '/booking?from=email']) {
    const response = await fetch(`${address}${path}`);
    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toMatch('text/html');
    expect(await response.text()).toBe('<title>Call Calendar</title>');
  }
}));

it('serves built assets and keeps the API reachable beside the web app', () => withWebApp(async (address) => {
  const asset = await fetch(`${address}/assets/app.js`);
  expect(asset.status).toBe(200);
  expect(asset.headers.get('content-type')).toMatch('javascript');
  expect(await asset.text()).toBe('export {};');

  const health = await fetch(`${address}/api/health`);
  expect(health.status).toBe(200);
  expect(await health.json()).toEqual({ status: 'ok' });
}));

it('answers 404 for unknown API paths, missing assets, and writes to pages', () => withWebApp(async (address) => {
  for (const [path, method] of [['/api', 'GET'], ['/api/missing', 'GET'], ['/assets/missing.js', 'GET'], ['/owner', 'POST']]) {
    const response = await fetch(`${address}${path}`, { method });
    expect(response.status).toBe(404);
    expect(await response.json()).toMatchObject({ statusCode: 404 });
  }
}));
