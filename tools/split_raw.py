# Divide work/raw/<slug>.txt en work/<slug>/chNN.txt según rangos de páginas (PDF) o de ítems del spine (EPUB).
import os, re, sys
PAGES = {  # slug: [(num, inicio, fin)] con fin exclusivo (índices de === pN ===)
 "thinking-in-bets": [(0,8,11),(1,11,37),(2,37,65),(3,65,97),(4,97,122),(5,122,140),(6,140,182)],
 "superforecasting": [(1,7,21),(2,21,34),(3,34,58),(4,58,75),(5,75,90),(6,90,106),(7,106,119),(8,119,131),(9,131,142),(10,142,154),(11,154,168),(12,168,184),(13,184,189)],
 "managers-path": [(0,7,13),(1,13,27),(2,27,49),(3,49,81),(4,81,125),(5,125,159),(6,159,195),(7,195,242),(8,242,281),(9,281,316)],
 "five-dysfunctions": [(0,8,16),(1,16,38),(2,38,82),(3,82,126),(4,126,182),(5,182,196),(6,196,232)],
 "complexity-of-cooperation": [(0,17,24),(1,24,44),(2,44,54),(3,54,83),(4,83,109),(5,109,135),(6,135,159),(7,159,196)],
 "behavioral-game-theory": [(1,11,51),(2,51,75),(3,75,99),(4,99,148),(5,148,174),(6,174,210),(7,210,302),(8,302,306)],
 "gibbons-game-theory": [(1,9,21),(2,21,34),(3,34,42),(4,42,48),(5,48,66),(6,66,78),(7,78,93),(8,93,112),(9,112,135)],
 "getting-to-yes": [(n,0,43) for n in range(0,9)],
 "logic-of-collective-action": [(0,0,3),(1,2,11),(2,11,27)],
}
SPINE = {
 "supercommunicators": [(0,[4,5]),(1,[6,7]),(2,[8,9,10]),(3,[11,12]),(4,[13]),(5,[14,15]),(6,[16,17]),(7,[18,19]),(8,[20])],
 "power-pfeffer": [(0,[5])] + [(i,[i+5]) for i in range(1,14)],
}
def pages(t):
    parts = re.split(r'(=== p(\d+)(?: \[[^\]]*\])? ===)', t); d = {}
    for i in range(1, len(parts), 3): d[int(parts[i+1])] = parts[i] + parts[i+2]
    return d
for slug in (sys.argv[1:] or list(PAGES) + list(SPINE)):
    d = pages(open(f'work/raw/{slug}.txt', encoding='utf-8').read()); os.makedirs(f'work/{slug}', exist_ok=True)
    spec = PAGES.get(slug) or [(n, ids[0], ids[-1] + 1) for n, ids in SPINE[slug]]
    for n, a, b in spec:
        txt = ''.join(d.get(i, '') for i in range(a, b))
        open(f'work/{slug}/ch{n:02d}.txt', 'w', encoding='utf-8').write(txt)
    print(slug, [len(''.join(d.get(i,'') for i in range(a,b)))//1000 for n,a,b in spec])
