#!/bin/bash
# Genera bundle/dist/*.js (minificado) a partir de bundle/chunks/*.js (fuente legible).
# Correr esto después de editar cualquier archivo en bundle/chunks/ y antes de hacer commit.
# bundle/chunks/*.js sigue siendo lo único que se edita a mano; bundle/dist/ es generado,
# no se edita directamente.
set -euo pipefail
cd "$(dirname "$0")/.."

CHUNKS=(store_legacy ui_compartida app_cliente panel_admin_shell panel_admin_expediente menus_mexicanos login_enrutamiento)

mkdir -p bundle/dist
for name in "${CHUNKS[@]}"; do
  src="bundle/chunks/${name}.js"
  out="bundle/dist/${name}.js"
  node --check "$src"
  npx --yes terser "$src" --compress --mangle -o "$out"
  node --check "$out"
  echo "$name: $(wc -c < "$src") -> $(wc -c < "$out") bytes"
done
