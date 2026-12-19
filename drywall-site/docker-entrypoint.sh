#!/bin/sh
set -eu

UPLOAD_DIR="${UPLOAD_DIR:-/data/uploads}"

# Railway mounts volumes as root. Make sure the app user can write uploads.
mkdir -p "$UPLOAD_DIR"
chown -R nextjs:nodejs "$UPLOAD_DIR"

echo "[entrypoint] applying database migrations"
gosu nextjs prisma migrate deploy --schema ./prisma/schema.prisma

echo "[entrypoint] starting web server on ${HOSTNAME}:${PORT}"
exec gosu nextjs "$@"
