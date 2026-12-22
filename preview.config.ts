import { defineConfig } from '@playwright/test';

const hosted = process.env.STAYPILOT_DEMO_URL;
const local = 'http://127.0.0.1:4300';
export default defineConfig({
  testDir: './preview-tests',
  testMatch: hosted ? '**/demo.spec.ts' : undefined,
  use: {
    baseURL: hosted || local,
    channel: process.platform === 'win32' ? 'chrome' : undefined,
  },
  webServer: hosted
    ? undefined
    : {
        command: 'npm run preview',
        url: local,
        reuseExistingServer: true,
        timeout: 120000,
      },
});
