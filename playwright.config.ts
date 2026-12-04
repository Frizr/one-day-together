import { defineConfig } from '@playwright/test';

const baseURL = 'http://127.0.0.1:4173/one-day-together/';

export default defineConfig({
  testDir: './tests/e2e',
  timeout: 85_000,
  expect: { timeout: 7000 },
  workers: 1,
  use: { baseURL, browserName: 'chromium', trace: 'retain-on-failure' },
  webServer: {
    command: 'npm run build -- --outDir .asset-staging/e2e-dist && npm run preview -- --outDir .asset-staging/e2e-dist --host 127.0.0.1 --port 4173 --strictPort',
    env: { GAME_BASE: '/one-day-together/' },
    url: baseURL,
    reuseExistingServer: false,
    timeout: 75_000,
  },
});
