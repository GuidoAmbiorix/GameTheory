"""Para libros de texto: convierte la «historia» (que es la explicación técnica) en la explicación.

Uso: python tools/merge_story_into_simple.py <slug> [<slug> ...]
Cada idea queda con simple = historia + " En resumen: " + simple, y sin el campo "story".
Edita src/content/books/<slug>.json (sube la versión, conserva los saltos de línea) y los work/<slug>/chNN.json si existen.
"""
import io, json, os, sys

NL = "\n"
CRLF = chr(13) + chr(10)


def merge(ch):
    n = 0
    for idea in ch["ideas"]:
        story = idea.pop("story", "").strip()
        if story:
            idea["simple"] = f"{story} En resumen: {idea['simple'].strip()}"
            n += 1
    return n


for slug in sys.argv[1:]:
    path = f"src/content/books/{slug}.json"
    raw = io.open(path, encoding="utf-8", newline="").read()
    eol = CRLF if CRLF in raw else NL
    book = json.loads(raw)
    total = 0
    for ch in book["chapters"]:
        total += merge(ch)
        w = f"work/{slug}/ch{ch['number']:02d}.json"
        if os.path.exists(w):
            wch = json.load(io.open(w, encoding="utf-8"))
            merge(wch)
            io.open(w, "w", encoding="utf-8", newline="").write(json.dumps(wch, ensure_ascii=False, indent=1) + NL)
    book["version"] += 1
    indent = 2 if raw.startswith("{" + eol + "  ") else 1
    out = json.dumps(book, ensure_ascii=False, indent=indent) + NL
    io.open(path, "w", encoding="utf-8", newline="").write(out.replace(NL, eol))
    print(f"{slug}: {total} ideas fusionadas · versión {book['version']}")
