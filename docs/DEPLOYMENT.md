# Deploying the API to Render (Docker) with TiDB Cloud

The Laravel API runs as a **Docker web service on Render**. The database is **TiDB Cloud Starter** (MySQL-compatible) over **verified TLS**. The React frontend goes to Vercel (separate guide).

```
Browser ──HTTPS──▶ Vercel (React)
   │
   └──HTTPS──▶ Render edge ──HTTP──▶ container :$PORT  (Apache + PHP 8.3, user www-data)
                                         │
                                         └──TLS (verified, ISRG Root X1)──▶ TiDB Cloud :4000
```

## Files

| File | Purpose |
|---|---|
| `backend/Dockerfile` | `php:8.3-apache`, adds `pdo_mysql` + `opcache`, installs Composer deps with `--no-dev`, copies the app, normalises permissions, runs as `www-data` (uid 33) on `$PORT` |
| `backend/.dockerignore` | Keeps `.env*`, keys, `vendor/`, `node_modules/`, tests, logs and **`bootstrap/cache/*.php`** (it lists dev packages and would crash a `--no-dev` image) out of the build |
| `backend/docker/apache/*.conf` | `Listen ${PORT}`; DocumentRoot `public/` only; no version banners; logs to the container output |
| `backend/docker/php/production.ini` | Errors hidden from responses; OPcache on, no file re-checks |
| `backend/docker/certs/isrgrootx1.pem` | Let's Encrypt **ISRG Root X1** (TiDB Cloud's CA). Public, no secret. The build **fails** unless its SHA-256 fingerprint is `96BCEC06…BDDF08C6` |
| `backend/docker/entrypoint.sh` | Safety checks → `artisan optimize` → read-only migration check → Apache. **Never migrates or seeds by default** |
| `backend/app/Console/Commands/DemoInstall.php` | `php artisan demo:install --force`: run by hand, once, into an empty database (see section 4) |

**What the image never contains:** `.env`, database credentials, `APP_KEY`, dev dependencies, tests. All configuration comes from Render's environment variables at runtime.

## Startup sequence (`docker/entrypoint.sh`)

