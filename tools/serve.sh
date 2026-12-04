#!/usr/bin/env bash
# Play locally: models are fetched over http, so opening index.html as a file will not work.
cd "$(dirname "$0")/.." && bash tools/build.sh && echo "Open http://localhost:${1:-8000}" && python3 -m http.server "${1:-8000}"
