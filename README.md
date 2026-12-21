# Eneba-style Game Key Marketplace

Internship assignment (Eneba 2027): a digital game-key marketplace with a store, a modular homepage, typo-tolerant search, multi-seller product pages, a cart, simulated checkout with digital key delivery, and authentication.

> **Status:** Feature-complete and tested end to end. Backend container for Render prepared ([docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)); deployment in progress.

![Homepage](docs/screenshots/home.jpg)

## Tech stack
| Layer | Technology |
|---|---|
| Frontend | React 19 + TypeScript + Vite, Tailwind CSS 4, React Router 8 |
| Backend | PHP 8.3, Laravel 13, REST API, Laravel Sanctum |
| Database | MySQL 8.4 (production: TiDB Cloud Starter, MySQL-compatible) |
| Tests | PHPUnit 12 (backend), Vitest + React Testing Library (frontend) |
| Hosting | Vercel (frontend), Render (backend) |

## Local setup (Windows + Laragon)
Prerequisites: PHP ≥ 8.3, Composer, MySQL 8, Node 22, Git.

```bash
# 1. Databases (add -p if your MySQL root user has a password)
mysql -u root -e "CREATE DATABASE eneba CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci; CREATE DATABASE eneba_test CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"

# 2. Backend
cd backend
composer install
copy .env.example .env        # then set DB_USERNAME / DB_PASSWORD if needed
php artisan key:generate
php artisan migrate:fresh --seed
php artisan test
php artisan serve             # http://localhost:8000
```

```bash
# 3. Frontend (second terminal)
cd frontend
copy .env.example .env        # VITE_API_URL=http://localhost:8000/api
npm install
npm run dev                   # http://localhost:5173
```

## Testing

| Level | Command | What it covers |
|---|---|---|
| Backend (PHPUnit, MySQL `eneba_test`) | `cd backend && php artisan test` | 86 tests: catalog, filters, sorting, search + typo tolerance, homepage blocks, auth, rate limits, cart rules, checkout (success, decline, rollback, last key), order privacy, security headers, and a **6-process race test** proving a key is never sold twice |
| Frontend (Vitest + Testing Library) | `cd frontend && npm test` | 58 tests: components, search box, filters, homepage modularity, auth forms, protected routes, cart, checkout states, loading/error/empty states |
| End to end (Playwright) | `cd frontend && npm run test:e2e` | The whole customer journey in a real browser against the real API (own DB `eneba_e2e`, ports 8001/5174) |

One-time setup for the end-to-end tests:
```bash
mysql -u root -e "CREATE DATABASE eneba_e2e CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci"
cd frontend
npx playwright install chromium
```

Quality checks used during development: axe-core accessibility audit (0 violations on all 12 pages), overflow checks at 360/768/1366 px, `tsc`, ESLint, Laravel Pint.

## Features (so far)
- **Homepage** built from independent backend blocks: hero carousel, best sellers, special deals, new arrivals.
- **Store** with platform / region / category / price / in-stock filters, 5 sort orders and pagination. Everything is kept in the URL, so it can be shared and works with the Back button.
- **Global search** in the header: instant suggestions that tolerate typos ("eldn rign" → Elden Ring), keyboard navigation, and a full results page with the same filters.
- **Product page** comparing every seller's offer, with the best in-stock price highlighted.
- **Accounts**: register, sign in, sign out (Sanctum tokens, rate-limited, 7-day expiry). Protected pages on the frontend **and** the API.
- **Cart** stored on the server: add, change quantity (limited to stock), remove. Totals are calculated by the server; unavailable items are flagged.
- A guest who picks an offer is asked to sign in, and the offer is then added automatically.
- **Checkout with a simulated payment** (choose success or decline, clearly labelled DEMO, no card data). Prices are re-read from the database, the keys are **locked and allocated in one transaction**, and a key can never be sold twice (proven by a multi-process race test).
- **Key delivery**: keys are shown on the payment result page and in order details, masked until revealed, with a copy button.
- **Order history** with paid and failed orders, plus order details with the price as paid.
- Loading, error (with retry), empty and not-found states everywhere; responsive down to 360 px; accessible search box (ARIA combobox).

