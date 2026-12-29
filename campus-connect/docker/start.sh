#!/usr/bin/env bash
set -e

cd /var/www/html

mkdir -p database storage/framework/cache storage/framework/sessions storage/framework/views storage/logs bootstrap/cache
touch database/database.sqlite

if [ ! -f .env ]; then
    cp .env.example .env
fi

# Ensure a valid 32-byte base64 APP_KEY is available
if [ -z "${APP_KEY:-}" ]; then
    export APP_KEY="base64:$(php -r 'echo base64_encode(hash("sha256", getenv("RENDER_SERVICE_ID") ?: "campusconnect-render-key", true));')"
fi

# Set APP_URL from Render if provided
if [ -n "${RENDER_EXTERNAL_URL:-}" ] && [ -z "${APP_URL:-}" ]; then
    export APP_URL="${RENDER_EXTERNAL_URL}"
fi

chown -R www-data:www-data storage bootstrap/cache database

php artisan storage:link || true
php artisan migrate --force

# Seed demo data on first boot when users table is empty
php -r '
require "vendor/autoload.php";
$app = require "bootstrap/app.php";
$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();
if (\App\Models\User::count() === 0) { exit(1); }
' || php artisan db:seed --force

php artisan config:cache
php artisan route:cache
php artisan view:cache

# Bind Apache to Render's dynamic $PORT (defaults to 10000)
PORT="${PORT:-10000}"
sed -ri "s/Listen 80/Listen ${PORT}/g" /etc/apache2/ports.conf
sed -ri "s/:80>/:${PORT}>/g" /etc/apache2/sites-available/000-default.conf

exec apache2-foreground
