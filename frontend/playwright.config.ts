import { defineConfig, devices } from '@playwright/test'

/**
 * End-to-end tests: a real browser drives the real React app against the real Laravel API.
 *
 * Isolation from your normal development setup:
 *  - API on port 8001 using its own MySQL database (default "eneba_e2e"), reset before each run
 *  - frontend on port 5174, pointed at that API
 * Your dev database and the servers on ports 8000/5173 are not touched.
 *
 * One-time setup:  create the database, e.g.
 *   mysql -u root -e "CREATE DATABASE eneba_e2e CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci"
 *   npx playwright install chromium
 * Run:             npm run test:e2e
 */
const API_PORT = 8001
const WEB_PORT = 5174
export const E2E_DATABASE = process.env.E2E_DB_DATABASE ?? 'eneba_e2e'

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  workers: 1, // tests share one database
  retries: 0,
  timeout: 60_000,
  reporter: [['list'], ['html', { open: 'never' }]],
  globalSetup: './e2e/global-setup.ts',
  use: {
    baseURL: `http://localhost:${WEB_PORT}`,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'desktop',
      // PW_CHANNEL=chrome uses an installed Google Chrome instead of Playwright's Chromium.
      use: { ...devices['Desktop Chrome'], channel: process.env.PW_CHANNEL },
    },
  ],
  webServer: [
    {
      // PHP's built-in server with Laravel's router (artisan serve would drop DB_DATABASE).
      command: `php -q -S 127.0.0.1:${API_PORT} ../vendor/laravel/framework/src/Illuminate/Foundation/resources/server.php`,
      cwd: '../backend/public',
      url: `http://127.0.0.1:${API_PORT}/up`,
      env: { DB_DATABASE: E2E_DATABASE, FRONTEND_URL: `http://localhost:${WEB_PORT}`, APP_URL: `http://127.0.0.1:${API_PORT}` },
      reuseExistingServer: false,
      timeout: 60_000,
    },
    {
      command: `npx vite --port ${WEB_PORT} --strictPort`,
      url: `http://localhost:${WEB_PORT}`,
      env: { VITE_API_URL: `http://127.0.0.1:${API_PORT}/api` },
      reuseExistingServer: false,
      timeout: 60_000,
    },
  ],
})