| Store | Product | Mobile |
|---|---|---|
| ![Store](docs/screenshots/store.jpg) | ![Product](docs/screenshots/product.jpg) | ![Mobile](docs/screenshots/mobile.jpg) |

| Cart | Checkout | Keys delivered |
|---|---|---|
| ![Cart](docs/screenshots/cart.jpg) | ![Checkout](docs/screenshots/checkout.jpg) | ![Result](docs/screenshots/result.jpg) |

## API
Endpoints (see [docs/API.md](docs/API.md) for parameters, response shapes and errors):

| Endpoint | Purpose |
|---|---|
| `GET /api/products` | Store: filters (platform, region, category, price), sorting, pagination, `q` search |
| `GET /api/products/{slug}` | Product details |
| `GET /api/products/{slug}/offers` | Seller offers to compare |
| `GET /api/search?q=` | Typo-tolerant instant search |
| `GET /api/filters` | Filter options for the store sidebar |
| `GET /api/homepage` + `/hero`, `/best-sellers`, `/deals`, `/new-arrivals` | Homepage layout and its independent blocks |
| `POST /api/register`, `/login`, `/logout`, `GET /api/user` | Authentication (Bearer token) |
| `GET /api/cart`, `POST /api/cart/items`, `PATCH`/`DELETE /api/cart/items/{id}` | Cart (signed in) |
| `POST /api/checkout` | Demo payment + key allocation (signed in) |
| `GET /api/orders`, `GET /api/orders/{id}` | Order history and details with keys (signed in) |

## Requirement checklist (assignment §14)
| Requirement | Status |
|---|---|
| React + TypeScript frontend, Laravel backend, MySQL | ✅ |
| Homepage blocks from their own backend services | ✅ `GET /api/homepage` + 4 block endpoints, tested |
| Store with real products, filtering, sorting | ✅ platform, region, category, price, in-stock; 5 sorts; pagination |
| Global search, partial matching, typo tolerance | ✅ edit-distance fallback (declared scope: up to 1–2 typos per word, see DECISIONS D14) |
| Product details with multiple seller offers | ✅ |
| Registration, login, protected routes and APIs | ✅ Sanctum tokens; 401 from the API, redirect in the UI |
| Cart | ✅ server-side, prices from the database |
| Simulated checkout, correct key allocation, no duplicates | ✅ one transaction + `FOR UPDATE`; race test with 6 processes |
| Order history | ✅ list + details with keys |
| Responsive design | ✅ checked at 360/768/1366 px |
| Important automated tests pass | ✅ 86 backend + 58 frontend + 3 end-to-end |
| README complete | ✅ (deployment URL added in Phase 7) |
| GitHub repository accessible | ⏳ Phase 7 |
| Public deployment works | ⏳ Phase 7 |
| Full AI conversation history preserved | ⏳ exported at submission (see AI_USAGE_LOG.md) |

## Demo accounts (test-only)
| Email | Password |
|---|---|
| demo@eneba.test | Demo12345! |
| shopper1@eneba.test … shopper4@eneba.test | Demo12345! |

All sellers and activation keys (`DEMO-XXXXX-…`) are fictional. Payments are simulated; no real money is involved.

## Documentation
- [docs/API.md](docs/API.md) – REST API reference
- [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) – Docker image, Render settings, environment variables, TiDB TLS
- [DECISIONS.md](DECISIONS.md) – technical decisions and trade-offs
- [DEVELOPMENT_LOG.md](DEVELOPMENT_LOG.md) – milestones, issues, test results
- [AI_USAGE_LOG.md](AI_USAGE_LOG.md) – how AI was used, and where the full conversation is kept
