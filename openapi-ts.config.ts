import { defineConfig } from '@hey-api/openapi-ts';

export default defineConfig({
  input: 'spec/generated/openapi.yaml',
  output: 'web/src/sdk',
  plugins: ['@hey-api/typescript', '@hey-api/client-fetch', '@hey-api/sdk'],
});
