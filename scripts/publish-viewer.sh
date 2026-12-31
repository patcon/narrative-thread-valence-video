#!/bin/sh
# Publishes film/viewer.html to GitHub Pages (branch gh-pages). The footage is not in the repo:
# the page plays it from a public Cloudflare R2 bucket, narrative-thread-clip, and runs without it if that fails.
# Usage: scripts/publish-viewer.sh, after `pnpm run build` in film/
set -eu
clip=https://pub-6b2a0c9630024be180b715a39a3c118e.r2.dev/excerpt.mp4
root=$(cd "$(dirname "$0")/.." && pwd)
site=$(mktemp -d)
mkdir "$site/lib"
sed "s#assets/excerpt.mp4#$clip#" "$root/film/viewer.html" > "$site/index.html"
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
