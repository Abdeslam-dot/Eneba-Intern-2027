# Technical decisions

Each entry: what we decided, why, and what we gave up.

## D1. Separate React SPA + Laravel REST API
- **Decision:** `frontend/` (React + TypeScript + Vite) and `backend/` (Laravel 13 REST API) are separate apps that communicate only over JSON/HTTPS.
- **Why:** The browser cannot be trusted, so pricing, payment and key allocation live only on the server. The split also matches the deployment targets (static frontend on Vercel, PHP backend on Render).
- **Trade-off:** We have to deal with CORS and cross-domain authentication (see D4).

## D2. One product = one platform + one region
- **Decision:** A product row is a sellable listing such as "Elden Ring – Steam – GLOBAL". The same game on another platform or region is a separate product.
- **Why:** This is how Eneba lists items, and an activation key only works on one platform in one region. It keeps the platform and region filters simple, exact matches.
- **Trade-off:** There's no parent "game" grouping, so a game's other editions aren't linked automatically. We can add this later if time allows.

## D3. Single atomic checkout with a simulated payment
- **Decision:** `POST /api/checkout` with `{ "simulate": "success" | "decline" }` does everything in one database transaction: recalculate prices, lock keys, create the order, record a demo payment, assign keys.
- **Why:** A separate pay step would require reserving keys and expiring those reservations. The atomic version can't leave a half-finished order or a key sold twice.
- **Trade-off:** It doesn't model real asynchronous payment providers (webhooks). The payment is clearly labelled as a demo, and no real money is involved.

## D4. Sanctum Bearer tokens instead of cookies
- **Why:** The frontend (vercel.app) and the API (onrender.com) are on different domains, where cross-site cookies are unreliable.
- **Trade-off:** A token stored in the browser can be stolen by an XSS bug. Mitigations: React escapes output by default, there's no `dangerouslySetInnerHTML`, and tokens are revoked on logout.

## D5. Hosting: Vercel + Render + TiDB Cloud Starter
- **Why:** These are free tiers. Aiven's free MySQL tier was retired (new free services blocked from 6 Nov 2026). TiDB Cloud Starter is MySQL-compatible and free.
- **Trade-offs:** Render's free tier sleeps after 15 minutes idle, so the first request can take about a minute; the frontend will show a "waking up" state. TiDB compatibility must be verified early. The fallback (Postgres) needs explicit approval first.

## D6. Money stored as DECIMAL(10,2), never FLOAT
- **Why:** Floats can't represent many decimal values exactly (0.1 + 0.2 ≠ 0.3). Models cast money with `decimal:2`, so PHP handles it as exact strings. This is covered by the test `test_prices_are_exact_decimals_not_floats`.

## D7. Stock is derived from keys, not stored
- **Decision:** An offer's stock = number of its `digital_keys` with `status = 'available'`. There's no separate `stock` column.
- **Why:** A separate counter can drift out of sync with the real inventory. The `(offer_id, status)` index keeps the count fast.

## D8. Activation keys encrypted at rest, unique by hash
- **Decision:** `digital_keys.code` uses Laravel's `encrypted` cast (AES-256 with `APP_KEY`). A SHA-256 `code_hash` column has a unique index.
- **Why:** A leaked database dump doesn't reveal sellable codes. Encryption is randomised, so uniqueness has to be checked on the hash.
- **Consequence:** Changing `APP_KEY` makes existing codes unreadable. The production database must be seeded with the production `APP_KEY`.

## D9. Order lines keep a snapshot
- **Decision:** `order_items` stores `product_title`, `platform_name`, `region_name`, `seller_name` and `unit_price` as they were at purchase time.
- **Why:** Later price or catalog changes must never rewrite a customer's history.

## D10. Delete rules (foreign keys)
- Catalog rows that something still depends on can't be deleted (`RESTRICT`). Offers and products are paused with `is_active` instead.
- A cart and its items are deleted with their user or cart (`CASCADE`).
- If an offer or product disappears, order lines keep their snapshot and the link becomes `NULL` (`SET NULL`).
- A user with orders can't be hard-deleted, because orders are financial records.

