#!/bin/sh
set -e

echo "Waiting for database..."
npx prisma migrate deploy

echo "Starting API..."
exec node dist/index.js
