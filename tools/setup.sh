#!/usr/bin/env bash
# Downloads the exact three.js version the game loads from the CDN, so the
# headless tests can serve it locally (the test sandbox usually blocks CDNs).
set -e
mkdir -p .cache/three && cd .cache/three
if [ ! -f package/build/three.min.js ]; then
  npm pack three@0.128.0 --silent >/dev/null
  tar xzf three-0.128.0.tgz package/build/three.min.js package/examples/js
fi
echo "three.js r128 ready in .cache/three/package"
