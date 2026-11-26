#!/usr/bin/env bash
# Baut die Startseite und packt eine ZIP für Cloudflare Pages („Direct Upload“).
# Enthält: neue Startseite (dist/) + bisherige Unterseiten Ablauf, Impressum, Datenschutz, 404.
set -euo pipefail
cd "$(dirname "$0")/.."
ROOT="$(cd .. && pwd)"
OUT="${1:-$PWD/cloudflare-upload.zip}"

npm run build
STAGE="$(mktemp -d)"
cp -r dist/. "$STAGE/"
for f in ablauf.html impressum.html datenschutz.html 404.html robots.txt sitemap.xml; do
  cp "$ROOT/$f" "$STAGE/"
done
mkdir -p "$STAGE/assets"
cp -r "$ROOT/assets/css" "$ROOT/assets/fonts" "$ROOT/assets/img" "$ROOT/assets/js" "$STAGE/assets/"

# Caching: gehashte Dateien und 3D-Assets lange zwischenspeichern
cat > "$STAGE/_headers" <<'H'
/_astro/*
  Cache-Control: public, max-age=31536000, immutable
/3d/*
  Cache-Control: public, max-age=2592000
/draco/*
  Cache-Control: public, max-age=2592000
/fonts/*
  Cache-Control: public, max-age=31536000, immutable
H

rm -f "$OUT"
(cd "$STAGE" && zip -qr -9 "$OUT" .)
rm -rf "$STAGE"
echo "Fertig: $OUT ($(du -h "$OUT" | cut -f1))"
