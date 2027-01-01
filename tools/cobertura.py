"""Qué parte de un nivel JLPT sale ya en la novela.
python tools/cobertura.py 5 [--hasta 30] [--faltan] [--flojas]
"""
import glob, os, re, sys, collections
from sudachipy import dictionary, tokenizer
sys.stdout.reconfigure(encoding='utf-8')
BASE = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'docs/novela/japones/')
arg = lambda k, d: sys.argv[sys.argv.index(k) + 1] if k in sys.argv else d
level, top, only = int(sys.argv[1]), int(arg('--hasta', 999)), int(arg('--novela', 0))
hira = lambda s: ''.join(chr(ord(c) - 0x60) if 'ァ' <= c <= 'ヶ' else c for c in s)
tk = dictionary.Dictionary().tokenizer(); A, C = tokenizer.Tokenizer.SplitMode.A, tokenizer.Tokenizer.SplitMode.C
count, chaps, text, kana, kcount, kchaps = collections.Counter(), collections.defaultdict(set), [], [], collections.Counter(), collections.defaultdict(set)
read, lemmas, pairs, pchaps = {}, [], collections.Counter(), collections.defaultdict(set)
HAN = re.compile(r'[一-鿿]')
sound = {}
def spoken(w):
    if w not in sound: sound[w] = hira(''.join(m.reading_form() for m in tk.tokenize(w, C)))
    return sound[w]
chain = lambda x: [m.normalized_form() for m in tk.tokenize(x, A) if m.part_of_speech()[0] not in ('補助記号', '空白')]
for f in sorted(glob.glob(BASE + 'palabras-*.txt'), key=lambda f: int(re.search(r'(\d+)\.txt$', f)[1])):
    for l in open(f, encoding='utf8'):
        c = [x.strip() for x in l.split('|')]
        if len(c) > 2: read.setdefault(c[0], c[1] or c[0])
for f in sorted(glob.glob(BASE + '[0-9]*.txt')):
    n = int(os.path.basename(f)[:-4]); ch = 0
    if n > top or (only and n != only): continue
    for l in open(f, encoding='utf8'):
        if l.startswith('##'): ch += 1
        if l[:1] not in '>=+!&?': continue
        p = [x.strip() for x in l[1:].split('|')]; jp = p[1] if l[0] in '>&' and len(p) > 1 else p[0]
        if not re.search(r'[぀-ヿ一-鿿]', jp): continue
        text.append((jp.replace(' ', ''), (n, ch)))
        kana.append((hira(''.join(read.get(re.sub(r'\W', '', w), w) for w in jp.split())), (n, ch)))
        seen = set()
        lemmas.append((chain(jp.replace(' ', '')), (n, ch), jp.replace(' ', '')))
        for m in tk.tokenize(jp.replace(' ', ''), C):
            for k in set(HAN.findall(m.dictionary_form())): pairs[k, spoken(m.dictionary_form())] += 1; pchaps[k, spoken(m.dictionary_form())].add((n, ch))
        for mode in (A, C):
            for m in tk.tokenize(jp.replace(' ', ''), mode):
                for form in {m.dictionary_form(), m.normalized_form(), m.surface()}: seen.add((form, m.begin()))
        # Cada palabra del texto también cuenta tal cual y por su lectura.
        for i, w in enumerate(re.sub(r'[^\w\s]', ' ', jp).split()):
            for form in {w, hira(read.get(w, w))}: seen.add((form, -1 - i))
        for form in {x for x, _ in seen}:
            count[form] += len({b for x, b in seen if x == form and b >= 0}) or 1; chaps[form].add((n, ch))
        for c in re.findall(r'[一-鿿]', jp): kcount[c] += 1; kchaps[c].add((n, ch))
def hits(e, r):
    best = (0, 0)
    found = lambda T: (len(T), len(set(T)))
    # Grafías antiguas (落る): mismo sonido y algún kanji en común.
    for k in set(HAN.findall(e)): best = max(best, (pairs[k, hira(r)], len(pchaps[k, hira(r)])))
    if re.search('.[~～〜].', e):
        bits = [b for b in re.split('[~～〜]', e) if b]; best = max(best, found([c for _, c, t in lemmas if all(b in t or b.replace('ても', 'でも') in t for b in bits)]))
    for x in re.split(r'[;；、/]', e + ';' + r):
        want = chain(x.strip(' ~～〜'))
        if len(want) > 1: best = max(best, found([c for L, c, _ in lemmas for i in range(len(L) - len(want) + 1) if L[i:i + len(want)] == want]))
    for x in {v.strip(' ~～〜') for v in re.split(r'[;；,、/／・()（）]', e + ';' + r)}:
        x = re.sub(r'する$', '', x) if len(x) > 3 else x
        if not x: continue
        best = max(best, (count[x], len(chaps[x])), (count[hira(x)], len(chaps[hira(x)])))
        if len(x) > 2 or re.match('[~～〜]', e) and HAN.search(x):
            for T, y in ((text, x), (kana, hira(x))):
                h = [c for t, c in T if y in t]; best = max(best, (len(h), len(set(h))))
    return best
if only:
    # encargos/NN.txt: PALABRAS: expresión(lectura); … / REPASO: … / KANJI: … / GRAMÁTICA: … (esta se revisa leyendo)
    part = dict(re.findall(r'(?ms)^(PALABRAS|REPASO|KANJI):\s*(.*?)(?=^[A-ZÁÉÍÓÚ]{5,}:|\Z)', open(f'{BASE}encargos/{only:02d}.txt', encoding='utf8').read()))
    bad = 0
    for name, least in (('PALABRAS', 3), ('REPASO', 2)):
        for w in filter(None, (x.strip() for x in part.get(name, '').split(';'))):
            e, _, r = w.partition('('); h = hits(e, r.split(')')[0])
            if h[0] < least: bad += 1; print(f'{name}: {w} sale {h[0]} de {least}')
    for k in re.findall(r'[一-鿿]', part.get('KANJI', '')):
        if kcount[k] < 3: bad += 1; print(f'KANJI: {k} sale {kcount[k]} de 3')
    print('Encargo cumplido' if not bad else f'{bad} por cumplir'); sys.exit()
rows = [[x.strip() for x in l.split('|')] for l in open(f'{BASE}listas/palabras-n{level}.txt', encoding='utf8') if l.strip()]
res = [(r, hits(r[0], r[1])) for r in rows]
miss = [r for r, h in res if not h[0]]; weak = [(r, h) for r, h in res if h[0] and (h[0] < 5 or h[1] < 2)]
ks = [l.split(' | ')[0] for l in open(f'{BASE}listas/kanji-n{level}.txt', encoding='utf8') if l.strip()]
print(f'N{level}: palabras {len(rows) - len(miss)} de {len(rows)} ({len(rows) - len(miss) - len(weak)} con 5 apariciones o más); kanji {sum(1 for k in ks if kcount[k])} de {len(ks)}')
if '--faltan' in sys.argv:
    print('FALTAN', '; '.join(f'{r[0]}({r[1]}) {r[2][:28]}' for r in miss)); print('KANJI', ''.join(k for k in ks if not kcount[k]))
if '--flojas' in sys.argv: print('FLOJAS', '; '.join(f'{r[0]} {h[0]}' for r, h in weak))
