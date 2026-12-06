import { createApp } from './app.ts';

const app = createApp();
const address = await app.listen({
  host: '127.0.0.1',
  port: Number(process.env.PORT ?? 3000),
});
console.log(`Call Calendar API listening at ${address}`);
