"""Muestra, por capítulo, lo necesario para reescribir las ideas sin historias.

Uso: python tools/story_review.py <slug> [chNN ...]
Marca con * las ideas cuyo texto parece depender de la historia del libro.
"""
import glob, io, json, os, re, sys

NARRATIVE = re.compile(r"\b(contó|cuenta|dijo|explicó|respondió|llegó|decidió|descubrió|empezó|"
                       r"él|ella|ellos|ellas|lo hizo|le dijo|su jefe|aquel|aquella|ese día|esa vez)\b", re.I)
PROPER = re.compile(r"(?<![.!?¿¡:«\"]\s)(?<!^)\b[A-ZÁÉÍÓÚÑ][a-záéíóúñ]{2,}")
COMMON = {"En", "Si", "La", "El", "Los", "Las", "Un", "Una", "No", "Por", "Para", "Con", "Cuando", "Así",
          "Es", "Lo", "Que", "Nash", "Bayes", "Cournot", "Bertrand", "Stackelberg", "Pareto", "Fermi"}


def flagged(text):
    if NARRATIVE.search(text):
        return True
    return any(m.group(0) not in COMMON for m in PROPER.finditer(text))


def show(path):
    ch = json.load(io.open(path, encoding="utf-8"))
    print(f"### {os.path.basename(path)} · {ch['title']}")
    print(f"LEDE{' *' if flagged(ch['lede']) else ''}: {ch['lede']}")
    for i, idea in enumerate(ch["ideas"]):
        print(f"[{i}] {idea['title']}")
        print(f"  H: {idea.get('story', '')[:220]}")
        print(f"  S: {idea['simple']}")
        print(f"  L: {idea['lesson']}")
        print(f"  V: {idea['life']}")
    print()


slug = sys.argv[1]
names = sys.argv[2:] or [os.path.basename(p)[:-5] for p in sorted(glob.glob(f"work/{slug}/ch[0-9][0-9].json"))]
for n in names:
    show(f"work/{slug}/{n}.json")
