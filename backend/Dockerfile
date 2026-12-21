#
# Production image for the Laravel API (Render web service, Docker runtime).
#
#   Build:  docker build -t eneba-api .            (run inside backend/)
#   Run:    docker run --env-file <your-env-file> -p 10000:10000 eneba-api
#
# The image contains NO secrets: no .env, no database credentials, no APP_KEY.
# All configuration comes from environment variables at runtime (Render dashboard).
#
# Layout: Apache + mod_php serving /var/www/html/public, running as the unprivileged
# www-data user on $PORT (Render sets PORT, default 10000).

FROM php:8.3-apache

# ---- System packages and PHP extensions ------------------------------------------------
# pdo_mysql: MySQL/TiDB driver (mysqlnd, supports TLS)   opcache: compiled-code cache
# Everything else Laravel needs (mbstring, openssl, tokenizer, ctype, dom, fileinfo...) is
# already compiled into the official image. unzip is used by Composer during the build.
# apt versions are not pinned on purpose: Debian removes old versions from its mirrors,
# which would break future builds; the php:8.3-apache base image fixes the OS release.
# hadolint ignore=DL3008
RUN apt-get update \
 && apt-get install -y --no-install-recommends unzip ca-certificates curl \
 && docker-php-ext-install -j"$(nproc)" pdo_mysql opcache \
 && a2enmod rewrite headers \
 && rm -rf /var/lib/apt/lists/*

# ---- PHP and Apache configuration -------------------------------------------------------
RUN cp "$PHP_INI_DIR/php.ini-production" "$PHP_INI_DIR/php.ini"
COPY docker/php/production.ini "$PHP_INI_DIR/conf.d/zz-production.ini"
COPY docker/apache/ports.conf /etc/apache2/ports.conf
COPY docker/apache/000-default.conf /etc/apache2/sites-available/000-default.conf
COPY docker/apache/production.conf /etc/apache2/conf-available/zz-production.conf
# Our vhost logs every request to the container output; Debian's extra file-based access
# log (other-vhosts-access-log) is redundant and would need a writable /var/log.
RUN a2enconf zz-production && a2disconf other-vhosts-access-log

# ---- TLS trust for TiDB Cloud ------------------------------------------------------------
# TiDB Cloud Starter/Serverless certificates are issued by Let's Encrypt, whose root is
# ISRG Root X1. The PEM is public (no secret); the build fails if the file is not exactly
# the official certificate (SHA-256 fingerprint pinned below).
ARG ISRG_ROOT_X1_SHA256=96BCEC06264976F37460779ACF28C5A7CFE8A3C0AAE11A8FFCEE05C0BDDF08C6
COPY docker/certs/isrgrootx1.pem /etc/ssl/certs/tidb/isrgrootx1.pem
RUN php -r 'exit(strtoupper(openssl_x509_fingerprint(file_get_contents("/etc/ssl/certs/tidb/isrgrootx1.pem"), "sha256")) === getenv("ISRG_ROOT_X1_SHA256") ? 0 : 1);' \
 || (echo "ERROR: CA certificate fingerprint mismatch" >&2 && exit 1)

# ---- Application -------------------------------------------------------------------------
COPY --from=composer:2 /usr/bin/composer /usr/local/bin/composer
WORKDIR /var/www/html
ENV COMPOSER_ALLOW_SUPERUSER=1 COMPOSER_NO_INTERACTION=1

# 1) Dependencies first (cached layer while composer.json/lock don't change).
#    --no-dev: no PHPUnit, Pint, Faker... in production. --no-scripts/--no-autoloader: the
#    application code is not copied yet.
COPY composer.json composer.lock ./
RUN composer install --no-dev --prefer-dist --no-progress --no-scripts --no-autoloader

# 2) Application code (.dockerignore keeps out .env, vendor/, tests, caches, logs...).
COPY . .

# 3) Optimised autoloader + package discovery (writes bootstrap/cache/packages.php for the
#    production package set), then remove Composer from the final image.
# 4) Permissions do not depend on where the image is built (files from Windows or some CI
#    checkouts arrive as 600/700): code is owned by root and read-only (644/755); only
#    storage/ and bootstrap/cache are writable, by www-data.
RUN composer dump-autoload --no-dev --optimize --classmap-authoritative \
 && rm /usr/local/bin/composer \
 && mkdir -p storage/framework/cache/data storage/framework/sessions storage/framework/views \
            storage/logs storage/app/public bootstrap/cache \
 && chown -R root:root /var/www/html \
 && find /var/www/html -type d -exec chmod 755 {} + \
 && find /var/www/html -type f -exec chmod 644 {} + \
 && chmod 755 docker/entrypoint.sh artisan \
 && chown -R www-data:www-data storage bootstrap/cache \
 && chmod -R u+rwX,g+rwX,o-rwx storage bootstrap/cache

# ---- Production defaults (all overridable in the Render dashboard) ----------------------
ENV PORT=10000 \
    APP_ENV=production \
    APP_DEBUG=false \
    LOG_CHANNEL=stderr \
    LOG_LEVEL=warning \
    QUEUE_CONNECTION=sync \
    MYSQL_ATTR_SSL_CA=/etc/ssl/certs/tidb/isrgrootx1.pem \
    MYSQL_ATTR_SSL_VERIFY_SERVER_CERT=true

# Never run as root: Apache can bind to 10000 (>1024) as www-data (uid/gid 33 on Debian).
USER 33:33
EXPOSE 10000

# Laravel's built-in /up route: the app boots and answers (Render also checks it).
HEALTHCHECK --interval=30s --timeout=5s --start-period=40s --retries=3 \
  CMD ["sh", "-c", "curl -fsS \"http://127.0.0.1:${PORT}/up\" > /dev/null || exit 1"]

ENTRYPOINT ["/var/www/html/docker/entrypoint.sh"]
CMD ["apache2-foreground"]
