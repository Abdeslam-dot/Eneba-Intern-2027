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