## D11. Enum-like columns are strings + PHP enums
- **Decision:** `status` columns are `VARCHAR`, mapped to PHP backed enums (`App\Enums\*`) through Eloquent casts. We don't use MySQL `ENUM`.
- **Why:** Adding a new status doesn't require altering the column, and it's portable to TiDB and Postgres.

## D12. Tests run on MySQL, not SQLite
- **Why:** Checkout depends on MySQL row locking (`SELECT … FOR UPDATE`), which SQLite doesn't support the same way. Tests use a separate `eneba_test` database, so they never touch dev data.

## D13. Placeholder cover art
- **Decision:** Product titles are real games and gift cards for realism, but descriptions are our own text and every image is a generated SVG (`backend/public/covers`, `backend/public/banners`).
- **Why:** Publisher box art and Eneba's own assets are copyrighted.

## D14. Search: our own scoring with an edit-distance typo fallback
- **Decision:** `SearchService` normalises text (lowercase, no accents or punctuation) and scores every title in this order: exact match > title prefix > substring > word-by-word matching. In word-by-word matching, each query word must match a title word exactly, as a prefix, or within an edit distance (Optimal String Alignment, where swapping two neighbouring letters counts as 1 edit). Allowed typos depend on word length: 0 for ≤3 letters, 1 for 4–5, 2 for 6 or more.
- **Typo matches are a fallback.** They're only returned when nothing matches without typos. Without this rule, "gate" would also return "Game Pass".
- **Why not MySQL FULLTEXT or `SOUNDEX`?** FULLTEXT handles neither typos nor short words well. `SOUNDEX` only fits English pronunciation and gives poor results for game titles.
- **Limitation:** titles are scored in PHP: about 1–2 ms for 33 products, and fine up to a few thousand. At real marketplace scale this would move to Meilisearch/OpenSearch behind the same `SearchService` interface.

## D15. One query service for every product list
- **Decision:** `ProductQueryService::cardQuery()` adds `lowest_price`, `lowest_original_price`, `offers_count` and `sold_count` as SQL subqueries. The store, search and homepage blocks all reuse it.
- **Why:** The price rule ("cheapest active offer with an available key") is defined once. A page of 24 products costs 5 SQL queries, so there's no N+1 problem.
- **Trade-off:** Correlated subqueries are recalculated on every request. With much more data we'd cache them or keep a denormalised `product_stats` table.

## D16. Homepage = layout endpoint + one endpoint per block
- `GET /homepage` returns which blocks to show and in which order, from the `homepage_sections` table. Each block then calls its own endpoint, which is backed by its own service.
- **Why:** This matches the brief ("each block gets its content from its own backend service"). Blocks load independently, so a failing block doesn't break the page. Reordering or hiding a block is a database change, not a frontend deploy.

## D17. `/search` (instant) vs `/products?q=` (results page)
- The header dropdown needs a few fast results; the results page needs filters, sorting and pagination. Both use the same `SearchService`, so results are consistent.

## D18. CORS allowlist from `FRONTEND_URL`
- Only origins listed in `FRONTEND_URL` (comma-separated) may call the API from a browser. Responses never name a foreign origin, so the browser blocks other sites. `supports_credentials` is `false` because we use Bearer tokens (D4).

## D19. Clean JSON 404s
- A custom exception renderer returns `{"message":"Resource not found."}` for `/api/*`. Laravel's default 404 message names internal model classes (`App\Models\Product`), which the API shouldn't reveal.

## D20. Own brand ("Keyrift"), Eneba-inspired look
- **Decision:** The UI uses Eneba's visual structure, studied on eneba.com: a vivid purple page, darker square cards, yellow call-to-action buttons, lime discounts, coloured region labels, and a bold price under a small "From". The name, logo, font (Montserrat, open licence), covers and all components are our own.
- **Why:** The brief asks for Eneba styling but forbids copying proprietary assets and branding.

## D21. Tailwind CSS v4 with design tokens
- Colours and the font are defined once as `@theme` variables in `src/index.css`; Tailwind generates classes from them (`bg-surface`, `text-cta`…). Changing the palette means editing one file.

