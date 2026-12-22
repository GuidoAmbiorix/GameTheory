"""Convierte work/nuevos/<slug>.txt en src/content/books/<slug>.json y añade sus conceptos nuevos al glosario.

Uso: python tools/build_text_book.py <slug> [...]
Líneas: `clave: valor` (ficha), `+ slug | término | inglés | definición` (concepto nuevo),
`@@ número | título` (capítulo) y, dentro, C central, N nota, L entradilla, S párrafo simple,
R regla | texto | nota, I título | explicación | lección | en tu vida | conexión, H como líder, M en una frase, K conceptos.
"""
import json, os, re, sys

BOOKS = 'src/content/books'
CONCEPTS = 'src/content/concepts.json'


def parts(v, lo, hi, where):
    p = [x.strip() for x in v.split(' | ')]
    if not lo <= len(p) <= hi or not all(p):
        sys.exit(f'{where}: esperaba {lo}-{hi} partes y hay {len(p)}: {v[:80]}')
    return p


def build(slug, concepts):
    meta, chapters, ch = {'slug': slug}, [], None
    known = {c['slug'] for c in concepts}
    for n, raw in enumerate(open(f'work/nuevos/{slug}.txt', encoding='utf-8'), 1):
        line, where = raw.strip(), f'{slug}.txt:{n}'
        if not line:
            continue
        if line.startswith('+ '):
            s, term, en, d = parts(line[2:], 4, 4, where)
            if s not in known:
                known.add(s)
                concepts.append({'slug': s, 'term': term, **({} if en == '-' else {'english': en}), 'definition': d})
        elif line.startswith('@@ '):
            num, title = parts(line[3:], 2, 2, where)
            ch = {'number': int(num), 'title': title, 'lede': '', 'centralIdea': '', 'simple': [], 'rules': [], 'ideas': [], 'leaderChecks': [], 'morals': [], 'keyTerms': [], 'exercises': []}
            chapters.append(ch)
        elif ch is None:
            k, v = line.split(': ', 1)
            meta[k] = int(v) if k in ('year', 'level', 'order', 'version') else v
        else:
            m = re.match(r'([CNLSRIHMK]): (.+)', line)
            if not m:
                sys.exit(f'{where}: línea desconocida: {line[:80]}')
            k, v = m.groups()
            if k in 'CNL':
                ch[{'C': 'centralIdea', 'N': 'centralNote', 'L': 'lede'}[k]] = v
            elif k == 'S':
                ch['simple'].append(v)
            elif k == 'R':
                ch['rules'].append(dict(zip(('label', 'text', 'note'), parts(v, 2, 3, where))))
            elif k == 'I':
                ch['ideas'].append(dict(zip(('title', 'simple', 'lesson', 'life', 'crossRef'), parts(v, 4, 5, where))))
            elif k in 'HM':
                ch['leaderChecks' if k == 'H' else 'morals'].append(dict(zip(('title', 'text'), parts(v, 2, 2, where))))
            else:
                ch['keyTerms'] += v.split()
                bad = [t for t in v.split() if t not in known]
                if bad:
                    sys.exit(f'{where}: conceptos desconocidos: {bad}')
    meta.setdefault('version', 1)
    meta['chapters'] = chapters
    out = json.dumps(meta, ensure_ascii=False, indent=1) + '\n'
    open(f'{BOOKS}/{slug}.json', 'w', encoding='utf-8', newline='\n').write(out)
    words = len(re.findall(r'\w+', ' '.join(re.findall(r': "([^"]*)"', out))))
    print(f"{slug}: {len(chapters)} capítulos, {sum(len(c['ideas']) for c in chapters)} ideas, {words} palabras")


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    concepts = json.load(open(CONCEPTS, encoding='utf-8'))
    before = len(concepts)
    for s in sys.argv[1:]:
        build(s, concepts)
    if len(concepts) != before:
        open(CONCEPTS, 'w', encoding='utf-8', newline='\n').write(json.dumps(concepts, ensure_ascii=False, indent=1) + '\n')
    print(f'{len(concepts) - before} conceptos nuevos')
