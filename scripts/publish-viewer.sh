#!/bin/sh
# Publishes film/viewer.html to GitHub Pages (branch gh-pages), without the footage.
# Usage: scripts/publish-viewer.sh, after `pnpm run build` in film/
set -eu
root=$(cd "$(dirname "$0")/.." && pwd)
site=$(mktemp -d)
mkdir "$site/lib"
sed 's# src="assets/excerpt.mp4"##' "$root/film/viewer.html" > "$site/index.html"
cp "$root/film/lib/viewer.js" "$root/film/lib/data-threads-unnamed.js" "$root/film/lib/data-threads-stream.js" "$site/lib/"
touch "$site/.nojekyll"
[ "${1:-}" = --dry-run ] && { echo "$site"; exit; }
cd "$site"
git init -q -b gh-pages
git config user.name "$(git -C "$root" config user.name)"
git config user.email "$(git -C "$root" config user.email)"
git add -A
git commit -qm "Publish the viewer from $(git -C "$root" rev-parse --short HEAD)"
git push -f "$(git -C "$root" remote get-url origin)" gh-pages
