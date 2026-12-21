import { execSync } from 'node:child_process'
import { E2E_DATABASE } from '../playwright.config.ts'

/** Fresh, seeded e2e database before every run, so tests always start from the same data. */
export default function globalSetup() {
  execSync('php artisan migrate:fresh --seed --force', {
    cwd: '../backend',
    env: { ...process.env, DB_DATABASE: E2E_DATABASE },
    stdio: 'inherit',
  })
}