1. **Refuses to start** if `APP_KEY`, `DB_HOST`, `DB_DATABASE` or `DB_USERNAME` is missing, if `APP_KEY` isn't a valid `base64:` 32-byte key, if `APP_DEBUG` isn't `false` with `APP_ENV=production`, or if the CA file is missing. It **never generates** an `APP_KEY`.
2. `php artisan optimize`: caches config, routes, events and views **from the runtime variables**. Caching at build time would bake in the wrong values or secrets.
3. **No migrations.** It only runs the read-only `migrate:status --pending` and logs a `WARNING` if migrations are pending (or the database can't be reached). It still starts, so a short database outage doesn't cause a restart loop. Migrations are a separate, deliberate step (section 4).
4. **No seeding, ever.** Demo data is only inserted by running `demo:install --force` by hand (section 4).
5. `exec apache2-foreground`.

**Why migrations don't run at startup:** two `migrate` runs at the same time (overlapping deploys, or more than one instance) race on the `migrations` table. In a test, one of two concurrent runs crashed with `Table 'migrations' already exists`. Laravel's `--isolated` lock doesn't help on a fresh database, because its lock table is created *by* the migrations. `RUN_MIGRATIONS=true` still exists as an opt-in for a local `docker run`, but **don't set it on Render**.

## 1. TiDB Cloud (do this first)

1. Create a **TiDB Cloud Starter** cluster. Choose a region close to Render's, e.g. AWS Frankfurt for Render's Frankfurt region.
2. In the cluster's **Connect** dialog, choose a general MySQL client and generate a password. Note the **host** (`gateway01.<region>.prod.aws.tidbcloud.com`), **port** `4000`, and **user** (it has a prefix, e.g. `4Xyz….root`).
3. Render's free tier has no fixed outbound IP. If TiDB asks which networks may connect, allow public access (TLS + password still protect it).
4. In TiDB's **SQL Editor**: `CREATE DATABASE eneba_marketplace;` (skip if it already exists)

## 2. Render web service

Render Dashboard → **New → Web Service** → connect the GitHub repository:

| Setting | Value |
|---|---|
| Language / Runtime | **Docker** |
| Branch | `main` |
| **Root Directory** | `backend` |
| Dockerfile Path | `./Dockerfile` (relative to the root directory) |
| Docker Build Context | `.` |
| Region | Frankfurt (or the region nearest your TiDB cluster) |
| Instance type | Free |
| **Health Check Path** | `/up` |

### Environment variables

Set these in the service's **Environment** tab. Don't commit them anywhere.

| Variable | Example / value | Notes |
|---|---|---|
| `APP_KEY` | `base64:…` | **Secret.** Generate once with `php artisan key:generate --show`. **Never change it later:** activation keys are encrypted with it |
| `APP_URL` | `https://<service>.onrender.com` | Public URL of this service |
| `FRONTEND_URL` | `https://<project>.vercel.app` | CORS allowlist (comma-separated for several) |
| `TRUSTED_PROXIES` | `*` | Render terminates HTTPS. Needed for `https://` image URLs, HSTS and real client IPs |
| `DB_HOST` | `gateway01.eu-central-1.prod.aws.tidbcloud.com` | From TiDB's Connect dialog |
| `DB_PORT` | `4000` | |
| `DB_DATABASE` | `eneba_marketplace` | |
| `DB_USERNAME` | `<prefix>.root` | |
| `DB_PASSWORD` | `…` | **Secret** |

Already set inside the image (override only if needed):

| Variable | Image default |
|---|---|
| `APP_ENV` / `APP_DEBUG` | `production` / `false` (the container refuses `APP_DEBUG=true`) |
| `PORT` | `10000` (Render's default) |
| `LOG_CHANNEL` / `LOG_LEVEL` | `stderr` / `warning`: logs appear in Render's Logs tab |
| `QUEUE_CONNECTION` | `sync` (no worker process on the free tier) |
| `MYSQL_ATTR_SSL_CA` | `/etc/ssl/certs/tidb/isrgrootx1.pem` |
| `MYSQL_ATTR_SSL_VERIFY_SERVER_CERT` | `true` (certificate chain **and** host name are verified) |
| `RUN_MIGRATIONS` | `false` (leave it: run migrations as described in section 4) |

Leave `CACHE_STORE` and `SESSION_DRIVER` at their default (`database`). The rate limiter then works across restarts.

### Health check (`/up`)

Set it while creating the service (the **Health Check Path** row above). For an existing service: **Dashboard → your service → Settings → Health Checks → Edit**, enter `/up`, then save.

- A new deploy only goes live after `/up` answers `200`. If it never does, Render keeps the previous version running.
- If a running instance keeps failing the check, Render first stops sending it traffic and then restarts it.
- `/up` only checks that Laravel boots. It deliberately doesn't query TiDB, so a short database hiccup doesn't cause restarts.

## 3. Deploy

Click **Create Web Service**. The first start logs `WARNING: migrations are pending`. That's expected: the database is still empty. Do section 4 next.

## 4. Migrations and demo data (manual, from your PC)

Both commands run **from your own computer**, in the `backend` folder (Laragon terminal), against TiDB. They use a local, git-ignored file, so your normal `.env` is never touched.

**One-time setup:** create `backend/.env.tidb` (it's in `.gitignore`; never commit it):

```dotenv
APP_KEY=base64:...        # EXACTLY the same value as on Render
DB_CONNECTION=mysql
DB_HOST=gateway01.<region>.prod.aws.tidbcloud.com
DB_PORT=4000
DB_DATABASE=eneba_marketplace
DB_USERNAME=<prefix>.root
DB_PASSWORD=...
MYSQL_ATTR_SSL_CA="C:/Users/abdoa/Desktop/Eneba Intern/backend/docker/certs/isrgrootx1.pem"
MYSQL_ATTR_SSL_VERIFY_SERVER_CERT=true
```

`APP_KEY` must match Render's. The demo activation keys are encrypted with it, so keys written with a different key can't be read by the live API.

**Migrations** (first deploy, and again whenever a commit adds a migration):

```bash
php artisan migrate:status --env=tidb      # what is pending
php artisan migrate --force --env=tidb     # apply it (never migrate:fresh)
```

Run it **once**, from one terminal. Order for a deploy that adds a migration: run the migration first, then push the code. Keep migrations additive (new tables/columns), because the old version keeps serving until the new one passes `/up`.

**Demo data** (once, right after the first migration):

```bash
php artisan demo:install --force --env=tidb
```

- It **refuses** unless every application table (users, catalog, offers, keys, carts, orders, payments, homepage) is empty. It lists the non-empty tables and changes nothing.
- It runs in **one transaction**: if anything fails, everything is rolled back.
- It only inserts, so existing rows are never updated or deleted.
- Every key must be a fictional `DEMO-XXXXX-XXXXX-XXXXX-XXXXX` code, or the whole install is rolled back.
- Without `--force` it does nothing.

**Later, on a paid Render instance:** put `php artisan migrate --force` in the service's **Pre-Deploy Command**. It runs once per deploy, before the new version starts, and a failure cancels the deploy. That replaces the manual migration step. Demo data stays a manual `demo:install`.

## 5. Verify

```bash
API=https://<service>.onrender.com
curl -i $API/up                                    # 200
curl -s "$API/api/products?per_page=1"              # JSON; image_url starts with https://
curl -s $API/api/homepage                           # 4 blocks
curl -sI $API/api/filters | grep -i -E "strict-transport|x-frame|x-content-type"
curl -s $API/api/products/does-not-exist            # {"message":"Resource not found."} (no stack trace)
```

In **Logs** each start shows the `[entrypoint]` steps and `database schema is up to date`. If it says `WARNING: migrations are pending`, run section 4's migration command.

The free tier sleeps after 15 idle minutes, and the next request takes about a minute (the frontend shows a "waking up" notice).

## Building and running the image yourself (optional)

Needs Docker (e.g. Docker Desktop):

```bash
cd backend
docker build -t eneba-api .
# a local env file with the variables above (never commit it):
docker run --rm -p 10000:10000 --env-file ../render.env.local eneba-api
curl http://localhost:10000/up
```

## Troubleshooting

| Symptom in Render logs | Cause / fix |
|---|---|
| `[entrypoint] ERROR: environment variable … is not set` | Add the missing variable |
| `APP_DEBUG must be false` | Remove `APP_DEBUG` or set it to `false` |
| `APP_KEY must be a 'base64:...' key` / `APP_KEY is malformed` | Paste the full value from `php artisan key:generate --show`, including `base64:` |
| `WARNING: migrations are pending` | Run `php artisan migrate --force --env=tidb` (section 4) |
| `demo:install`: `Refusing to install demo data` | The database already has data. Nothing was changed; that's intended |
| `SQLSTATE[HY000] [2002] Cannot connect to MySQL using SSL` | Wrong `DB_HOST`. It must be TiDB's host name, because the certificate is checked against it |
| `Access denied for user` | Username without its TiDB prefix, or wrong password |
| Images load over `http://` / mixed-content warnings | `TRUSTED_PROXIES=*` missing |
| CORS error in the browser | `FRONTEND_URL` doesn't exactly match the Vercel origin (scheme + host, no trailing slash) |
| Keys show as unreadable after a redeploy | `APP_KEY` was changed. Restore the original value |
