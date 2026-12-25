import { defineConfig, devices } from '@playwright/test';

// CHROME_PATH points at a browser already on the machine, in place of Playwright's own download.
export default defineConfig({
  testDir: './tests',
  reporter: 'list',
  use: {
    ...devices['Pixel 7'],
    baseURL: 'http://localhost:4700',
    launchOptions: process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {},
  },
  webServer: { command: 'npm run dev', url: 'http://localhost:4700', reuseExistingServer: true },
});
