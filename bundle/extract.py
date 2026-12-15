#!/usr/bin/env python3
"""
Vuelca cada chunk editable del __bundler/manifest de index.html a un .js
plano en bundle/chunks/, según bundle/chunk_manifest.json. Uso normal: UNA
sola vez para empezar a usar este flujo, o para volver a sincronizar
bundle/chunks/ si index.html se editó directamente sin pasar por build.py
(por ejemplo, un cambio hecho por otra sesión/persona).

Los chunks NO listados en chunk_manifest.json (React/ReactDOM vendor, las
2 fuentes woff2) nunca se tocan -- se quedan tal cual dentro de index.html.

Uso: python3 bundle/extract.py
"""
import re
import json
import base64
import gzip
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
INDEX_HTML = ROOT / "index.html"
CHUNKS_DIR = Path(__file__).resolve().parent / "chunks"
CHUNK_MANIFEST = Path(__file__).resolve().parent / "chunk_manifest.json"


def main():
    chunk_map = json.loads(CHUNK_MANIFEST.read_text(encoding="utf-8"))
    html = INDEX_HTML.read_text(encoding="utf-8")
    m = re.search(r'<script type="__bundler/manifest">(.*?)</script>', html, re.S)
    if not m:
        sys.exit("No se encontró <script type=\"__bundler/manifest\"> en index.html")
    manifest = json.loads(m.group(1))

    CHUNKS_DIR.mkdir(exist_ok=True)
    for uuid, filename in chunk_map.items():
        if uuid not in manifest:
            print(f"AVISO: uuid {uuid} ({filename}) ya no existe en el manifest -- se omite")
            continue
        entry = manifest[uuid]
        raw = gzip.decompress(base64.b64decode(entry["data"])).decode("utf-8")
        out_path = CHUNKS_DIR / filename
        out_path.write_text(raw, encoding="utf-8")
        print(f"{filename}: {len(raw)} chars  <-  {uuid}")

    print(f"\nListo. {len(chunk_map)} chunks escritos en {CHUNKS_DIR}")


if __name__ == "__main__":
    main()
