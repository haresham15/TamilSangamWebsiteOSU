#!/bin/sh
# Rebuild hero assets, several at once.   sh scripts/hero-qa/bake.sh events_coin events_crowd
B="${BLENDER:-/c/Program Files/Blender Foundation/Blender 5.3/blender.exe}"
P="$(pwd -W 2>/dev/null || pwd)/tests/artifacts/qa/hero-upgrade/blender"
mkdir -p "$P"
for a in "$@"; do
  (timeout 300 "$B" -b --factory-startup --python-exit-code 1 --python "scripts/blender/$a.py" -- --preview "$P/$a.jpg" 2>&1 | grep -E "^\[hero.*(tris|wrote)|Error|assert|line [0-9]+" | sed "s/^/$a: /") &
done
wait
