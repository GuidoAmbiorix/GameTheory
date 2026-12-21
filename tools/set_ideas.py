"""Corrige ideas puntuales de un libro sin subir otra vez la versión si ya se subió en esta tanda.

Uso: python tools/set_ideas.py <slug> <fixes.json> [--bump]
fixes.json: [{"ch": 3, "i": 0, "t": "...", "s": "...", "l": "...", "v": "..."}, ...] (t, s, l, v opcionales)
Edita src/content/books/<slug>.json (conserva saltos de línea) y work/<slug>/chNN.json si existe.
"""
import io, json, os, sys

NL = "\n"
CRLF = chr(13) + chr(10)
FIELDS = {"t": "title", "s": "simple", "l": "lesson", "v": "life"}
slug, fixes_path = sys.argv[1], sys.argv[2]
fixes = json.load(io.open(fixes_path, encoding="utf-8"))


def apply(ch, number):
    for f in fixes:
        if f["ch"] != number:
            continue
        idea = ch["ideas"][f["i"]]
        idea.pop("story", None)
        for k, field in FIELDS.items():
            if f.get(k):
                idea[field] = f[k]


path = f"src/content/books/{slug}.json"
raw = io.open(path, encoding="utf-8", newline="").read()
eol = CRLF if CRLF in raw else NL
book = json.loads(raw)
for ch in book["chapters"]:
    apply(ch, ch["number"])
    w = f"work/{slug}/ch{ch['number']:02d}.json"
    if os.path.exists(w):
        wch = json.load(io.open(w, encoding="utf-8"))
        apply(wch, ch["number"])
        io.open(w, "w", encoding="utf-8", newline="").write(json.dumps(wch, ensure_ascii=False, indent=1) + NL)
if "--bump" in sys.argv:
    book["version"] += 1
indent = 2 if raw.startswith("{" + eol + "  ") else 1
out = json.dumps(book, ensure_ascii=False, indent=indent) + NL
io.open(path, "w", encoding="utf-8", newline="").write(out.replace(NL, eol))
print(f"{slug}: {len(fixes)} ideas corregidas · versión {book['version']}")
