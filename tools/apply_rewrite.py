"""Aplica una reescritura sin historias a un libro.

Uso: python tools/apply_rewrite.py <slug> <patch.json | carpeta con chNN.json>

El parche tiene la forma:
  {"ch01": {"lede": "...", "ideas": [{"t": "título nuevo", "s": "explicación", "v": "en tu vida"}, ...]}}
- La clave chNN es el número del capítulo.
- "lede" y todos los campos de cada idea ("t", "s", "l", "v") son opcionales; {} conserva la idea y solo le quita la historia.
- La lista de ideas debe tener el mismo largo y orden que las del capítulo.
Edita src/content/books/<slug>.json (sube la versión) y, si existen, los work/<slug>/chNN.json.
Todas las ideas del libro pierden el campo "story".
"""
import io, json, os, sys

NL = "\n"
slug, patch_path = sys.argv[1], sys.argv[2]
if os.path.isdir(patch_path):
    patch = {os.path.basename(f)[:-5]: json.load(io.open(os.path.join(patch_path, f), encoding="utf-8"))
             for f in os.listdir(patch_path) if f.endswith(".json")}
else:
    patch = json.load(io.open(patch_path, encoding="utf-8"))


def rewrite(ch, key):
    p = patch[key]
    if len(p["ideas"]) != len(ch["ideas"]):
        sys.exit(f"{key}: el parche tiene {len(p['ideas'])} ideas y el capítulo {len(ch['ideas'])}")
    if p.get("lede"):
        ch["lede"] = p["lede"]
    for idea, new in zip(ch["ideas"], p["ideas"]):
        idea.pop("story", None)
        if new.get("s"):
            idea["simple"] = new["s"]
        if new.get("t"):
            idea["title"] = new["t"]
        if new.get("l"):
            idea["lesson"] = new["l"]
        if new.get("v"):
            idea["life"] = new["v"]


book_path = f"src/content/books/{slug}.json"
raw = io.open(book_path, encoding="utf-8", newline="").read()
CRLF = chr(13) + chr(10)
EOL = CRLF if CRLF in raw else NL
book = json.loads(raw)
keys = [f"ch{c['number']:02d}" for c in book["chapters"]]
missing = [k for k in keys if k not in patch]
if missing:
    sys.exit(f"faltan capítulos en el parche: {', '.join(missing)}")
for ch, key in zip(book["chapters"], keys):
    rewrite(ch, key)
    w = f"work/{slug}/{key}.json"
    if os.path.exists(w):
        wch = json.load(io.open(w, encoding="utf-8"))
        rewrite(wch, key)
        io.open(w, "w", encoding="utf-8", newline="").write(json.dumps(wch, ensure_ascii=False, indent=1) + NL)
book["version"] += 1
indent = 2 if raw.startswith("{" + EOL + "  ") else 1
out = json.dumps(book, ensure_ascii=False, indent=indent) + NL
io.open(book_path, "w", encoding="utf-8", newline="").write(out.replace(NL, EOL))
print(f"{slug}: {len(keys)} capítulos reescritos · versión {book['version']}")
