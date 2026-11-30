#!/usr/bin/env bash
# Builds the app and publishes it to the gh-pages branch (GitHub Pages serves that branch).
# Usage: npm run deploy        (Supabase values come from .env.local)
set -euo pipefail
cd "$(dirname "$0")/.."

REMOTE=$(git remote get-url origin)
REPO=$(basename -s .git "$REMOTE")
BASE="/${REPO}"
[[ "$REPO" == *.github.io ]] && BASE=""

echo "→ Derleniyor (adres yolu: ${BASE:-/})"
rm -rf out
NEXT_PUBLIC_BASE_PATH="$BASE" npx next build
touch out/.nojekyll

echo "→ gh-pages dalına gönderiliyor"
cd out
git init -q -b gh-pages
git add -A
git -c user.name="Zurna yayın" -c user.email="yayin@zurna.local" commit -qm "Yayın $(date '+%Y-%m-%d %H:%M')"
git push -qf "$REMOTE" gh-pages
rm -rf .git
echo "✓ Yayınlandı. Birkaç dakika içinde güncellenir."
