"""Muestra, por capítulo, lo necesario para reescribir las ideas sin historias.

Uso: python tools/story_review.py <slug> [número de capítulo ...] [--story N]
Lee src/content/books/<slug>.json. --story recorta la historia a N caracteres (220 por defecto).
"""
import io, json, sys

args = sys.argv[1:]
cut = 220
if "--story" in args:
    i = args.index("--story")
    cut = int(args[i + 1])
    del args[i:i + 2]
slug, wanted = args[0], {int(n) for n in args[1:]}
book = json.load(io.open(f"src/content/books/{slug}.json", encoding="utf-8"))
for ch in book["chapters"]:
    if wanted and ch["number"] not in wanted:
        continue
    print(f"### ch{ch['number']:02d} · {ch['title']}")
    print(f"LEDE: {ch['lede']}")
    for i, idea in enumerate(ch["ideas"]):
        print(f"[{i}] {idea['title']}")
        if idea.get("story"):
            print(f"  H: {idea['story'][:cut]}")
        print(f"  S: {idea['simple']}")
        print(f"  L: {idea['lesson']}")
        print(f"  V: {idea['life']}")
    print()
