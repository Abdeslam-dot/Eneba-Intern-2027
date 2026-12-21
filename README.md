# Eneba-style Game Key Marketplace

Internship assignment (Eneba 2027): a digital game-key marketplace with a store, a modular homepage, typo-tolerant search, multi-seller product pages, a cart, simulated checkout with digital key delivery, and authentication.

> **Status:** Phase 2 (catalog, search and homepage APIs) done. This README grows with each phase.

## Tech stack
| Layer | Technology |
|---|---|
| Frontend | React + TypeScript + Vite (Tailwind CSS, React Router) |
| Backend | PHP 8.3, Laravel 13, REST API, Laravel Sanctum |
| Database | MySQL 8.4 (production: TiDB Cloud Starter, MySQL-compatible) |
| Tests | PHPUnit 12 (backend) |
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

## API
Public endpoints (see [docs/API.md](docs/API.md) for parameters and response shapes):

| Endpoint | Purpose |
|---|---|
| `GET /api/products` | Store: filters (platform, region, category, price), sorting, pagination, `q` search |
| `GET /api/products/{slug}` | Product details |
| `GET /api/products/{slug}/offers` | Seller offers to compare |
| `GET /api/search?q=` | Typo-tolerant instant search |
| `GET /api/filters` | Filter options for the store sidebar |
| `GET /api/homepage` + `/hero`, `/best-sellers`, `/deals`, `/new-arrivals` | Homepage layout and its independent blocks |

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