## D22. Plain `fetch` API client instead of Axios
- `services/apiClient.ts` is about 50 lines: base URL from `VITE_API_URL`, JSON parsing, and an `ApiError` with the status and Laravel's field errors. Axios would add a dependency for features we don't need yet. In Phase 4 the Bearer token is added in this one place.

## D23. Small `useApi` hook instead of React Query
- **Decision:** `hooks/useApi.ts` handles loading/error/data, cancels outdated requests with `AbortController` (no race conditions while typing or filtering), offers `reload()` for "Try again", and keeps `previousData` so lists dim instead of flashing to a skeleton.
- **Why:** The app's data needs are simple, and a short hook is easier to explain line by line. **Trade-off:** there's no shared cache, so navigating back refetches. TanStack Query would be the next step for a larger app.

## D24. Store filters live in the URL
- Filters, sort, page and search text are query parameters (`/store?platform=steam&sort=price_asc&page=2`). Filtered pages can be shared and bookmarked, the Back button works, and the Store and Search pages share one `CatalogBrowser` component. All filtering and sorting is done by the backend.

## D25. Placeholder covers without platform badges
- The Phase 1 covers had the platform printed on the image, which duplicated the card's platform strip. They were regenerated as plain title art with a type label (GAME KEY / GIFT CARD / SUBSCRIPTION).

## D26. Token storage in `localStorage`
- The Sanctum token is kept in memory and in `localStorage`, so a reload keeps the user signed in.
- **Risk:** a script injected through an XSS bug could read it. **Mitigations:** React escapes all output and we never use `dangerouslySetInnerHTML`; tokens expire after 7 days; logout revokes the token on the server; the API answers 401 to an expired token and the app then signs out.
- **Alternative:** Sanctum's cookie mode (an HttpOnly cookie that scripts can't read). It needs the frontend and API on the same parent domain, which our Vercel + Render setup doesn't have (D4).

## D27. Real protection is on the backend
- Every cart endpoint sits behind `auth:sanctum`. Cart items are looked up **inside the current user's cart only**, so someone else's item id gives 404, not 403, and isn't revealed to exist.
- The frontend `ProtectedRoute` only improves the experience (it redirects guests to `/login`).

## D28. Cart stores ids and quantities, never prices
- `cart_items` has no price column, and `POST /cart/items` ignores a `price` field. Prices and totals are recalculated from `offers` on every request, in **integer cents** (`Money::toCents`).
- The cart response flags lines that became unbuyable since they were added (`inactive`, `sold_out`, `low_stock`). The final check happens again at checkout (Phase 5).

## D29. Guest → login → cart flow without a guest cart
- When a guest clicks "Add to cart", they're sent to `/login` with the chosen offer id in the router's navigation state. Right after login or registration the offer is added and the cart opens.
- **Why not a full guest cart:** that would need a second cart store plus merge logic, for little benefit in this assignment. The customer journey in the brief (select offer → add to cart → login → checkout) still works end to end.
- The return path is only accepted if it's an internal path (`/...`, not `//...`), so links can't redirect users to another site (open-redirect protection).

## D30. Login rate limit and generic errors
- A maximum of 5 attempts per minute per email + IP (`throttle:auth`) slows down password guessing.
- A wrong email and a wrong password get the same message, so attackers can't find out which emails are registered.

## D31. Checkout = one transaction + row locks
- `CheckoutService` runs inside `DB::transaction`:
  1. Lock the user's cart row (stops a double-click from checking out twice).
  2. Re-read the offers and their prices.
  3. `SELECT … FOR UPDATE` exactly the keys to sell.
  4. Create the order and its price snapshot.
  5. Take the simulated payment.
  6. Mark the keys sold and link each one to its order line.
  7. Empty the cart.
- Any exception (e.g. not enough keys) rolls **everything** back: no order, payment or sold key is left behind.
- **Why `FOR UPDATE`:** a second checkout that wants the same key waits until the first commits, then sees the key as sold and gets 409. A key can't be sold twice.
- **Why not `SKIP LOCKED`:** it would let a second buyer take *other* free keys without waiting (faster), but MySQL-compatible hosts don't all support it (TiDB, D5). Plain `FOR UPDATE` is correct everywhere, and checkouts are short.
- **Deadlock prevention:** lines are always locked in `offer_id` order, so two checkouts never wait on each other in a circle.

