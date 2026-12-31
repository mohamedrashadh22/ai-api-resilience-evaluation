#!/bin/sh

set -e

echo "Initializing PostgreSQL database..."

npm run db:init

echo "Database initialization completed."

echo "Starting Express API..."

exec node src/server.js