import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createApp } from './app.ts';

// Development serves the web app through Vite, so the build may be absent.
const webRoot = fileURLToPath(new URL('../web/dist', import.meta.url));
const app = createApp({
  baseTimeZone: process.env.CALENDAR_TIME_ZONE || undefined,
  webRoot: existsSync(webRoot) ? webRoot : undefined,
});

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.once(signal, () => void app.close());
}

const address = await app.listen({
  host: process.env.HOST || '127.0.0.1',
  port: Number(process.env.PORT || 3000),
});
console.log(`Call Calendar listening at ${address}`);