## D32. A declined payment is recorded, not rolled back
- A simulated decline saves a `failed` order + payment (useful history; mirrors real payment logs), sells no key, and keeps the cart for a retry. HTTP **402** carries the failed order so the UI can show its result page.
- Business errors that make checkout impossible (sold out, offer paused, empty cart) roll back completely and return **409/422** with a plain message (`CheckoutException::render()`).

## D33. A real concurrency test, not only a sequential one
- `CheckoutConcurrencyTest` starts **6 separate PHP processes** that all buy the same offer (2 keys) at the same instant against MySQL. It asserts exactly 2 paid orders, 2 sold keys linked to different order lines, and 4 rejections with nothing saved.
- It commits real data (other processes can't see a test transaction), so it uses `DatabaseTruncation` and also empties the tables afterwards.
- **Proof that the test is meaningful:** with `lockForUpdate()` removed, all 6 buyers "paid" for 2 keys (3/3 runs failed). With the lock, 3/3 runs passed.

## D34. Key visibility
- Codes are decrypted only in `OrderResource`, only for **paid** orders, and orders are only loaded through `$request->user()->orders()`, so another user's order gives 404.
- In the UI, keys are masked (`DEMO-•••••-…-WB4ZN`) until "Reveal" is clicked, to protect against shoulder-surfing and screen sharing, and there's a copy button.

## D35. Ownership checks via scoped queries instead of Policies
- Cart items and orders are fetched *through the current user* (`$user->orders()->findOrFail($id)`). This makes it impossible to forget an authorization check and returns 404 rather than 403. A Laravel Policy would be the next step if there were roles (e.g. an admin who may see all orders).

## D36. End-to-end tests isolated from the developer's data
- Playwright (`frontend/e2e`) drives a real browser against the real API. It runs on its own ports (API 8001, web 5174) and its **own database** (`eneba_e2e`), which `global-setup.ts` resets and seeds before every run.
- The API is started with PHP's built-in server and Laravel's router script, not `php artisan serve`: the `serve` command deliberately strips environment variables such as `DB_DATABASE` from its child process.
- Verified: the e2e user exists only in `eneba_e2e`, and breaking "empty the cart after payment" makes 2 of the 3 journeys fail.

## D37. Security headers and a general rate limit on the API
- `SecurityHeaders` middleware adds `nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, a deny-all CSP (the API only serves JSON), `Permissions-Policy`, HSTS over HTTPS, and `Cache-Control: no-store` on authenticated responses (carts, orders and keys must not be cached).
- Rate limit `api`: 120 requests per minute per user (or IP for guests), on top of the stricter login (5/min) and checkout (10/min) limits.
- **Production requires `APP_DEBUG=false`.** During testing, a database outage with debug on sent SQL and a stack trace to the browser. The frontend now also replaces any 5xx message with a generic one.

## D38. Accessibility checked with axe-core
- All 12 pages (signed out and signed in) were audited with axe-core: **0 violations**. Fixes made:
  - a `<h1>` on every page
  - text colours meeting WCAG AA contrast, chosen by calculating the ratios
  - button names that contain their visible text (WCAG 2.5.3, "Add to cart – Seller offer")
  - a decorative duplicate image link removed from the tab order
  - dark text on the red "Payment failed" badge
- Already in place: the search box is an ARIA combobox with keyboard navigation, form errors are linked with `aria-describedby`, status messages use `role="status"`/`alert`, and there's a skip link.

## D39. Explaining free-hosting cold starts
- The API client counts requests pending for more than 3 s, and a `SlowServerNotice` says the demo server is waking up (Render's free tier sleeps after 15 minutes). Evaluators see an explanation instead of what looks like a broken page.

## D40. Crash safety in the UI
- React Router `errorElement`s show a "Something went wrong / Reload" page if a page throws while rendering, instead of a blank screen, and keep the header and footer when only one page fails.

## D41. Docker image: Apache + mod_php, non-root, configured at runtime
- **Base image:** `php:8.3-apache` (same PHP minor as development). It adds `pdo_mysql` and `opcache`; every other extension the lockfile needs is already compiled in. Apache + mod_php is one process tree with no extra supervisor, unlike nginx + php-fpm. `php artisan serve` is a development server and isn't used.
- The container runs as **www-data (uid 33)** and Apache listens on `$PORT` (10000). Only `storage/` and `bootstrap/cache` are writable; code is read-only (644/755) whatever the build machine's file modes are. Files from Windows arrived as 700 and broke the first emulated boot.
- Logs go through Apache **piped loggers** (`|/bin/cat`): a non-root process may not be allowed to reopen `/dev/stderr`, but `cat` inherits the already-open stream.
- `artisan optimize` runs **at container start**, not at build time, so caches are built from Render's runtime variables and no secret is baked into an image layer.

## D42. Verified TLS to TiDB with a pinned public CA
- TiDB Cloud Starter uses Let's Encrypt certificates, so the image trusts exactly **ISRG Root X1** (`docker/certs/isrgrootx1.pem`, taken from the Mozilla CA store). The build checks its SHA-256 fingerprint `96BCEC06…BDDF08C6` and fails on any mismatch.
- `config/database.php` gained `MYSQL_ATTR_SSL_VERIFY_SERVER_CERT`. With it set to `true`, PDO checks the certificate chain **and** that the certificate matches `DB_HOST`.
- Proven against a TLS-only MySQL user using Laravel's real config: the correct CA connects with **TLS 1.3**; a wrong CA, a host name not in the certificate, and a connection without TLS are all **refused**.
- Both options stay unset locally, so the development setup is unchanged.

## D43. ~~Migrations on start, seeding only when empty~~ (replaced by D46)
- First version: the entrypoint ran `migrate --force`, and `app:seed-if-empty` seeded when the products table was empty. A production-safety review found both unsafe (see D46).

## D44. Trusted proxies via `TRUSTED_PROXIES`
- Render terminates HTTPS and forwards HTTP. With `TRUSTED_PROXIES=*`, Laravel honours `X-Forwarded-*`: `https://` image URLs (no mixed content on Vercel), HSTS, and the real client IP for rate limits.
- Unset by default, so locally a client **can't** fake HTTPS or its IP with forged headers (tested both ways).

## D45. Fail-fast startup
- The container refuses to start with a missing `APP_KEY`/DB setting, with `APP_DEBUG=true` in production (it once leaked SQL in testing, D37), or with a missing CA file. A clear log line is better than a half-working deploy.

## D46. Migrations and demo data are explicit, manual steps (replaces D43)
- **Migrations never run at container start.** Tested: two concurrent `migrate --force` runs on an empty database → one crashed with `Table 'migrations' already exists`. That can happen with overlapping deploys or several instances, and `set -e` would turn it into a failed start. `migrate --isolated` doesn't help on a fresh database: its `cache_locks` table is created by the migrations themselves (tested). The entrypoint now only runs the read-only `migrate:status --pending` and logs a warning. Migrations are run once, by hand, from one machine (`migrate --force --env=tidb`), or later by Render's paid Pre-Deploy Command. `RUN_MIGRATIONS=true` stays as a documented opt-in for a local single container only.
- **No automatic seeding.** Tested: with an existing `demo@eneba.test` account and an empty catalog, `app:seed-if-empty` inserted the catalog, then failed on the duplicate e-mail and left the database **half-seeded**, after which its guard would skip forever. It was replaced by `demo:install --force`:
  - It refuses unless all 16 application tables are empty.
  - It runs everything in one transaction (rollback proven on a real database, not only inside the test transaction).
  - It only inserts.
  - It rolls back unless every key matches `DEMO-XXXXX-XXXXX-XXXXX-XXXXX`.
- **APP_KEY:** comes only from Render's environment. It is never generated in the image or at start. The entrypoint now also rejects a key that isn't `base64:` + 32 bytes.
- `/up` stays shallow (no database query), so a short TiDB outage doesn't make Render restart healthy containers.
