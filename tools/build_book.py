"""Arma src/content/books/<slug>.json a partir de work/<slug>/chNN.json y tools/books-meta.json,
y agrega al glosario (src/content/concepts.json) los conceptos nuevos de work/<slug>/chNN.concepts.json.
No reconstruye el glosario: solo agrega slugs que no existan (no borra nada).
Uso: python tools/build_book.py <slug>
"""
import json, re, sys
from pathlib import Path

slug = sys.argv[1]
root = Path(__file__).resolve().parent.parent
work = root / 'work' / slug
meta = json.loads((root / 'tools/books-meta.json').read_text(encoding='utf-8'))[slug]

files = sorted(p for p in work.glob('ch*.json') if re.fullmatch(r'ch\d+\.json', p.name))
chapters = sorted((json.loads(p.read_text(encoding='utf-8')) for p in files), key=lambda c: c['number'])

out = root / 'src/content/books' / f'{slug}.json'
prev = json.loads(out.read_text(encoding='utf-8')) if out.exists() else None
version = prev['version'] + (1 if prev['chapters'] != chapters else 0) if prev else 1
book = {**{k: v for k, v in meta.items() if k != 'version'}, 'slug': slug, 'version': version, 'chapters': chapters}
out.write_text(json.dumps(book, ensure_ascii=False, indent=1), encoding='utf-8', newline='')

gpath = root / 'src/content/concepts.json'
glossary = json.loads(gpath.read_text(encoding='utf-8'))
have = {c['slug'] for c in glossary}
added = []
import unicodedata
key = lambda c: ''.join(ch for ch in unicodedata.normalize('NFD', c['term'].lower()) if unicodedata.category(ch) != 'Mn')
for p in sorted(work.glob('ch*.concepts.json')):
    for c in json.loads(p.read_text(encoding='utf-8')):
        if c['slug'] not in have:
            # Inserta en orden alfabético sin reordenar lo que ya existe.
            i = next((i for i, g in enumerate(glossary) if key(g) > key(c)), len(glossary))
            glossary.insert(i, c)
            have.add(c['slug'])
            added.append(c['slug'])
if added:
    gpath.write_text(json.dumps(glossary, ensure_ascii=False, indent=1), encoding='utf-8', newline='')
print(f'{slug}: {len(chapters)} capítulos · versión {version} · {len(added)} conceptos nuevos')
