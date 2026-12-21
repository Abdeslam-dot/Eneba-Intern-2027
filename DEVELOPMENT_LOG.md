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
