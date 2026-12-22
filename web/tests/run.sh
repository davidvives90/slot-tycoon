#!/bin/bash
# Construye el motor, le añade las pruebas y las ejecuta en Chrome sin ventana.
set -e
cd "$(dirname "$0")/../.."
T=$(mktemp -d); python3 web/build.py "$T/index.html" > /dev/null
echo "<script>" >> "$T/index.html"; cat web/tests/check.js >> "$T/index.html"; echo "</script>" >> "$T/index.html"
CH=$(command -v google-chrome || command -v chromium || command -v chromium-browser)
timeout 420 "$CH" --headless --no-sandbox --disable-gpu --user-data-dir="$T/p" --virtual-time-budget=20000 --dump-dom "file://$T/index.html" 2>/dev/null > "$T/out.html"
sed -n '/<pre id="res">/,/<\/pre>/p' "$T/out.html" | sed 's/<[^>]*>//g'
grep -q 'RESULTADO: TODO BIEN' "$T/out.html"
