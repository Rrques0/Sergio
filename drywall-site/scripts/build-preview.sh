#!/bin/sh
# Builds the public site as static files for a hosted concept preview (e.g. GitHub Pages).
# No API routes, admin app or database: forms check required fields and show the
# normal confirmation flow without sending anything.
#
#   sh scripts/build-preview.sh /Sergio    # base path = repo name on GitHub Pages (same case)
#   -> output in ./preview-out
set -eu
BASE="${1:-}"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT

tar -C "$ROOT" --exclude=./node_modules --exclude=./.next --exclude=./preview-out --exclude=./pipeline --exclude=./.env -cf - . | tar -C "$WORK" -xf -
ln -s "$ROOT/node_modules" "$WORK/node_modules"
rm -rf "$WORK/src/app/api" "$WORK/src/app/admin" "$WORK/src/middleware.ts"

cd "$WORK"
DEMO_EXPORT=1 NEXT_PUBLIC_DEMO=1 NEXT_PUBLIC_BASE_PATH="$BASE" \
  NEXT_PUBLIC_SITE_URL="${PREVIEW_URL:-https://example.github.io$BASE}" \
  npx next build

rm -rf "$ROOT/preview-out"
cp -r out "$ROOT/preview-out"
touch "$ROOT/preview-out/.nojekyll"   # keep the _next/ folder (Jekyll drops underscore folders)
echo "Preview built in $ROOT/preview-out"
