# Eneba-style Game Key Marketplace

Internship assignment (Eneba 2027): a digital game-key marketplace with a store, a modular homepage, typo-tolerant search, multi-seller product pages, a cart, simulated checkout with digital key delivery, and authentication.

> **Status:** Phase 5 done: the full customer journey works, from search to the delivered key. Next: integration polish, then deployment.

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
npm test                      # unit + component tests
npm run build                 # type-check + production build
```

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

## Demo accounts (test-only)
| Email | Password |
|---|---|
| demo@eneba.test | Demo12345! |
| shopper1@eneba.test … shopper4@eneba.test | Demo12345! |

All sellers and activation keys (`DEMO-XXXXX-…`) are fictional. Payments are simulated; no real money is involved.

## Documentation
- [docs/API.md](docs/API.md) – REST API reference
- [DECISIONS.md](DECISIONS.md) – technical decisions and trade-offs
- [DEVELOPMENT_LOG.md](DEVELOPMENT_LOG.md) – milestones, issues, test results
- [AI_USAGE_LOG.md](AI_USAGE_LOG.md) – how AI was used, and where the full conversation is kept
