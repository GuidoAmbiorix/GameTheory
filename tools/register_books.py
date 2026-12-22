"""Da de alta libros ya construidos: catálogo, nivel y especialización.
   python tools/register_books.py mando the-effective-executive turn-the-ship-around"""
import json, re, sys
LEVEL = {'influencia': 4, 'mando': 10, 'juicio': 8, 'palabra': 11, 'capital': 12, 'mente': 13, 'logica': 14, 'historia': 15}


def read(p): return open(p, encoding='utf-8', newline='').read()


def write(p, t, like): open(p, 'w', encoding='utf-8', newline='').write(t.replace('\r\n', '\n').replace('\n', '\r\n' if '\r\n' in like else '\n'))


area, slugs = sys.argv[1], sys.argv[2:]
for s in slugs:
    b = json.load(open(f'src/content/books/{s}.json', encoding='utf-8'))
    if b['level'] != LEVEL[area]: sys.exit(f"{s}: el nivel es {b['level']} y {area} va en el {LEVEL[area]}")
    p = 'src/content/catalog.ts'; t = read(p)
    if f'"{s}"' not in t:
        i = t.rindex('}')
        e = json.dumps({'title': b['title'], 'author': b['author']}, ensure_ascii=False)
        write(p, t[:i].rstrip().rstrip(',') + f',\n  "{s}": {e}\n' + t[i:], t)
    p = 'src/content/curriculum.json'; t = read(p); d = json.loads(t)
    lv = next(x for x in d['levels'] if x['level'] == LEVEL[area])
    if s not in lv['books']:
        lv['books'].append(s)
        write(p, json.dumps(d, ensure_ascii=False, indent=1 if re.match(r'\{\r?\n "', t) else 2) + '\n', t)
    p = 'src/modules/specialties/specialties.ts'; t = read(p)
    if f"'{s}'" not in t:
        n, k = re.subn(rf"(id: '{area}'.*?books: \[[^\]]*?)\s*,?\s*\]", rf"\1, '{s}']", t, count=1, flags=re.S)
        assert k, area
        write(p, n, t)
print('registrados:', area, *slugs)
