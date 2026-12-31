#!/bin/sh
# Writes index.html for one test render from tests/thread.template.html.
# Usage: tests/make.sh <name> <duration s> <rate> <mode> <note>
# Rate 1 keeps the footage's sound; any other rate plays it muted at that speed.
set -e
cd "$(dirname "$0")/.."
if [ "$3" = "1" ]; then attrs='data-has-audio="true"'; else attrs="muted data-playback-rate=\"$3\""; fi
sed -e "s|__DURATION__|$2|g" -e "s|__RATE__|$3|g" -e "s|__MODE__|$4|g" -e "s|__NOTE__|$5|g" -e "s|__VIDEO_ATTRS__|$attrs|g" tests/thread.template.html > index.html
cp index.html "tests/$1.index.html"
