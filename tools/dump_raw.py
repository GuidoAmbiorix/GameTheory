# Vuelca el texto de cada libro nuevo (PDF o EPUB) a work/raw/<slug>.txt con marcas === pN ===.
import os, re, sys, zipfile, html
import pypdf
DL = r"C:\Users\gamparo\Downloads"
FILES = {
 "thinking-in-bets": "Thinking in Bets_ Making Smarte - Annie Duke.pdf",
 "superforecasting": "philip_e._tetlock_-_superforecasting_the_art_and_science_of_prediction.pdf",
 "gibbons-game-theory": "gibbons.pdf",
 "complexity-of-cooperation": "The Complexity of Cooperation_ Agent-Based Models of Competition and Collaboration.pdf",
 "logic-of-collective-action": "olsonlogic.pdf",
 "behavioral-game-theory": "habil.pdf",
 "who-gets-what": "Who Gets What and Why - proofs.pdf",
 "getting-to-yes": "67409.pdf",
 "supercommunicators": "dokumen.pub_supercommunicators-how-to-unlock-the-secret-language-of-connection-9780385697750-9780385697743.epub",
 "five-dysfunctions": "The Five Dysfunctions of a Team (1).pdf",
 "managers-path": "the-managers-path-a-guide-for-tech-leaders-camille-fournier_compress.pdf",
 "power-pfeffer": "dokumen.pub_power-why-some-people-have-it-and-others-dont-978-0-06-178908-3-978-0-06-201061-2 (1).epub",
}
def epub_text(path):
    z = zipfile.ZipFile(path); opf = [n for n in z.namelist() if n.endswith('.opf')][0]
    o = z.read(opf).decode('utf-8', 'ignore'); base = os.path.dirname(opf)
    items = dict(re.findall(r'<item[^>]*id="([^"]+)"[^>]*href="([^"]+)"', o))
    items.update({k: v for v, k in re.findall(r'<item[^>]*href="([^"]+)"[^>]*id="([^"]+)"', o)})
    out = []
    for i, idref in enumerate(re.findall(r'<itemref[^>]*idref="([^"]+)"', o)):
        h = items.get(idref)
        if not h: continue
        raw = z.read(base + '/' + h if base else h).decode('utf-8', 'ignore')
        raw = re.sub(r'<(h[1-3])[^>]*>', '\n## ', raw); raw = re.sub(r'</(p|div|h[1-6])>', '\n', raw)
        t = html.unescape(re.sub(r'<[^>]+>', '', raw))
        out.append(f"=== p{i} [{h}] ===\n" + re.sub(r'\n\s*\n+', '\n', t))
    return '\n'.join(out)
for slug in (sys.argv[1:] or FILES):
    p = os.path.join(DL, FILES[slug])
    if p.endswith('.epub'): t = epub_text(p)
    else:
        r = pypdf.PdfReader(p); t = '\n'.join(f"=== p{i} ===\n{(pg.extract_text() or '')}" for i, pg in enumerate(r.pages))
    open(f'work/raw/{slug}.txt', 'w', encoding='utf-8').write(t)
    print(slug, len(t))
