#!/usr/bin/env bash
# Arma la carpeta que se publica en GitHub Pages:
#   - la raíz es EXACTAMENTE la app real (rama main), tal como se publicaba antes
#   - /preview/<rama>/ es una copia de cada otra rama, para probarla antes de publicarla
# Uso: bash .github/scripts/build-pages.sh <carpeta_de_salida>
set -euo pipefail
OUT="${1:-_site}"
MAX_PREVIEWS="${MAX_PREVIEWS:-10}"

git show-ref --verify --quiet refs/remotes/origin/main || { echo "ERROR: no existe origin/main"; exit 1; }
rm -rf "$OUT"; mkdir -p "$OUT"

# 1) La app real: main, sin tocar nada
git archive origin/main | tar -x -C "$OUT"
rm -rf "$OUT/.github"
touch "$OUT/.nojekyll"
[ -f "$OUT/index.html" ] && [ -f "$OUT/sw.js" ] || { echo "ERROR: main no trae index.html/sw.js; no se publica nada"; exit 1; }

# 2) Una copia por cada otra rama (las más recientes primero)
BRANCHES=$(git for-each-ref --sort=-committerdate --format='%(refname:strip=3)' refs/remotes/origin \
  | grep -v -e '^HEAD$' -e '^main$' -e '^gh-pages$' | head -n "$MAX_PREVIEWS" || true)

for b in $BRANCHES; do
  slug=$(printf '%s' "$b" | tr 'A-Z' 'a-z' | sed 's/[^a-z0-9._-]/-/g')
  dest="$OUT/preview/$slug"
  mkdir -p "$dest"
  git archive "origin/$b" | tar -x -C "$dest"
  rm -rf "$dest/.github"
  [ -f "$dest/index.html" ] || { echo "(se omite $b: no trae index.html)"; rm -rf "$dest"; continue; }

  # Ajustes solo para la copia de prueba, para que NO se mezcle con la app real:
  #  - su propio caché del service worker (no pisa el de la app real)
  #  - su propia copia local de datos (cb_cache_*)
  #  - no indexable por Google
  #  - una etiqueta naranja arriba a la izquierda para no confundirla con la real
  [ -f "$dest/sw.js" ] && sed -i -E "s/corbella-balance-v[0-9]+/corbella-balance-pv-$slug/g" "$dest/sw.js"
  sed -i 's/cb_cache_v1_/cb_cache_pv_/g' "$dest/index.html"
  python3 - "$dest/index.html" "$b" <<'PY'
import sys, html
p, b = sys.argv[1], sys.argv[2]
s = open(p, encoding='utf-8').read()
s = s.replace('<head>', '<head><meta name="robots" content="noindex,nofollow">', 1)
band = ('<div style="position:fixed;top:0;left:0;z-index:2147483647;background:#f59e0b;color:#111;'
        'font:700 10px/1.4 sans-serif;padding:1px 8px;border-radius:0 0 8px 0;pointer-events:none">'
        'PRUEBA · ' + html.escape(b) + '</div>')
i = s.find('<body>')
if i >= 0:
    s = s[:i+6] + band + s[i+6:]
open(p, 'w', encoding='utf-8').write(s)
PY
  echo "preview/$slug  <-  $b"
done
echo "Listo: $OUT"
