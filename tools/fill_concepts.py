# Completa work/<slug>/chNN.concepts.json con los conceptos de keyTerms que ya existen en otro lado.
import json, io, glob, sys
ch = sys.argv[1]
cp = ch.replace('.json', '.concepts.json')
known = {}
for f in ['src/content/concepts.json', 'tools/concepts-base.json'] + glob.glob('work/*/ch*.concepts.json'):
    for c in json.load(io.open(f, encoding='utf-8')):
        known.setdefault(c['slug'], c)
own = json.load(io.open(cp, encoding='utf-8')) if glob.glob(cp) else []
have = {c['slug'] for c in own}
for t in json.load(io.open(ch, encoding='utf-8'))['keyTerms']:
    if t not in have and t in known:
        own.append(known[t]); have.add(t)
io.open(cp, 'w', encoding='utf-8').write(json.dumps(own, ensure_ascii=False, indent=1))
