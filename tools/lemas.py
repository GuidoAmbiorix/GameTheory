"""Junta las formas de un mismo verbo o adjetivo (食べます, 食べました, 食べて → 食べる) para que la novela las cuente como una palabra.
python tools/lemas.py japones   # después de tocar palabras-NN.txt; escribe src/content/novela/<idioma>/lemas.json"""
import collections, glob, json, os, re, sys
from sudachipy import dictionary, tokenizer
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); course = sys.argv[1]
tk = dictionary.Dictionary().tokenizer(); C = tokenizer.Tokenizer.SplitMode.C; out = {}
for f in glob.glob(f'{ROOT}/docs/novela/{course}/palabras-*.txt'):
    for l in open(f, encoding='utf8'):
        w = l.split('|')[0].strip()
        if not w or '(nombre' in l: continue
        m = tk.tokenize(w, C)
        # Solo una raíz con sus terminaciones: 食べ+まし+た, 大きく+ない, 勉強+し+ます.
        head, rest = m[0], list(m)[1:]
        if head.part_of_speech()[0] == '名詞' and rest and rest[0].dictionary_form() == 'する': base, rest = head.surface() + 'する', rest[1:]
        elif head.part_of_speech()[0] in ('動詞', '形容詞'): base = head.normalized_form()
        else: continue
        if all(x.part_of_speech()[0] in ('助動詞', '助詞') for x in rest): out[w] = base
many = collections.Counter(out.values())
out = {w: b for w, b in sorted(out.items()) if many[b] > 1}
json.dump(out, open(f'{ROOT}/src/content/novela/{course}/lemas.json', 'w', encoding='utf8', newline='\n'), ensure_ascii=False, indent=0)
print(len(out), 'formas de', len(set(out.values())), 'palabras')
