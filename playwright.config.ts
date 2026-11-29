import { defineConfig, devices } from '@playwright/test';
import path from 'path';

/**
 * Playwright E2E, API & Accessibility Test Configuration
 * SE3002 Software Quality Engineering — FAST-NUCES
 * Target System: IDURAR ERP/CRM (v2.1.0)
 */
export default defineConfig({
  testDir: './tests/team',
  testMatch: ['**/*.spec.ts', '**/invoice-api.test.js'],
  testIgnore: ['**/unit/**', '**/recovery.test.js', '**/node_modules/**'],
  timeout: 30000,
  expect: {
    timeout: 5000
  },
  retries: 1,
  workers: 1, // Sequential execution prevents race conditions on shared MongoDB Atlas test records
  reporter: [
    ['html', { outputFolder: 'reports/playwright', open: 'never' }],
    ['list']
  ],
  globalSetup: path.resolve(__dirname, './tests/team/e2e/global-setup.ts'),
  use: {
    baseURL: process.env.BASE_URL || 'http://localhost:3000',
    headless: true,
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    trace: 'retain-on-failure',
    actionTimeout: 10000,
    navigationTimeout: 15000
  },
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 1280, height: 720 }
      }
    }
  ]
});
