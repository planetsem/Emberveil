#!/usr/bin/env bash
# Builds the desktop version: dist/Emberveil-win64.zip (unzip, run Emberveil.exe).
# The browser game in an Electron window, fully offline: three.js and the fonts are bundled
# instead of loaded from CDNs. Usage: bash tools/desktop.sh [win32|linux]   (default win32)
set -euo pipefail
cd "$(dirname "$0")/.."
PLAT="${1:-win32}"
ELECTRON=33.2.1
ROOT="$PWD"; OUT="$ROOT/desktop/dist"; GAME="$ROOT/desktop/game"; CACHE="$ROOT/.cache"

bash tools/build.sh >/dev/null
bash tools/setup.sh >/dev/null

# fonts (Alegreya SC + Alegreya Sans, OFL) from npm
mkdir -p "$CACHE/fonts" && cd "$CACHE/fonts"
for f in alegreya-sc alegreya-sans; do
  [ -d "$f" ] || { npm pack "@fontsource/$f" --silent >/dev/null; mkdir -p "$f"; tar xzf fontsource-$f-*.tgz -C "$f" --strip-components=1; }
done
cd "$ROOT"

# game files
rm -rf "$GAME"; mkdir -p "$GAME/vendor/three" "$GAME/vendor/fonts"
cp -r models music "$GAME/"
cp "$CACHE/three/package/build/three.min.js" "$GAME/vendor/three/"
cp -r "$CACHE/three/package/examples/js" "$GAME/vendor/three/js"
css="$GAME/vendor/fonts/fonts.css"; : > "$css"
for spec in "alegreya-sc:Alegreya SC:500 700 800" "alegreya-sans:Alegreya Sans:400 500 700 800"; do
  IFS=: read -r dir fam weights <<<"$spec"
  for w in $weights; do
    src="$CACHE/fonts/$dir/files/$dir-latin-$w-normal.woff2"
    cp "$src" "$GAME/vendor/fonts/"
    printf "@font-face{font-family:'%s';font-style:normal;font-weight:%s;font-display:swap;src:url(%s-latin-%s-normal.woff2) format('woff2')}\n" "$fam" "$w" "$dir" "$w" >> "$css"
  done
done
sed -e 's#https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js#vendor/three/three.min.js#' \
    -e 's#https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/#vendor/three/js/#g' \
    -e '/fonts.googleapis.com" *>/d' -e '/fonts.gstatic.com" crossorigin>/d' \
    -e 's#https://fonts.googleapis.com/css2?[^"]*#vendor/fonts/fonts.css#' \
    index.html > "$GAME/index.html"
if grep -q 'https://' "$GAME/index.html"; then echo "warning: remote URLs left in index.html:"; grep -o 'https://[^"]*' "$GAME/index.html" | sort -u; fi

# Electron runtime
zip="$CACHE/electron-v$ELECTRON-$PLAT-x64.zip"
[ -f "$zip" ] || curl -fsSL -o "$zip" "https://github.com/electron/electron/releases/download/v$ELECTRON/electron-v$ELECTRON-$PLAT-x64.zip"
name="Emberveil-$([ "$PLAT" = win32 ] && echo win64 || echo linux64)"
rm -rf "$OUT/$name" "$OUT/$name.zip"; mkdir -p "$OUT/$name"
unzip -q "$zip" -d "$OUT/$name"
rm -f "$OUT/$name/resources/default_app.asar"
if [ "$PLAT" = win32 ]; then mv "$OUT/$name/electron.exe" "$OUT/$name/Emberveil.exe"; else mv "$OUT/$name/electron" "$OUT/$name/emberveil"; fi
app="$OUT/$name/resources/app"; mkdir -p "$app"
cp desktop/main.js desktop/package.json "$app/"
cp -r "$GAME" "$app/game"
cat > "$OUT/$name/LEES MIJ.txt" <<'TXT'
Emberveil
=========
Start het spel met Emberveil.exe (Windows) of ./emberveil (Linux).
F11 = volledig scherm, F12 = ontwikkelaarstools (voor foutmeldingen).
Windows kan de eerste keer waarschuwen ("Windows heeft uw pc beschermd"):
klik op "Meer informatie" en dan "Toch uitvoeren". De app is niet ondertekend.
Je opslag blijft bewaard tussen sessies.
TXT
(cd "$OUT" && zip -qr "$name.zip" "$name")
ls -la "$OUT/$name.zip"
