# Development log

## 2026-12-16 – Phase 0: inspect and plan
- The project folder was empty. Read the assignment PDF and agreed the architecture, schema, API and 7-day plan (see DECISIONS.md).
- Environment problems found and fixed by the developer: PHP/Composer weren't on PATH in an old Administrator PowerShell, npm was blocked by the PowerShell execution policy, and MySQL wasn't installed. Final environment (Laragon): PHP 8.3.37, Composer 2.10.3, MySQL 8.4.3, Node 22.23.5, npm 10.9.9, Git 2.56.1.
- Lesson: "command not recognized" right after an install usually means a stale terminal session.

## 2026-12-17 – Phase 1: database layer
- Laravel 13.48 was installed by the developer in `backend/`.
- Added migrations (8 files, 14 tables), 3 PHP enums, 13 models with relationships and casts, 7 factories, 5 seeders, and 33 cover + 3 banner SVG placeholders.
- Seeded data: 10 categories, 5 platforms, 3 regions, 33 products, 6 fictional sellers, 111 offers (4 paused, 30 active deals, 13 active offers sold out), 760 demo keys (40 sold through 40 paid seed orders), 1 failed order, 5 demo users, 4 homepage sections, 3 banners.
- Seeder fix: one product initially had no buyable offer. The first offer of every product is now always active and in stock, and a test checks this.
- Verification run (assistant's workspace: PHP 8.3.6, MySQL 8.0.46, the same Laravel 13.48 vendor folder): `migrate:fresh --seed` OK; `php artisan test` → **10 passed, 22 assertions**. To be re-run on the developer's machine (MySQL 8.4.3).

## 2026-12-21 – Phase 2: catalog, search and homepage APIs
- The developer ran `php artisan install:api` (Sanctum + `routes/api.php`), created the Vite React app, and made the first Git commit.
- Added `ProductQueryService`, `SearchService`, 4 homepage services, 2 form requests, 4 API resources, 4 controllers, 10 public routes, CORS config, JSON 404 handling, and `HasApiTokens` on `User`.
- Search quality fix found while testing manually: "gate" also matched "Game Pass" (1 typo). Typo matches are now only a fallback when nothing matches exactly.
- Validation messages now say "platform" instead of "platform.0".
- Verification (assistant's workspace: PHP 8.3.6, MySQL 8.0.46, the developer's backend snapshot):
  - Called every endpoint over real HTTP with `php artisan serve` + curl: expected 200/404/422 codes and response shapes.
  - CORS: the frontend origin is allowed; for a foreign origin the API only ever names `localhost:5173`, so browsers block it.
  - `php artisan test` → **50 passed, 169 assertions** (10 Phase 1 + 40 Phase 2).
  - Mutation check: removing the "active offers only" rule made `ProductListingTest` fail (9/10), which shows the tests really detect that bug.
  - Performance: 5 SQL queries per store page of 24 products; a typo search takes about 1.4 ms on 33 products.

## 2026-12-21 – Phase 3: frontend (design system, layout, homepage, store, search, product page)
- Studied eneba.com's live homepage in the browser (colours, card structure, typography) before designing.
- Stack added: Tailwind CSS 4, React Router 8, Montserrat (Fontsource), Vitest 5 + React Testing Library + jsdom.
- Built: an API client, typed API contracts, the `useApi` / `useDebouncedValue` / `usePageTitle` hooks, 15 reusable components, 7 pages/routes, and a URL-driven store with filters, sorting and pagination.
- Issues found and fixed while checking in a real browser (headless Chrome):
  - **Mobile overflow:** the page was 453 px wide on a 390 px phone. Causes: a flex item without `min-width: 0` (search box) and `aspect-ratio` combined with `min-height` on the hero. Now 390 px on all pages.
  - **Duplicated platform labels** on cards: the covers were regenerated (D25).
  - **Lint (React 19 rules):** `setState` was called directly inside effects in `useApi` and `SearchBar`. Refactored to derived state and React's "adjust state during render" pattern.
  - Investigated a filter checkbox that briefly showed its old state after a click: React Router applies navigations as a transition, so it was one frame (~50 ms) and the URL was already correct. Tried `flushSync`, saw no difference, and reverted to keep the code simple.
- Verification (assistant's workspace, Laravel API + Vite dev server + headless Chrome):
  - Every page loaded with **0 console errors**. Checked: two-typo search suggestions, keyboard selection, Enter → results page, combined filters (Steam + Global + €10–25 + price ascending → 7 products, all in range and sorted), Back button, pagination, empty search, unknown product, unknown route, and the mobile layout.
  - `npm test` → **26 passed** (7 files). `tsc -b` clean, `eslint .` clean, `vite build` OK (110 kB JS gzipped).
  - Mutation check: allowing 1-character searches made "does not search for a single character" fail, so the tests detect it.
  - Backend: covers only; API unchanged.

## 2026-12-21 – Phase 4: authentication and cart
- Backend: `AuthController` (register/login/logout/me), `RegisterRequest`/`LoginRequest`, `UserResource`, 7-day token expiry, token-only Sanctum guard, `throttle:auth` rate limit, password policy. Also `CartService` + `CartController` + `CartResource`, and money helpers in integer cents.
- Frontend: Bearer token in `apiClient` (persisted, 401 → automatic sign-out), `AuthProvider`/`CartProvider` contexts, `ProtectedRoute`, Login/Register/Cart pages, an account menu with a cart badge, and the add-to-cart flow (including guest → login → item added).
- **Bug caught by a test:** the first `GET /api/cart` answered **201 Created** instead of 200. Laravel resources return 201 whenever the model was created during the request (the cart is created on first use). Fixed with explicit status codes in `CartController`.
- Verification (assistant's workspace: Laravel API + MySQL + Vite + headless Chrome):
  - End-to-end: guest blocked from `/cart`; register; duplicate email error; sign out; guest "Add to cart" → login (a wrong password shows an error) → item automatically in cart; quantity menu limited to stock (4); total €104.37; session survives reload; add/remove another product; after logout the old token gets **401** from the API. 0 console errors; mobile 390 px, no overflow.
  - Database check: `cart_items` has no price column; tokens table is empty after logout.
  - `php artisan test` → **68 passed, 248 assertions**. `npm test` → **44 passed**. `tsc`, `eslint`, `vite build` clean.
  - Mutation check: looking up cart items without the "inside this user's cart" rule made `CartTest` fail (9/10).

## 2026-12-21 – Phase 5: checkout, simulated payment, key delivery, order history
- Backend: `CheckoutService` (one transaction, cart lock, `FOR UPDATE` on keys, price snapshot, all-or-nothing), `PaymentSimulator` (demo), `CheckoutException` (409/422), `CheckoutController` (201/402), `OrderController` + `OrderResource`/`OrderSummaryResource`.
- Frontend: Checkout page (order review + demo payment choice), payment result page, order history (paginated), order details. Keys are masked with Reveal/Copy.
- **Test-isolation problem found:** the multi-process concurrency test commits real rows. `DatabaseTruncation` only cleans up *before* a test, so 12 later tests saw leftover data. Fixed by also truncating in `tearDown()`.
- Verification (assistant's workspace: Laravel API + MySQL + Vite + headless Chrome):
  - **Full customer journey from the brief:** homepage (4 blocks) → typo search "minecrat" → product → best-price offer → add to cart as guest → login → cart €18.29 → checkout → demo payment → key delivered (masked; Reveal + Copy checked against the clipboard) → cart emptied → order details → order history. Decline path: no keys shown, cart kept, "Try again" then succeeds. 0 console errors.
  - **Database after the run:** the revealed key is sold to that order line and user; stock went from 5 to 4; 0 sold keys without an order line; 0 order lines holding more keys than their quantity; order line holds the price snapshot.
  - `php artisan test` → **82 passed, 327 assertions**, including the 6-process race test. `npm test` → **52 passed**. `tsc`, `eslint`, `vite build` clean.
  - **Mutation check:** without `lockForUpdate()` the race test failed 3/3 runs (6 buyers "paid" for 2 keys); with it, it passed 3/3.

## 2026-12-21 – Phase 6: integration and quality
- **Automated end-to-end tests** (Playwright, `npm run test:e2e`): 3 journeys in a real browser against the real API with an isolated database.
  1. The full brief journey: homepage → typo search → product → best offer → guest → login → cart → demo payment → key delivered, revealed, and the same key in order details.
  2. Decline → cart kept → retry succeeds.
  3. Register → redirected back to the protected page → sign out → protected pages blocked.
- **Accessibility audit** (axe-core, 12 pages): found 4 kinds of issue (missing `<h1>`, contrast 3.9:1 and 2.3:1, button names not containing their visible text, an unnamed image link). All fixed → **0 violations**.
- **Responsive audit:** no horizontal overflow on any of the 12 pages at 360 / 768 / 1366 px.
- **Security:** API security headers, `no-store` for personal data, a general API rate limit, and friendly messages for 5xx errors. Finding: with `APP_DEBUG=true` a database outage leaked SQL and a stack trace to the browser, so production must use `APP_DEBUG=false` (Phase 7 checklist).
- **Robustness:** "waking up the server" notice for slow requests, route error pages, and a search box that follows the URL (it no longer keeps old text on other pages).
- **New tests:** homepage modularity (blocks follow the backend order; one failing block doesn't break the others), store filters → API query, slow-server notice, friendly 5xx message, API security headers, rate-limit header, no internal details in production errors.
- Verification:
  - `php artisan test` → **86 passed, 343 assertions**; Pint style clean.
  - `npm test` → **58 passed**; `npm run test:e2e` → **3 passed**; `tsc`, `eslint`, `vite build` clean.
  - E2E mutation check: with checkout not emptying the cart, 2 of 3 journeys failed. The e2e run stayed inside `eneba_e2e`; the dev database was untouched.

## 2026-12-21 – Phase 7a: backend container for Render
- **Inspected first:** Laravel 13.48 / PHP ^8.3; production packages framework, sanctum, tinker; extensions required by the lockfile (`pdo_mysql` is the only one missing from the official image); `config/database.php` only had `ATTR_SSL_CA`, without server-certificate verification; 12 migrations, 6 seeders; no deployment files existed.
  - Confirmed `Pdo\Mysql` comes from `symfony/polyfill-php84`, a **production** dependency.
  - Found that `bootstrap/cache/packages.php` lists dev packages and would crash a `--no-dev` image.
- **Added:** `Dockerfile`, `.dockerignore`, `docker/` (Apache ports/vhost/production conf, PHP production ini, entrypoint, ISRG Root X1), `app:seed-if-empty`, `MYSQL_ATTR_SSL_VERIFY_SERVER_CERT` in `config/database.php`, `TRUSTED_PROXIES` support, `docs/DEPLOYMENT.md`, and `tests/Feature/DeploymentTest.php` (3 tests).
- **Verification** (assistant's workspace):
  - `.dockerignore`: exported the exact build context with `FROM scratch` (no base image needed). 165 files / 1.3 MB. `.env`, `.env.production`, a planted `private.key`, `vendor`, tests, `bootstrap/cache/*.php` and logs are absent; app code, configs, the certificate and covers are present.
  - **Image runtime emulated** step by step (Apache 2.4 + mod_php 8.3 on Ubuntu, same configs, as www-data):
    - `composer install --no-dev` removed 32 dev packages, and the classmap-authoritative autoloader was generated.
    - First boot: config/route/view caches built, 12 migrations and the seeders ran **over verified TLS**. Second boot: "Nothing to migrate" and "seeding skipped".
    - HTTP checks: `/up` 200; `https://` image URLs behind the proxy; all security headers present, HSTS only over HTTPS; `Server: Apache` with no versions; no `X-Powered-By`; `.env`/`composer.json`/`artisan`/`vendor` unreachable; login → cart → checkout delivered a key.
    - Fail-fast checks for a missing `APP_KEY`, `APP_DEBUG=true` and a bad CA path.
    - Health-check command exits 0 when up and 1 when down.
  - **Fixed during verification:** code files from Windows were mode 700 (unreadable for www-data), so permissions are now normalised in the Dockerfile. Apache couldn't reopen its log files as non-root, so it now uses piped loggers and Debian's extra access log is disabled. Lint fixes: numeric `USER`, JSON-form `HEALTHCHECK`, no remote `# syntax` directive.
  - **TLS proof** through Laravel's config: correct CA → connected (TLS 1.3); wrong CA, wrong host name, or no TLS → refused.
  - hadolint: no findings (one documented ignore: unpinned apt versions). `php artisan test` → **89 passed, 354 assertions**; Pint clean.
- **Not verified here:** a real `docker build`, because Docker Hub is blocked by the workspace's network allowlist (`docker build --check` also needs the base image), and a connection to a real TiDB cluster (needs the account).

## 2026-12-21 – Phase 7a review: deployment safety changes
- **Review findings (tested):**
  - Concurrent `migrate --force` crashes one of the runs.
  - `--isolated` fails on a fresh database.
  - `app:seed-if-empty` can half-seed a database that already has users.
  - Details in D46.
- **Changed:**
  - `docker/entrypoint.sh`: no migrations by default (read-only pending check + warning), no seeding, `APP_KEY` format check.
  - `SeedIfEmpty` replaced by `app/Console/Commands/DemoInstall.php` (`demo:install --force`).
  - `tests/Feature/DeploymentTest.php`: 5 new demo-install tests replace the seed-if-empty test.
  - `.gitignore`: `.env.tidb`.
  - `docs/DEPLOYMENT.md`: health-check steps, manual migration and demo-install runbook, Pre-Deploy option.
- **Verification:**
  - `php artisan test` → **93 passed, 1145 assertions**; Pint clean.
  - On a real (non-test) database, `demo:install`:
    - installs 33 products / 128 offers / 760 DEMO keys / 5 users / 41 orders;
    - refuses a second run;
    - refuses without `--force`;
    - refuses when only a user exists, leaving it untouched;
    - rolls back to zero rows when the last seeder fails.
  - Emulated container starts as www-data:
    - missing, non-base64 or short `APP_KEY` → refused;
    - empty database → warning, starts, creates no tables;
    - migrated database → "schema is up to date";
    - unreachable database → warning, still starts;
    - no products inserted by any start;
    - `RUN_MIGRATIONS=true` opt-in still migrates.

