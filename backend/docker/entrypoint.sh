#!/bin/sh
# Container startup for the Laravel API on Render.
#  1. refuse to start with unsafe or incomplete configuration
#  2. build Laravel's caches from the runtime environment variables
#  3. migrations are NOT run here by default (see docs/DEPLOYMENT.md, "Migrations"):
#     concurrent `migrate` runs from overlapping instances can crash each other.
#     Only a read-only warning is printed when migrations are pending.
#  4. demo data is NEVER inserted here; use `php artisan demo:install --force` deliberately
#  5. start Apache in the foreground
set -eu

: "${PORT:=10000}"
export PORT

fail() { echo "[entrypoint] ERROR: $*" >&2; exit 1; }

for name in APP_KEY DB_HOST DB_DATABASE DB_USERNAME; do
    eval "value=\${$name:-}"
    [ -n "$value" ] || fail "environment variable $name is not set (see docs/DEPLOYMENT.md)"
done

case "$APP_KEY" in
    base64:*) ;;
    *) fail "APP_KEY must be a 'base64:...' key generated once with: php artisan key:generate --show" ;;
esac
key_bytes=$(printf '%s' "${APP_KEY#base64:}" | base64 -d 2>/dev/null | wc -c) || key_bytes=0
[ "$key_bytes" -eq 32 ] || fail "APP_KEY is malformed (expected 32 bytes after base64 decoding)"

if [ "${APP_ENV:-production}" = "production" ] && [ "${APP_DEBUG:-false}" != "false" ]; then
    fail "APP_DEBUG must be false in production (it would expose stack traces and SQL)"
fi

if [ -n "${MYSQL_ATTR_SSL_CA:-}" ] && [ ! -r "$MYSQL_ATTR_SSL_CA" ]; then
    fail "MYSQL_ATTR_SSL_CA points to a missing file: $MYSQL_ATTR_SSL_CA"
fi

cd /var/www/html

echo "[entrypoint] caching config, routes, events and views"
php artisan optimize --no-interaction

if [ "${RUN_MIGRATIONS:-false}" = "true" ]; then
    # Opt-in only. Safe ONLY with a single instance and no overlapping deploys.
    echo "[entrypoint] RUN_MIGRATIONS=true: applying pending migrations"
    php artisan migrate --force --no-interaction
elif php artisan migrate:status --pending=1 --no-interaction > /dev/null 2>&1; then
    echo "[entrypoint] database schema is up to date"
else
    echo "[entrypoint] WARNING: migrations are pending or the database is unreachable." >&2
    echo "[entrypoint] Run 'php artisan migrate --force' once (see docs/DEPLOYMENT.md). Starting anyway." >&2
fi

echo "[entrypoint] starting web server on port ${PORT}"
exec "$@"
