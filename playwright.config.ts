import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  workers: 3,
  use: { baseURL: process.env.BASE_URL ?? 'http://localhost:4610' },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], channel: 'chrome' } },
    { name: 'phone', use: { ...devices['Pixel 7'], channel: 'chrome' } },
  ],
  webServer: process.env.BASE_URL ? undefined : { command: 'npm run start', url: 'http://localhost:4610', reuseExistingServer: true },
});
