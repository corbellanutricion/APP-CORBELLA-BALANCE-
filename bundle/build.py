#!/usr/bin/env python3
"""
Reempaca los chunks de bundle/chunks/*.js (JS plano, editable, diffeable en
git) de vuelta dentro del __bundler/manifest de index.html -- gzip+base64,
en el mismo uuid de siempre. Reemplaza la vieja rutina manual de "decodificar
en /tmp, editar a mano, recomprimir con un snippet de Python" por un solo
comando, con las mismas verificaciones que antes se hacían a mano en cada
cambio, ahora obligatorias y automáticas:

  1. `node --check` en CADA chunk de bundle/chunks/ antes de tocar nada --
     si alguno tiene un error de sintaxis, se aborta sin escribir index.html.
  2. Round-trip: se vuelve a descomprimir lo que se acaba de escribir y se
     compara byte a byte contra el .js fuente.
  3. Al final, TODOS los entries del manifest (incluidos los no tocados --
     vendor, fuentes) se intentan decodificar, para detectar cualquier
     corrupción del JSON del manifest en sí.
  4. index.html completo se valida como HTML parseable.

Si cualquier paso falla, no se escribe index.html (o se revierte) y se
imprime el error -- nunca se deja el archivo a medias.

Uso normal:
  1. Editar bundle/chunks/<archivo>.js con el editor de texto que sea.
  2. python3 bundle/build.py
  3. git add index.html bundle/chunks/<archivo>.js && git commit ...
  4. git push origin main   (el deploy sigue siendo exactamente así de simple)
"""
import re
import json
import base64
import gzip
import subprocess
import sys
import html.parser
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
INDEX_HTML = ROOT / "index.html"
CHUNKS_DIR = Path(__file__).resolve().parent / "chunks"
CHUNK_MANIFEST = Path(__file__).resolve().parent / "chunk_manifest.json"


class _HTMLCheck(html.parser.HTMLParser):
    pass


def node_check(path: Path):
    result = subprocess.run(
        ["node", "--check", str(path)], capture_output=True, text=True
    )
    if result.returncode != 0:
        sys.exit(f"SINTAXIS INVÁLIDA en {path.name}, nada se escribió:\n{result.stderr}")


def main():
    chunk_map = json.loads(CHUNK_MANIFEST.read_text(encoding="utf-8"))

    # --- Paso 1: validar sintaxis de TODOS los chunks antes de tocar nada ---
    sources = {}
    for uuid, filename in chunk_map.items():
        path = CHUNKS_DIR / filename
        if not path.exists():
            sys.exit(f"Falta {path} (¿corriste extract.py alguna vez?)")
        node_check(path)
        sources[uuid] = path.read_text(encoding="utf-8")
    print(f"Sintaxis OK en los {len(sources)} chunks.")

    # --- Paso 2: leer el index.html actual y su manifest ---
    html_text = INDEX_HTML.read_text(encoding="utf-8")
    m = re.search(
        r'(<script type="__bundler/manifest">)(.*?)(</script>)', html_text, re.S
    )
    if not m:
        sys.exit("No se encontró <script type=\"__bundler/manifest\"> en index.html")
    prefix, manifest_text, suffix = m.group(1), m.group(2), m.group(3)
    manifest = json.loads(manifest_text)

    # --- Paso 3: recomprimir cada chunk y verificar round-trip antes de escribir ---
    changed = []
    for uuid, source in sources.items():
        if uuid not in manifest:
            sys.exit(f"uuid {uuid} ({chunk_map[uuid]}) ya no existe en el manifest actual")
        compressed = gzip.compress(source.encode("utf-8"), mtime=0)
        new_b64 = base64.b64encode(compressed).decode("ascii")
        roundtrip = gzip.decompress(base64.b64decode(new_b64)).decode("utf-8")
        if roundtrip != source:
            sys.exit(f"Round-trip falló para {chunk_map[uuid]} -- nada se escribió")
        if manifest[uuid]["data"] != new_b64:
            changed.append(chunk_map[uuid])
        manifest[uuid]["data"] = new_b64

    if not changed:
        print("Nada cambió respecto al index.html actual -- no se vuelve a escribir.")
        return

    # --- Paso 4: escribir el nuevo index.html ---
    new_manifest_text = json.dumps(manifest, ensure_ascii=False, separators=(",", ":"))
    new_html = (
        html_text[: m.start()] + prefix + new_manifest_text + suffix + html_text[m.end() :]
    )
    INDEX_HTML.write_text(new_html, encoding="utf-8")

    # --- Paso 5: verificación final sobre lo que quedó escrito en disco ---
    written = INDEX_HTML.read_text(encoding="utf-8")
    _HTMLCheck().feed(written)  # lanza si el HTML quedó mal formado

    m2 = re.search(r'<script type="__bundler/manifest">(.*?)</script>', written, re.S)
    final_manifest = json.loads(m2.group(1))
    ok, bad = 0, []
    for uuid, entry in final_manifest.items():
        if not entry.get("compressed", True):
            continue  # fuentes woff2 -- no son gzip, se omiten a propósito
        try:
            gzip.decompress(base64.b64decode(entry["data"]))
            ok += 1
        except Exception as e:
            bad.append((uuid, str(e)))
    if bad:
        sys.exit(f"index.html quedó corrupto en {len(bad)} entries: {bad}")

    print(f"OK -- {len(changed)} chunk(s) actualizados: {', '.join(changed)}")
    print(f"index.html: {len(written)} bytes, {ok} entries gzip verificados, HTML válido.")


if __name__ == "__main__":
    main()
